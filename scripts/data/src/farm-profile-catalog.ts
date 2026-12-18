import { createHash } from 'node:crypto'
import { writeFile } from 'node:fs/promises'
import { basename, resolve } from 'node:path'
import { artSourceLayoutKey, parseArtSourceLayout, type ArtRelocation } from '@uma-platform/tiers'
import { nameKey } from './character-names'
import type { GcloudStorageClient } from './gcloud-storage'
import type { ProfilesIndex } from './profiles-push'

const world = 'uma-farm'
const legacy = 'art/universes/farm-life/'
const album = 'character-art/uma-farm/uma/base-art/'
const catalogPath = album + 'index.json'
const layoutPath = artSourceLayoutKey(world)
const profilePattern = /^profiles\/[a-z0-9][a-z0-9-]*\.[a-f0-9]{16}\.webp$/
const noCache = 'private,no-store'
const sha = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex')
const md5 = (bytes: Uint8Array) => createHash('md5').update(bytes).digest('base64')

/** Keep the legacy profile record available while new profile files live at canonical keys. */
export async function publishFarmProfileCatalog(storage: GcloudStorageClient, index: ProfilesIndex, files: ReadonlyMap<string, Uint8Array>, stage: string): Promise<boolean> {
  const published = await storage.readVersioned(layoutPath)
  if (!published) return false
  const rawLayout = JSON.parse(published.bytes.toString('utf8')) as { pending?: string[] }
  const layout = parseArtSourceLayout(rawLayout, world)
  const [current, previous, rawRanker] = await Promise.all([
    storage.readVersioned(catalogPath), storage.readVersioned(legacy + 'profiles/index.json'), storage.read('ranker/plan.json'),
  ])
  if (!current || !rawRanker) throw new Error('Farm profiles need the canonical base-art catalog and the current Ranker plan')
  const catalog = JSON.parse(current.bytes.toString('utf8')) as { schemaVersion?: number; kind?: string; assets?: { path: string }[] }
  if (catalog.schemaVersion !== 1 || catalog.kind !== 'uma-art-catalog' || !Array.isArray(catalog.assets)) {
    throw new Error('Invalid canonical Farm base-art catalog')
  }
  const ranker = JSON.parse(rawRanker.toString('utf8')) as { identities?: { id: string; name: string }[] }
  if (!Array.isArray(ranker.identities)) throw new Error('The Ranker plan has no Farm identities')
  const names = new Map(index.characters.map(person => [person.id, person.name]))
  const moves = new Map(layout.from)
  const profilePaths = new Set([...layout.to.values()].filter(move => move.from.startsWith(legacy + 'profiles/')).map(move => move.to))
  const profiles = index.profiles.map(profile => {
    const name = names.get(profile.character)
    const identity = name && ranker.identities!.filter(person => nameKey(person.name) === nameKey(name))
    if (!identity || identity.length !== 1 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(identity[0]!.id) ||
        !profilePattern.test(profile.path) || profile.path.split('.')[1] !== profile.sha256.slice(0, 16)) {
      throw new Error('A Farm profile has no unique Ranker identity or approved storage path')
    }
    const from = legacy + profile.path, leaf = basename(profile.path), to = album + 'images/' + leaf
    const bytes = files.get(leaf)
    if (!bytes || bytes.byteLength !== profile.bytes || sha(bytes) !== profile.sha256) throw new Error('Farm profile bytes do not match the approved release')
    const move: ArtRelocation = { from, to, sha256: profile.sha256, bytes: profile.bytes }
    const earlier = moves.get(from)
    if (earlier && (earlier.to !== to || earlier.sha256 !== move.sha256 || earlier.bytes !== move.bytes)) {
      throw new Error('A Farm profile conflicts with a published art relocation')
    }
    moves.set(from, move)
    return { move, leaf, checksum: md5(bytes), asset: { actorId: identity[0]!.id, name, title: profile.outfit,
      path: to.slice('character-art/'.length), sha256: profile.sha256, bytes: profile.bytes, width: profile.width, height: profile.height } }
  })
  const nextLayout = { schemaVersion: 1, kind: 'uma-art-source-layout', world, moves: [...moves.values()],
    ...(rawLayout.pending?.length ? { pending: rawLayout.pending } : {}),
  }
  parseArtSourceLayout(nextLayout, world)
  await storage.uploadImmutable(profiles.map(profile => ({ objectPath: profile.move.to, localPath: resolve(stage, 'profiles', profile.leaf) })))
  const checksums = await storage.checksums(album + 'images/')
  if (profiles.some(profile => checksums.get(profile.move.to) !== profile.checksum)) throw new Error('A published profile failed its readback checksum')

  const putIndex = async (objectPath: string, generation: string, data: unknown, file: string) => {
    const localPath = resolve(stage, file)
    await writeFile(localPath, JSON.stringify(data) + '\n')
    await storage.replace({ objectPath, localPath }, noCache, generation)
  }
  if (moves.size !== layout.from.size) await putIndex(layoutPath, published.generation, nextLayout, 'source-layout.json')
  const assets = catalog.assets.filter(asset => !profilePaths.has('character-art/' + asset.path))
  await putIndex(catalogPath, current.generation, { ...catalog, assets: [...assets, ...profiles.map(profile => profile.asset)] }, 'base-art.json')
  await putIndex(legacy + 'profiles/index.json', previous?.generation ?? '0', index, 'profiles.json')
  return true
}
