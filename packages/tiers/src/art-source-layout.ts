import { ART_FOLDERS, type ArtUniverse } from './art-taxonomy.js'

const worldsByUniverse = { 'farm-life': 'uma-farm', cyberpunk: 'uma-cyberpunk' } as const
const leaf = '[a-z0-9][a-z0-9-]*\\.[a-f0-9]{16}\\.(?:png|webp)'
const legacyKey = new RegExp(`^(?:art/universes/(farm-life|cyberpunk)/(?:images/|profiles/|portraits/(?:bases|faces)/)|enemy-art/(cyberpunk)/images/)(${leaf})$`)
const sceneKey = /^art\/universes\/cyberpunk\/scene-splashes\/images\/([a-f0-9]{64}\.png)$/
const category = 'base-art|expressions|splash-art|sprites|duos|weapons|pajama-outfits|wedding-anniversary-outfits|pajama-splash|wedding-anniversary-splash'
const canonicalKey = new RegExp(`^character-art/(uma-farm|uma-cyberpunk)/(${ART_FOLDERS.join('|')})/(${category})/images/(${leaf}|[a-f0-9]{64}\\.png)$`)
const sha = /^[a-f0-9]{64}$/

export type MigratedWorld = typeof worldsByUniverse[keyof typeof worldsByUniverse]
export interface ArtRelocation { from: string; to: string; sha256: string; bytes: number }
export interface ArtSourceLayout {
  from: ReadonlyMap<string, ArtRelocation>
  to: ReadonlyMap<string, ArtRelocation>
}

export function artSourceWorld(path: string): MigratedWorld | undefined {
  const match = legacyKey.exec(path)
  const universe = match?.[1] ?? match?.[2]
  if (universe === 'farm-life' || universe === 'cyberpunk') return worldsByUniverse[universe]
  if (sceneKey.test(path)) return 'uma-cyberpunk'
  return canonicalKey.exec(path)?.[1] as MigratedWorld | undefined
}

export const artSourceLayoutKey = (world: ArtUniverse): string => `character-art/${world}/source-layout.json`

/** Only hash-preserving relocations for normal published art in the same world. */
export function parseArtSourceLayout(value: unknown, world: MigratedWorld): ArtSourceLayout {
  const layout = value as { schemaVersion?: unknown; kind?: unknown; world?: unknown; moves?: unknown } | null
  if (layout?.schemaVersion !== 1 || layout.kind !== 'uma-art-source-layout' || layout.world !== world || !Array.isArray(layout.moves)) {
    throw new Error('Invalid art source layout')
  }
  const from = new Map<string, ArtRelocation>(), to = new Map<string, ArtRelocation>()
  for (const item of layout.moves as Partial<ArtRelocation>[]) {
    if (!item || typeof item.from !== 'string' || typeof item.to !== 'string' || typeof item.sha256 !== 'string' ||
        typeof item.bytes !== 'number' || !Number.isSafeInteger(item.bytes) || item.bytes < 1 || !sha.test(item.sha256)) {
      throw new Error('Invalid art relocation')
    }
    const source = legacyKey.exec(item.from), target = canonicalKey.exec(item.to)
    const scene = sceneKey.exec(item.from)?.[1]
    const file = source?.[3] ?? scene
    if (!file || file !== target?.[4] || artSourceWorld(item.from) !== world || target[1] !== world ||
        (scene ? target[3] !== 'splash-art' || scene !== item.sha256 + '.png' : file.split('.')[1] !== item.sha256.slice(0, 16)) ||
        from.has(item.from) || to.has(item.to)) {
      throw new Error('Art relocation escapes its world, changes the source file, or duplicates a path')
    }
    const move = { from: item.from, to: item.to, sha256: item.sha256, bytes: item.bytes }
    from.set(move.from, move)
    to.set(move.to, move)
  }
  return { from, to }
}
