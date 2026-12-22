import type { FileSource } from '@luismlorenzana/uma-server/content'
import { ART_FOLDERS, ART_UNIVERSES } from '@uma-platform/tiers'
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
      for (const portrait of albums.flat()) {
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
