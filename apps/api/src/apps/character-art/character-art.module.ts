import { Controller, Get, Header, Module, NotFoundException, Param, Query } from '@nestjs/common'
import { PrivatePackModule } from '@luismlorenzana/uma-server/content'
import { resolve } from 'node:path'
import { ART_CATEGORIES, ART_FOLDERS, ART_GROUPS, ART_UNIVERSES, boardArtAssets, readArtFranchiseBoards } from '@uma-platform/tiers'
import { blobStore, type BlobStore } from '../../store/blob-store'
import { publishedArtMedia } from '../../store/art-media'
import { CatalogCache } from '../../store/catalog-cache'

type Row = Record<string, unknown>
const row = (value: unknown): Row => value && typeof value === 'object' && !Array.isArray(value) ? value as Row : {}
const sha = /^[a-f0-9]{64}$/
const idPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const categoryIds = new Set<string>([...ART_CATEGORIES.map(category => category.id), 'weapons'])
const universeIds = new Set<string>(ART_UNIVERSES.map(universe => universe.id))
const enemyUniverse = (id: string) => id === 'uma-cyberpunk' || id === 'uma-quest'
const groupIds = new Set<string>(ART_GROUPS.map(group => group.id))
const imageFile = /^[a-z0-9][a-z0-9-]*\.[a-f0-9]{16}\.(?:png|webp)$/
const foldersPattern = ART_FOLDERS.join('|')
const universePattern = ART_UNIVERSES.map(universe => universe.id).join('|')
const categoryPattern = [...categoryIds].join('|')
const filePattern = '[a-z0-9][a-z0-9-]*\\.[a-f0-9]{16}\\.(?:png|webp)'

const defineStore = (root: string, env: string) => blobStore({
  bucket: process.env.CONTENT_BUCKET, prefix: root + '/',
  dir: resolve(process.cwd(), process.env[env] ?? '../../../uma-art-authoring/content/published/' + root),
})
const characters = defineStore('character-art', 'CHARACTER_ART_DIR')
const enemies = defineStore('enemy-art', 'ENEMY_ART_DIR')
const ranker = blobStore({ bucket: process.env.CONTENT_BUCKET, prefix: 'ranker/',
  dir: resolve(process.cwd(), process.env.RANKER_DIR ?? '../../content/authoring/ranker') })
const artBoards = new CatalogCache<ReturnType<typeof readArtFranchiseBoards>>()
const categoryAlbums = new Map<string, CatalogCache<Awaited<ReturnType<typeof readAlbum>>>>()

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

/** Validate recipe ownership, dimensions and approval provenance against the same album's pieces. */
export function parseExpressionRecipe(value: unknown, folder: string) {
  const album = row(value)
  const recipe = row(album.recipe)
  if (album.recipe === undefined) return null
  const assets = new Map(parseAlbum(album, folder).map(asset => [asset.file, asset]))
  const pieces = (items: unknown, tag: 'outfit' | 'expression') => {
    if (!Array.isArray(items)) throw new Error('Invalid expression recipe pieces.')
    const result = new Map<string, { character: string; variant: string; asset: PublishedAsset }>()
    for (const raw of items as unknown[]) {
      const p = row(raw)
      const item = typeof p.path === 'string' ? assets.get(p.path) : undefined
      const variant = p[tag]
      if (!item || item.sha256 !== p.sha256 || item.bytes !== p.bytes || item.width !== p.width || item.height !== p.height ||
          typeof p.id !== 'string' || !p.id || result.has(p.id) || typeof p.character !== 'string' || !p.character ||
          typeof variant !== 'string' || !idPattern.test(variant)) {
        throw new Error('An expression recipe references an invalid piece.')
      }
      result.set(p.id, { character: p.character, variant, asset: item })
    }
    return result
  }
  const bases = pieces(recipe.bases, 'outfit')
  const faces = pieces(recipe.faces, 'expression')
  if (recipe.schemaVersion !== 1 || recipe.kind !== 'universe-portraits' || !Array.isArray(recipe.states)) {
    throw new Error('Invalid expression recipe.')
  }
  const seen = new Set<string>()
  for (const raw of recipe.states as unknown[]) {
    const state = row(raw), at = row(state.at)
    const { character, outfit, expression, approvedSha256, approvedHashKind } = state
    const base = typeof state.base === 'string' ? bases.get(state.base) : undefined
    const face = typeof state.face === 'string' ? faces.get(state.face) : undefined
    const validLayers = expression === 'neutral' ? state.face === null && state.at === null
      : face && base && face.character === character && face.asset.actorId === base.asset.actorId && face.variant === expression &&
        typeof at.x === 'number' && Number.isSafeInteger(at.x) && at.x >= 0 && at.x + face.asset.width <= base.asset.width &&
        typeof at.y === 'number' && Number.isSafeInteger(at.y) && at.y >= 0 && at.y + face.asset.height <= base.asset.height
    const key = [character, outfit, expression].join('/')
    if (!base || base.character !== character || base.variant !== outfit || !validLayers || seen.has(key) ||
        (approvedSha256 !== null && (typeof approvedSha256 !== 'string' || !sha.test(approvedSha256))) ||
        (approvedHashKind !== undefined && (approvedHashKind !== 'rgba' || approvedSha256 === null))) {
      throw new Error('Invalid expression state.')
    }
    seen.add(key)
  }
  for (const base of bases.values()) {
    if (!seen.has([base.character, base.variant, 'neutral'].join('/'))) throw new Error('An expression base is missing its neutral state.')
  }
  return recipe
}

