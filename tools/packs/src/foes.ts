// The foes' pictures: what the Enemy Art board has published for a game, by the subject its fight asks for (`foe/<subject>`).
//
// The board's catalog is the one the hosted Enemy Art reader opens, `enemy-art/<world>/base-art/index.json`, with one more
// field: each picture's `subject`, the foe it's of. A foe's slot has dots in it, and the album's own `actorId` may not, so the
// subject is said apart. Nothing here opens anything but that catalog and the pictures it names. uma-farm#352 asked for it.
import { createHash } from 'node:crypto'
import { artKey, isId, type ArtFile, type Game } from '@luismlorenzana/uma-engine'
import { KINDS } from '@uma-platform/stand-in-story/tools'
import sharp from 'sharp'
import { checkedPicture } from './expressions.ts'
import { HOLLOW_REGIONS } from './hollow.ts'
import type { Approved, Pictures, ReadLibrary, Shelf } from './pictures.ts'

export const ENEMIES = 'gs://uma-platform-content/enemy-art/'
const WORLD: Readonly<Record<Game, string>> = { farm: 'uma-farm', quest: 'uma-quest', cyberpunk: 'uma-cyberpunk' }
/** A coven's ranks, uma-farm's `RANKS`. */
const RANKS = ['lieutenant', 'herald', 'queen'] as const
/** What a lost thing in a story's own fight was, before it was lost. */
const THINGS = ['umbrella', 'suitcase', 'clock'] as const

/**
 * The foes a game asks for by what they are, not by a slot: on the Farm, a lost thing by its kind or by what it was, and a
 * coven woman with no name yet by her coven and rank. The ten covens are the five mirrors' pairs.
 */
export function plainFoes(game: Game): string[] {
  if (game !== 'farm') return []
  const covens = HOLLOW_REGIONS.slice(1, -1).flatMap((region) => region.split('-'))
  return [...[...KINDS, ...THINGS].map((what) => `hollowborn-${what}`), ...covens.flatMap((coven) => RANKS.map((rank) => `${coven}-coven-${rank}`))]
}

/** Every picture the board has published of this game's foes: its named ones by slot, and the plain ones above. */
export async function readFoeShelf(game: Game, read: ReadLibrary, slots: Iterable<string>): Promise<Shelf> {
  const world = WORLD[game], folder = `${world}/base-art`, shelf: Shelf = { approved: [], unnamed: 0, spare: 0 }
  const bytes = await read(`${folder}/index.json`)
  if (!bytes) return shelf
  const catalog = JSON.parse(new TextDecoder().decode(bytes)) as { schemaVersion?: unknown; kind?: unknown; assets?: unknown } | null
  if (catalog?.schemaVersion !== 1 || catalog.kind !== 'uma-art-catalog' || !Array.isArray(catalog.assets)) throw new Error(`enemy-art/${folder} isn't a catalog this tool knows`)
  const foes = new Set([...slots, ...plainFoes(game)]), seen = new Set<string>()
  for (const asset of catalog.assets as Partial<Record<string, unknown>>[]) {
    const { subject, sha256, path, bytes, width, height } = asset
    if (typeof sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(sha256) || typeof path !== 'string' ||
      !new RegExp(`^${folder}/images/[a-z0-9][a-z0-9-]*\\.${sha256.slice(0, 16)}\\.(?:png|webp)$`).test(path) ||
      ![bytes, width, height].every((n) => Number.isSafeInteger(n) && (n as number) > 0)) throw new Error(`enemy-art/${folder} has a picture outside its own board`)
    // One of no foe this game has, or of nobody said, isn't used: a guess could put a Heroine in a fight.
    if (!isId(subject) || !foes.has(subject)) { shelf.unnamed++; continue }
    if (seen.has(subject)) { shelf.spare++; continue }
    seen.add(subject)
    shelf.approved.push({ slot: { kind: 'foe', subject }, path, sha256, bytes: bytes as number, width: width as number, height: height as number })
  }
  return shelf
}

/** A battler's frame, two wide to three high, at up to one and a half times the engine's. */
const MOST = { width: 768, height: 1152 }
/**
 * Adds a phone's copy of each to a game's pictures: the whole of her, feet on the frame's floor, on nothing, never cropped and
 * never made larger. The approved picture is checked against its hash first.
 */
export async function addFoePictures(pictures: Pictures, wanted: readonly Approved[], read: ReadLibrary): Promise<void> {
  const entries = Object.entries(pictures.index.files) as [string, ArtFile][], have = new Set(entries.map(([key]) => key))
  for (const item of wanted) {
    const key = artKey(item.slot)
    if (item.slot.kind !== 'foe' || have.has(key)) throw Error('Conflicting approved art slot')
    have.add(key)
    const bytes = await checkedPicture(item, read)
    if ((await sharp(bytes).stats()).isOpaque) throw Error(`foe/${item.slot.subject} stands on a wall, and a foe stands on nothing`)
    const width = Math.min(MOST.width, item.width - (item.width % 2)), height = width * MOST.height / MOST.width
    const { data, info } = await sharp(bytes).resize({ width, height, fit: 'contain', position: 'bottom', background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp({ quality: 82, alphaQuality: 90 }).toBuffer({ resolveWithObject: true })
    const sha256 = createHash('sha256').update(data).digest('hex'), path = `files/foe.${sha256}.webp`
    pictures.files.set(path, new Uint8Array(data))
    entries.push([key, { path, sha256, bytes: data.byteLength, width: info.width, height: info.height, cutout: true, from: item.sha256 }])
  }
  pictures.index = { ...pictures.index, files: Object.fromEntries(entries.sort(([a], [b]) => (a < b ? -1 : 1))) }
}
