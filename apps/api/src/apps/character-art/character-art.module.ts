import { reconcile, selectedMedia } from './catalog-v2'
import { AuthGuard } from '@luismlorenzana/uma-server/auth'
import { UseGuards, Controller, Get, Header, Module, NotFoundException, Param, Query } from '@nestjs/common'
import { PrivatePackModule } from '@luismlorenzana/uma-server/content'
import { resolve } from 'node:path'
import { ART_CATEGORIES, ART_UNIVERSES } from '@uma-platform/art-library'
import { blobStore, type BlobStore } from '../../store/blob-store'
import { CatalogCache } from '../../store/catalog-cache'
import { ROSTER_FILE, rosterFeed } from '../../store/roster-feed'

type Row = Record<string, unknown>
const row = (value: unknown): Row => value && typeof value === 'object' && !Array.isArray(value) ? value as Row : {}
const sha = /^[a-f0-9]{64}$/
const idPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const categoryIds = new Set<string>([...ART_CATEGORIES.map(category => category.id), 'weapons'])
const universeIds = new Set<string>(ART_UNIVERSES.map(universe => universe.id))
const enemyUniverse = (id: string) => id === 'uma-cyberpunk' || id === 'uma-quest'

const imageFile = /^[a-z0-9][a-z0-9-]*\.[a-f0-9]{16}\.(?:png|webp)$/

const universePattern = ART_UNIVERSES.map(universe => universe.id).join('|')
const categoryPattern = [...categoryIds].join('|')
const filePattern = '[a-z0-9][a-z0-9-]*\\.[a-f0-9]{16}\\.(?:png|webp)'

const defineStore = (root: string, env: string) => blobStore({
  bucket: process.env.CONTENT_BUCKET, prefix: root + '/',
  dir: resolve(process.cwd(), process.env[env] ?? '../../../uma-art-authoring/content/published/' + root),
})
const characters = defineStore('character-art', 'CHARACTER_ART_DIR')
const enemies = defineStore('enemy-art', 'ENEMY_ART_DIR')
const roster = rosterFeed()

/** Only validated, published media can be served through the owner-authenticated pack routes. */
const imageRoute = (store: BlobStore) => ({ read: async (path: string) => (await store.read(path))?.bytes ?? null })

interface PublishedAsset {
  actorId: string
  name: string
  title: string
  file: string
  sha256: string
  bytes: number
  width: number
  height: number
}

export function parseAlbum(value: unknown, folder: string): PublishedAsset[] {
  const index = row(value)
  if (index.schemaVersion !== 1 || index.kind !== 'uma-art-catalog' || !Array.isArray(index.assets)) {
    throw new Error('Invalid art album.')
  }
  return (index.assets as unknown[]).map(value => {
    const item = row(value), { actorId, name, title, path, sha256, bytes, width, height } = item
    const file = typeof path === 'string' && path.startsWith(folder + '/images/') ? path.slice(folder.length + 8) : ''
    if (typeof actorId !== 'string' || !idPattern.test(actorId) || typeof name !== 'string' || !name ||
        typeof title !== 'string' || !title || typeof sha256 !== 'string' || !sha.test(sha256) ||
        !(imageFile.test(file) && file.split('.')[1] === sha256.slice(0, 16) ||
          folder.startsWith('uma-cyberpunk/') && folder.endsWith('/splash-art') && file === sha256 + '.png') ||
        typeof bytes !== 'number' || !Number.isSafeInteger(bytes) || bytes < 1 ||
        typeof width !== 'number' || !Number.isSafeInteger(width) || width < 1 ||
        typeof height !== 'number' || !Number.isSafeInteger(height) || height < 1) {
      throw new Error('An art album entry failed validation.')
    }
    return { actorId, name, title, file: String(path), sha256, bytes, width, height }
  })
}

async function readAlbum(store: BlobStore, root: string, parts: string[]) {
  const folder = parts.join('/')
  const file = await store.read(folder + '/index.json')
  if (!file) return []
  return parseAlbum(JSON.parse(new TextDecoder().decode(file.bytes)), folder).map(({ file: path, ...asset }) =>
    ({ ...asset, url: '/api/' + root + '/media/' + path }))
}

const groups = Array.from({ length: 5 }, (_, index) => 'group-' + (index + 1))
const canonAlbumStore = new CatalogCache<Row>()