async function readBoard(world: string, board: string) {
  if (!universeIds.has(world)) throw new NotFoundException()
  const catalog = await artBoards.get(async () => {
    const file = await ranker.read('plan.json')
    if (!file) throw new NotFoundException('The Ranker export is unavailable.')
    return readArtFranchiseBoards(JSON.parse(new TextDecoder().decode(file.bytes)))
  })
  const entry = catalog.boards.find(candidate => candidate.id === board)
  if (!entry) throw new NotFoundException()
  return { ...entry, revision: catalog.revision }
}

async function publishedBoardCatalog(world: string, board: string, category: string, revision: number) {
  const file = await characters.read(`${world}/${board}/${category}/board-index.json`)
  if (!file) return
  const catalog = row(JSON.parse(new TextDecoder().decode(file.bytes)))
  if (catalog.rankerRevision !== revision) return
  if (catalog.schemaVersion !== 1 || catalog.kind !== 'uma-franchise-art-catalog' || catalog.world !== world ||
      catalog.board !== board || catalog.category !== category || !Array.isArray(catalog.assets)) {
    throw new Error('Invalid published Character Art board.')
  }
  return catalog.assets.map(raw => {
    const asset = row(raw)
    const path = typeof asset.path === 'string' ? asset.path : ''
    const folder = ART_FOLDERS.find(candidate => path.startsWith(`${world}/${candidate}/${category}/images/`))
    if (!folder) throw new Error('A Character Art board references media outside its category.')
    const [entry] = parseAlbum({ schemaVersion: 1, kind: 'uma-art-catalog', assets: [asset] }, `${world}/${folder}/${category}`)
    const { file: source, ...info } = entry!
    return { ...info, url: '/api/character-art/media/' + source }
  })
}

/** One entry a picture: a copy still listed in a retired role folder gives way to the one in her group. */
export function currentArt<T extends { actorId: string; title: string; sha256: string }>(albums: T[][]): T[] {
  const seen = new Set<string>()
  return albums.flat().filter(({ actorId, title, sha256 }) => {
    const key = [actorId, title, sha256].join('/')
    return !seen.has(key) && seen.add(key)
  })
}

function publishedByCategory(world: string, category: string) {
  const key = world + '/' + category
  let cache = categoryAlbums.get(key)
  if (!cache) categoryAlbums.set(key, cache = new CatalogCache())
  return cache.get(async () => currentArt(await Promise.all(ART_FOLDERS.map(folder =>
    readAlbum(characters, 'character-art', [world, folder, category])))))
}

const canonAlbumStore = new CatalogCache<Awaited<ReturnType<typeof readNeutralPack>>>()
const groups = Array.from({ length: 5 }, (_, i) => 'group-' + (i + 1))
const editionMedia = publishedArtMedia('character-art', imageRoute(characters))

