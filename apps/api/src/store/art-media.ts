import { artSourceLayoutKey, artSourceWorld, parseArtSourceLayout, type ArtSourceLayout, type MigratedWorld } from '@uma-platform/art-library'
import type { FileSource } from '@luismlorenzana/uma-server/content'
import { blobStore } from './blob-store'
import { CatalogCache } from './catalog-cache'

const caches = new Map<MigratedWorld, CatalogCache<ArtSourceLayout | null>>()

/** During rollout both a canonical URL and an existing URL can refer to the same stored image. */
export function publishedArtMedia(root: 'art' | 'enemy-art' | 'character-art', local: FileSource): FileSource {
  const bucket = process.env.CONTENT_BUCKET
  if (!bucket) return local
  const store = blobStore({ bucket, prefix: root + '/' })
  const canonical = root === 'character-art' ? store : blobStore({ bucket, prefix: 'character-art/' })
  const legacyArt = root === 'art' ? store : blobStore({ bucket, prefix: 'art/' })
  const legacyEnemy = root === 'enemy-art' ? store : blobStore({ bucket, prefix: 'enemy-art/' })
  return { async read(path) {
    const fullPath = root + '/' + path
    const world = artSourceWorld(fullPath)
    if (!world) return (await store.read(path))?.bytes ?? null
    let cache = caches.get(world)
    if (!cache) caches.set(world, cache = new CatalogCache())
    const layout = await cache.get(async () => {
      const file = await canonical.read(artSourceLayoutKey(world).slice('character-art/'.length))
      return file ? parseArtSourceLayout(JSON.parse(new TextDecoder().decode(file.bytes)), world) : null
    })
    const relocation = layout?.from.get(fullPath) ?? layout?.to.get(fullPath)
    if (!relocation) return (await store.read(path))?.bytes ?? null
    const next = await canonical.read(relocation.to.slice('character-art/'.length))
    if (next) return next.bytes
    const legacy = relocation.from.startsWith('art/') ? legacyArt : legacyEnemy
    const previous = await legacy.read(relocation.from.slice(relocation.from.indexOf('/') + 1))
    // The object can move between the two reads.
    return previous?.bytes ?? (await canonical.read(relocation.to.slice('character-art/'.length)))?.bytes ?? null
  } }
}
