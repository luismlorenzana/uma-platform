import type { FileSource } from '@luismlorenzana/uma-server/content'
import { ART_FOLDERS, ART_UNIVERSES, readArtFranchiseBoards } from '@uma-platform/tiers'
import { CatalogCache } from '../../store/catalog-cache'

export const BASE_ART_PORTRAITS = 'portraits/base-art.json'
export const FARM_SPRING_INDEX = 'farm-spring-portraits/index.json'
export const FARM_SPRING_IMAGE = /^farm-spring-portraits\/images\/spring\.[a-f0-9]{64}\.webp$/
const assetName = /^[a-z0-9][a-z0-9-]*\.([a-f0-9]{16})\.(png|webp)$/
const identity = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

function preference(world: string, title: string): number {
  if (world === 'uma-quest') return /\bvillager\b/i.test(title) ? 1 : 0
  if (world === 'uma-farm') return /\bspring\b/i.test(title) ? 3 : /\bfarm[- ]work\b/i.test(title) ? 2 : 1
  if (/\b(?:evangelion|pilot suit)\b/i.test(title)) return 2
  return /\bship operating\b/i.test(title) ? 1 : 0
}

function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' ? value as Record<string, unknown> : {}
}

const newGroup = /^group-[1-5]$/
const newSoul = /^soul-[a-f0-9-]{36}$/

async function directPortraits(source: FileSource, ranker: FileSource | undefined) {
  const [plan, handoff] = await Promise.all([ranker?.read('plan.json'), ranker?.read('neutral-roster/editions-v2.json')])
  if (!plan || !handoff) return []
  const decode = (bytes: Uint8Array) => JSON.parse(new TextDecoder().decode(bytes)) as unknown
  const binding = record(decode(handoff))
  const albums = record(binding.albums)
  const planRecord = record(decode(plan))
  if (!Number.isSafeInteger(albums.sourceRevision) || record(planRecord.rankerCanon).revision !== albums.sourceRevision) return []
  const old = readArtFranchiseBoards(planRecord)
  if (albums.sourceRevision !== old.revision || !Array.isArray(albums.groups) || !Array.isArray(binding.placements)) return []
  const positions = new Map(binding.placements.map(record).map(slot => [[slot.group, 'T' + slot.tier, slot.slot].join('/'), slot.soulId]))
  const groups = albums.groups as string[]
  return (await Promise.all(ART_UNIVERSES.flatMap(({ id: world }) => old.boards.map(async (board, index) => {
    const group = groups[index]
    if (!group || !newGroup.test(group)) return []
    const bytes = await source.read([world, group, 'base-art', 'board-index.json'].join('/'))
    if (!bytes) return []
    const catalog = record(decode(bytes))
    if (catalog.kind !== 'canon-art-catalog' || catalog.world !== world || catalog.group !== group ||
        catalog.rosterRevision !== binding.rosterRevision || !Array.isArray(catalog.assets)) return []
    const ids = new Map(board.actors.flatMap(actor => {
      const id = positions.get([group, actor.tier, actor.spot].join('/'))
      return typeof id === 'string' && newSoul.test(id) ? [[id, actor.identity] as const] : []
    }))
    const best = new Map<string, { identity: string; world: typeof world; path: string; score: number }>()
    for (const entry of catalog.assets) {
      const { actorId, path, sha256, outfit } = record(entry)
      if (typeof actorId !== 'string' || typeof path !== 'string' || typeof sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(sha256)) continue
      const prefix = [world, group, actorId, 'base-art', sha256].join('/')
      if (path !== prefix + '.png' && path !== prefix + '.webp') continue
      const identity = ids.get(actorId)
      if (!identity) continue
      const score = 10 + preference(world, typeof outfit === 'string' ? outfit : '') * 2 + Number(path.endsWith('.png'))
      if (score > (best.get(identity)?.score ?? 0)) best.set(identity, { identity, world, path, score })
    }
    return [...best.values()]
  })))).flat()
}
/** Each world follows its current approved Base Art index. Full albums remain in Character Art. */
export class RankerPortraitCatalog {
  private readonly cache = new CatalogCache<Uint8Array>()
  constructor(private readonly source: FileSource, private readonly ranker?: FileSource) {}

  read(): Promise<Uint8Array> {
    return this.cache.get(async () => {
      const folders = ART_UNIVERSES.flatMap(({ id: world }) => ART_FOLDERS.map((group) => ({ world, group })))
      const albums = await Promise.all(folders.map(async ({ world, group }) => {
        const folder = `${world}/${group}/base-art`
        const file = await this.source.read(`${folder}/index.json`)
        if (!file) return []
        const index = record(JSON.parse(new TextDecoder().decode(file)) as unknown)
        if (index.schemaVersion !== 1 || index.kind !== 'uma-art-catalog' || !Array.isArray(index.assets)) return []
        const selected = new Map<string, { path: string; score: number }>()
        const prefix = `${folder}/images/`
        for (const value of index.assets as unknown[]) {
          const { actorId, path, sha256, title } = record(value)
          if (typeof actorId !== 'string' || !identity.test(actorId) || typeof path !== 'string' || !path.startsWith(prefix) ||
              typeof sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(sha256) || typeof title !== 'string') continue
          const filename = assetName.exec(path.slice(prefix.length))
          if (filename?.[1] !== sha256.slice(0, 16)) continue
          // Prefer an outfit base over its square profile crop when both are in this album.
          const priority = preference(world, title)
          const score = priority * 2 + Number(filename[2] === 'png')
          if (priority && score > (selected.get(actorId)?.score ?? 0)) selected.set(actorId, { path, score })
        }
        return [...selected].map(([actorId, { path, score }]) => ({ identity: actorId, world, path, score }))
      }))
      // The best of every folder; at the same score, the one in her group.
      const best = new Map<string, typeof albums[number][number]>()
      for (const portrait of [...albums.flat(), ...await directPortraits(this.source, this.ranker)]) {
        const key = `${portrait.world}/${portrait.identity}`
        if (portrait.score > (best.get(key)?.score ?? 0)) best.set(key, portrait)
      }
      const spring = await this.ranker?.read(FARM_SPRING_INDEX)
      const current = spring && record(JSON.parse(new TextDecoder().decode(spring)) as unknown)
      const pinned = new Map<string, string>()
      if (current?.schemaVersion === 1 && current.kind === 'farm-spring-ranker-portraits' && Array.isArray(current.portraits)) {
        for (const value of current.portraits as unknown[]) {
          const { identity: id, path } = record(value)
          if (typeof id === 'string' && identity.test(id) && typeof path === 'string' && FARM_SPRING_IMAGE.test(path)) {
            pinned.set(id, path)
          }
        }
      }
      const portraits = [...best.values()].filter((portrait) => portrait.world !== 'uma-farm' || !pinned.has(portrait.identity))
        .map(({ identity: id, world, path }) => ({ identity: id, world, path }))
      for (const [id, path] of pinned) portraits.push({ identity: id, world: 'uma-farm', path })
      return new TextEncoder().encode(JSON.stringify({ schemaVersion: 1, portraits }))
    })
  }
}