async function readNeutralPack() {
  const file = await ranker.read('neutral-roster/editions-v2.json')
  if (!file) throw new NotFoundException('The canon roster is unavailable.')
  const pack = row(JSON.parse(new TextDecoder().decode(file.bytes)))
  const albums = row(pack.albums)
  if (pack.schemaVersion !== 1 || !Array.isArray(albums.groups) || albums.groups.length !== groups.length ||
      groups.some(group => !(albums.groups as unknown[]).includes(group)) ||
      !Array.isArray(pack.souls) || !Array.isArray(pack.placements) ||
      pack.souls.length !== 200 || pack.placements.length !== 200) {
    throw new Error('Invalid canon album binding.')
  }
  return { pack, albums, order: albums.groups as string[] }
}

async function canonBoard(world: string, group: string) {
  if (!groups.includes(group)) throw new NotFoundException()
  const { pack, albums, order } = await canonAlbumStore.get(readNeutralPack)
  const source = ART_GROUPS[order.indexOf(group)]
  if (!source) throw new NotFoundException()
  const original = await readBoard(world, source.id)
  if (original.revision !== albums.sourceRevision) throw new NotFoundException('The canon album revision is unavailable.')
  const names = new Map((pack.souls as unknown[]).map(value => {
    const { id, displayName } = row(value)
    return [id, displayName]
  }))
  const positions = new Map((pack.placements as unknown[]).map(row).filter(slot => slot.group === group)
    .map(slot => ['T' + slot.tier + '/' + slot.slot, slot.soulId]))
  const originalActors = original.actors.filter(actor => /^T[1-4]$/.test(actor.tier))
  if (originalActors.length !== 40 || positions.size !== 40) throw new Error('Incomplete canon album.')
  const actors = originalActors.map(actor => {
    const identity = positions.get(actor.tier + '/' + actor.spot)
    const name = names.get(identity)
    if (typeof identity !== 'string' || !/^soul-[a-f0-9-]{36}$/.test(identity) || typeof name !== 'string') {
      throw new Error('Invalid canon album placement.')
    }
    return { identity, name, tier: actor.tier, tierLabel: actor.tierLabel, spot: actor.spot }
  })
  return { original, originalActors, actors, revision: pack.rosterRevision }
}

async function legacyGroup(board: string) {
  const { order } = await canonAlbumStore.get(readNeutralPack)
  const group = order[ART_GROUPS.findIndex(candidate => candidate.id === board)]
  if (!group) throw new NotFoundException()
  return group
}

function canonActor(actors: Awaited<ReturnType<typeof canonBoard>>, identity?: string) {
  if (!identity) return
  const index = actors.originalActors.findIndex(actor => actor.identity === identity)
  const id = actors.actors[index]?.identity ?? actors.actors.find(actor => actor.identity === identity)?.identity
  if (!id) throw new NotFoundException()
  return id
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
  const { pack } = await canonAlbumStore.get(readNeutralPack)
  const activeActors = canonActors(pack, group)
  if (id && !activeActors.some(actor => actor.identity === id)) throw new NotFoundException()
  const physical = await readCanonCatalog(world, group, category, pack)
  if (physical) return physical.filter(row => !id || row.asset.actorId === id)
  const { original, originalActors, actors } = await canonBoard(world, group)
  if (id && !actors.some(actor => actor.identity === id)) throw new NotFoundException()
  const assets = await publishedBoardCatalog(world, original.id, category, original.revision) ?? await publishedByCategory(world, category)
  const lookup = new Map(originalActors.map((actor, index) => [actor.identity, actors[index]!]))
  const label = ART_CATEGORIES.find(entry => entry.id === category)?.label ?? 'Art'
  const counts = new Map<string, number>()
  return boardArtAssets(originalActors, assets).flatMap(asset => {
    const actor = lookup.get(asset.actorId)
    if (!actor || (id && id !== actor.identity)) return []
    const number = (counts.get(actor.identity) ?? 0) + 1
    counts.set(actor.identity, number)
    const ext = asset.url.endsWith('.webp') ? '.webp' : '.png'
    const file = asset.sha256 + ext
    return [{ source: asset.url.slice('/api/character-art/media/'.length), asset: {
      actorId: actor.identity, name: actor.name, title: label + ' ' + number,
      sha256: asset.sha256, bytes: asset.bytes, width: asset.width, height: asset.height,
      url: '/api/character-art/canon-media/' + [world, group, category, actor.identity, file].join('/'),
    } }]
  })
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
    if (target.source === [world, group, id, category, file].join('/')) {
      const stored = await characters.read(target.source)
      return stored?.bytes.length === target.asset.bytes ? stored.bytes : null
    }
    return editionMedia.read(target.source)
  },
}