export function parseCanonRoster(value: unknown) {
  const pack = row(value)
  const ids = Array.isArray(pack.groups) ? pack.groups.map(group => row(group).id) : []
  if (pack.schemaVersion !== 1 || ids.length !== groups.length || groups.some(group => !ids.includes(group)) ||
      typeof pack.rosterRevision !== 'number' || !Number.isSafeInteger(pack.rosterRevision) ||
      typeof pack.placementRevision !== 'number' || !Number.isSafeInteger(pack.placementRevision) ||
      !Array.isArray(pack.souls) || !Array.isArray(pack.placements) || pack.placements.length !== 200) {
    throw new Error('Invalid canon art roster.')
  }
  if (new Set(pack.placements.map(slot => row(slot).soulId)).size !== 200) throw new Error('Repeated canon art placement.')
  for (const group of groups) canonActors(pack, group)
  return pack
}

async function readCanonRoster() {
  const file = await roster.read(ROSTER_FILE)
  if (!file) throw new NotFoundException('The canon roster is unavailable.')
  return parseCanonRoster(JSON.parse(new TextDecoder().decode(file.bytes)))
}

const canonicalCatalogs = new Map<string, CatalogCache<CanonCatalog | null>>()
const canonSoul = /^soul-[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/
type CanonCatalog = ReturnType<typeof parseCanonCatalog>

function canonActors(pack: Row, group: string) {
  const names = new Map((pack.souls as unknown[]).map(row).map(({ id, displayName }) => [id, displayName]))
  const actors = (pack.placements as unknown[]).map(row).filter(slot => slot.group === group)
    .map(({ tier, slot, soulId }) => {
      const name = names.get(soulId)
      if (typeof soulId !== 'string' || !canonSoul.test(soulId) || typeof name !== 'string' || !name ||
          typeof tier !== 'number' || !Number.isInteger(tier) || tier < 1 || tier > 4 ||
          typeof slot !== 'number' || !Number.isInteger(slot) || slot < 1 || slot > 10) {
        throw new Error('Invalid canon album placement.')
      }
      return { identity: soulId, name, tier: 'T' + tier, tierLabel: 'Tier ' + tier, spot: slot }
    })
  if (actors.length !== 40 || new Set(actors.map(actor => actor.identity)).size !== 40 ||
      new Set(actors.map(actor => actor.tier + '/' + actor.spot)).size !== 40) throw new Error('Incomplete canon album.')
  return actors.sort((a, b) => a.tier.localeCompare(b.tier) || a.spot - b.spot)
}

export function parseCanonCatalog(value: unknown, world: string, group: string, category: string, pack: Row) {
  const catalog = row(value)
  if (catalog.schemaVersion !== 1 || catalog.kind !== 'canon-art-catalog' || catalog.world !== world ||
      catalog.group !== group || catalog.category !== category || catalog.rosterRevision !== pack.rosterRevision ||
      catalog.placementRevision !== pack.placementRevision || !Array.isArray(catalog.assets)) {
    throw new Error('Invalid canon art catalog.')
  }
  const allowed = new Map(canonActors(pack, group).map(actor => [actor.identity, actor.name]))
  return (catalog.assets as unknown[]).map(entry => {
    const { actorId, name, title, path, sha256, bytes, width, height } = row(entry)
    if (typeof actorId !== 'string' || !allowed.has(actorId) || allowed.get(actorId) !== name ||
        typeof sha256 !== 'string' || !sha.test(sha256) || typeof title !== 'string' || !title ||
        typeof bytes !== 'number' || !Number.isSafeInteger(bytes) || bytes < 1 ||
        typeof width !== 'number' || !Number.isSafeInteger(width) || width < 1 ||
        typeof height !== 'number' || !Number.isSafeInteger(height) || height < 1 ||
        typeof path !== 'string') throw new Error('Invalid canon art asset.')
    const prefix = [world, group, actorId, category, sha256].join('/')
    const ext = path.slice(prefix.length)
    if ((ext !== '.png' && ext !== '.webp') || path !== prefix + ext) {
      throw new Error('Canon media is outside its assigned actor album.')
    }
    return { source: path, asset: { actorId, name: String(name), title, sha256, bytes, width, height,
      url: '/api/character-art/canon-media/' + [world, group, category, actorId, sha256 + ext].join('/') } }
  })
}

async function readCanonCatalog(world: string, group: string, category: string, pack: Row) {
  const folder = [world, group, category].join('/')
  let cache = canonicalCatalogs.get(folder)
  if (!cache) canonicalCatalogs.set(folder, cache = new CatalogCache())
  return cache.get(async () => {
    const file = await characters.read(folder + '/board-index.json')
    return file ? parseCanonCatalog(JSON.parse(new TextDecoder().decode(file.bytes)), world, group, category, pack) : null
  })
}

async function canonArt(world: string, group: string, category: string, id?: string) {
  if (!universeIds.has(world) || !groups.includes(group) || !categoryIds.has(category)) throw new NotFoundException()
  const pack = await canonAlbumStore.get(readCanonRoster)
  if (id && !canonActors(pack, group).some(actor => actor.identity === id)) throw new NotFoundException()
  const catalog = await readCanonCatalog(world, group, category, pack)
  return catalog?.filter(item => !id || item.asset.actorId === id) ?? []
}

const canonMedia = {
  async read(key: string) {
    const [world, group, category, id, file] = key.split('/')
    if (!world || !group || !category || !id || !file) return null
    const rows = await canonArt(world, group, category, id).catch(error => {
      if (error instanceof NotFoundException) return []
      throw error
    })
    const target = rows.find(item => item.asset.url.endsWith('/' + file))
    if (!target) return null
    const stored = await characters.read(target.source)
    return stored?.bytes.length === target.asset.bytes ? stored.bytes : null
  },
}

@UseGuards(AuthGuard)
@Controller('character-art/v2-index')
class SelectionController {
  @Get(':world')
  @Header('Cache-Control', 'private, no-store')
  async objects(@Param('world') world: string) {
    if (!universeIds.has(world)) throw new NotFoundException()
    return reconcile(characters, world)
  }
}

@Controller('character-art')
class CharacterArtController {
  @Get('canon-roster')
  @Header('Cache-Control', 'private, no-cache')
  async neutralRoster() {
    const pack = await canonAlbumStore.get(readCanonRoster)
    const { schemaVersion, rosterRevision, placementRevision, groups, souls, placements, parties, gameCasts, relationships } = pack
    return { schemaVersion, rosterRevision, placementRevision, groups, souls, placements, parties, gameCasts, relationships }
  }

  @Get(':world/canon/:group')
  @Header('Cache-Control', 'private, no-cache')
  async canonRoster(@Param('world') world: string, @Param('group') group: string) {
    if (!universeIds.has(world) || !groups.includes(group)) throw new NotFoundException()
    const pack = await canonAlbumStore.get(readCanonRoster)
    return { actors: canonActors(pack, group), revision: pack.rosterRevision }
  }

  @Get(':world/canon/:group/:category')
  @Header('Cache-Control', 'private, no-cache')
  async canonCatalog(@Param('world') world: string, @Param('group') group: string,
    @Param('category') category: string, @Query('actor') actor?: string) {
    return (await canonArt(world, group, category, actor)).map(row => row.asset)
  }
}

@Controller('enemy-art')
class RankedEnemyArtController {
  @Get(':world/album/:category')
  @Header('Cache-Control', 'private, no-cache')
  album(@Param('world') world: string, @Param('category') category: string) {
    if (!enemyUniverse(world) || !categoryIds.has(category)) throw new NotFoundException()
    return readAlbum(enemies, 'enemy-art', [world, category])
  }
}

@Module({
  imports: [
    PrivatePackModule.forRoot({ route: 'character-art/v2-media', source: { read: (key: string) => selectedMedia(characters, key) },
      allow: [new RegExp(`v2/(?:${universePattern})/[a-z0-9-]+/[a-z0-9-]+/[a-z0-9-]+/[a-z0-9_-]+\\.[a-f0-9]{64}\\.(?:png|webp|avif)`)] }),
    PrivatePackModule.forRoot({ route: 'character-art/canon-media', source: canonMedia,
      allow: [new RegExp(`(?:${universePattern})/group-[1-5]/(?:${categoryPattern})/soul-[a-f0-9-]{36}/[a-f0-9]{64}\\.(?:png|webp)`)] }),
    PrivatePackModule.forRoot({ route: 'enemy-art/media', source: imageRoute(enemies),
      allow: [new RegExp(`(?:uma-cyberpunk|uma-quest)/(?:${categoryPattern})/images/${filePattern}`)] }),
  ],
  controllers: [SelectionController, CharacterArtController, RankedEnemyArtController],
})
export class CharacterArtModule {}