@Controller('character-art')
class CharacterArtController {
  @Get('canon-roster')
  @Header('Cache-Control', 'private, no-cache')
  async neutralRoster() {
    const { pack } = await canonAlbumStore.get(readNeutralPack)
    const { schemaVersion, rosterRevision, placementRevision, groups, souls, placements, parties, gameCasts, relationships } = pack
    return { schemaVersion, rosterRevision, placementRevision, groups, souls, placements, parties, gameCasts, relationships }
  }

  @Get(':world/canon/:group')
  @Header('Cache-Control', 'private, no-cache')
  async canonRoster(@Param('world') world: string, @Param('group') group: string) {
    if (!universeIds.has(world) || !groups.includes(group)) throw new NotFoundException()
    const { pack } = await canonAlbumStore.get(readNeutralPack)
    return { actors: canonActors(pack, group), revision: pack.rosterRevision }
  }

  @Get(':world/canon/:group/:category')
  @Header('Cache-Control', 'private, no-cache')
  async canonCatalog(@Param('world') world: string, @Param('group') group: string,
    @Param('category') category: string, @Query('actor') actor?: string) {
    return (await canonArt(world, group, category, actor)).map(row => row.asset)
  }

  @Get(':world/boards/:board')
  @Header('Cache-Control', 'private, no-cache')
  async roster(@Param('world') world: string, @Param('board') board: string, @Query('actor') identity?: string) {
    const group = await legacyGroup(board)
    const active = await canonBoard(world, group)
    return { group, actors: active.actors, revision: active.revision, actor: canonActor(active, identity) }
  }

  @Get(':world/boards/:board/:category')
  @Header('Cache-Control', 'private, no-cache')
  async boardAlbum(@Param('world') world: string, @Param('board') board: string, @Param('category') category: string,
    @Query('actor') identity?: string) {
    const group = await legacyGroup(board)
    const actor = identity ? canonActor(await canonBoard(world, group), identity) : undefined
    return (await canonArt(world, group, category, actor)).map(row => row.asset)
  }

  @Get(':world/:group/expressions/recipe')
  @Header('Cache-Control', 'private, no-cache')
  async expressionRecipe(@Param('world') world: string, @Param('group') group: string) {
    if (!universeIds.has(world) || !groupIds.has(group)) throw new NotFoundException()
    const folder = `${world}/${group}/expressions`
    const file = await characters.read(folder + '/index.json')
    const recipe = file && parseExpressionRecipe(JSON.parse(new TextDecoder().decode(file.bytes)), folder)
    if (!recipe) throw new NotFoundException()
    return recipe
  }

  @Get(':world/:group/:category')
  @Header('Cache-Control', 'private, no-cache')
  album(@Param('world') world: string, @Param('group') group: string, @Param('category') category: string) {
    if (!universeIds.has(world) || !groupIds.has(group) || !categoryIds.has(category)) throw new NotFoundException()
    return readAlbum(characters, 'character-art', [world, group, category])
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
    PrivatePackModule.forRoot({ route: 'character-art/canon-media', source: canonMedia,
      allow: [new RegExp(`(?:${universePattern})/group-[1-5]/(?:${categoryPattern})/soul-[a-f0-9-]{36}/[a-f0-9]{64}\\.(?:png|webp)`)] }),
    PrivatePackModule.forRoot({ route: 'character-art/media', source: publishedArtMedia('character-art', imageRoute(characters)),
      allow: [
        new RegExp(`(?:${universePattern})/(?:${foldersPattern})/(?:${categoryPattern})/images/${filePattern}`),
        new RegExp(`uma-cyberpunk/(?:${foldersPattern})/splash-art/images/[a-f0-9]{64}\\.png`),
      ] }),
    PrivatePackModule.forRoot({ route: 'enemy-art/media', source: imageRoute(enemies),
      allow: [new RegExp(`(?:uma-cyberpunk|uma-quest)/(?:${categoryPattern})/images/${filePattern}`)] }),
  ],
  controllers: [CharacterArtController, RankedEnemyArtController],
})
export class CharacterArtModule {}
