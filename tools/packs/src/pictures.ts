// The pictures layer: what the art library has approved and published, by soul ID, as the slots a game asks for.
//
// The library's catalogs say whose a picture is and, for some, which outfit it is. One with no outfit isn't used: its number
// isn't a rule, and a guess could put her in the wrong clothes. Nothing here opens anything but the published catalogs and
// the pictures they name.
import { createHash } from 'node:crypto'
import { artKey, isId, type ArtFile, type ArtIndex, type ArtSlot, type Game, type Look } from '@luismlorenzana/uma-engine'
import { artId, parseArtObjectKey, verifyArtPair, type ArtAddress } from '@uma-platform/art-library'
import sharp from 'sharp'
import { EMOTES, checkedPicture, emotes, expressionPages } from './expressions.ts'

/** Reads a published file by its path under the library's `character-art/`, or nothing when it isn't there. */
export type ReadLibrary = (path: string) => Promise<Uint8Array | undefined>
export const LIBRARY = 'gs://uma-platform-content/character-art/'
export const GROUPS = ['group-1', 'group-2', 'group-3', 'group-4', 'group-5'] as const
const WORLD: Readonly<Record<Game, string>> = { farm: 'uma-farm', quest: 'uma-quest', cyberpunk: 'uma-cyberpunk' }

/** The library's words for an outfit, and the slot it fills. The same slots in every game, each with its own clothes. */
const OUTFITS: Readonly<Record<string, Look>> = {
  spring: 'spring', summer: 'summer', fall: 'fall', winter: 'winter', pajamas: 'pajamas', swimsuit: 'swimwear', swimwear: 'swimwear', 'farm work': 'workwear', 'mechanic work': 'workwear', 'mining work': 'workwear',
  'garden party': 'outing', biker: 'outing', 'night ball': 'outing', 'magical girl': 'combat', 'body armor': 'combat', 'knight armor': 'combat', 'magical girl awakened': 'awakened', 'armored awakened': 'awakened', 'knight awakened': 'awakened',
  autumn: 'fall', 'swim suit': 'swimwear', workwear: 'workwear', outing: 'outing', combat: 'combat', awakened: 'awakened',
  'pilot suit': 'pilot',
}

export interface Approved { profile?: { left: number; top: number; size: number }; slot: ArtSlot; path: string; sha256: string; bytes: number; width: number; height: number }
export interface Shelf { approved: Approved[]; /** Published, and nobody's said which outfit it is. */ unnamed: number; /** Another one of the same slot, after the first. */ spare: number }

/** Everything a catalog says that a game can use. A catalog that isn't what it should be stops here. */
export function readCatalog(value: unknown, game: Game, group: string, category: string): Shelf {
  const catalog = value as { schemaVersion?: unknown; kind?: unknown; world?: unknown; group?: unknown; category?: unknown; assets?: unknown } | null, world = WORLD[game], at = `${world}/${group}/${category}`
  if (catalog?.schemaVersion !== 1 || catalog.kind !== 'canon-art-catalog' || catalog.world !== world || catalog.group !== group || catalog.category !== category || !Array.isArray(catalog.assets)) throw new Error(`${at} isn't a catalog this tool knows`)
  const shelf: Shelf = { approved: [], unnamed: 0, spare: 0 }, seen = new Set<string>()
  for (const asset of catalog.assets as Partial<Record<string, unknown>>[]) {
    const { actorId, sha256, path, bytes, width, height, outfit } = asset
    if (!isId(actorId) || typeof sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(sha256) || typeof path !== 'string' || !new RegExp(`^${world}/${group}/${actorId}/${category}/${sha256}\\.(?:png|webp)$`).test(path) ||
      ![bytes, width, height].every((n) => Number.isSafeInteger(n) && (n as number) > 0)) throw new Error(`${at} has a picture outside its own album`)
    const label = typeof outfit === 'string' ? outfit.trim().toLowerCase().replace(/[-_ ]+/g, ' ') : ''
    const look = Object.hasOwn(OUTFITS, label) ? OUTFITS[label] : undefined
    if (!look) { shelf.unnamed++; continue }
    const slot: ArtSlot = { kind: 'portrait', subject: actorId, look }, key = artKey(slot)
    if (seen.has(key)) { shelf.spare++; continue }
    seen.add(key)
    // Only measured, hash-bound frames may put a face on that outfit.
    const profile = asset.profileCrop as { left: number; top: number; size: number; baseSha256: string } | undefined
    if (profile !== undefined && (!profile || profile.baseSha256 !== sha256 || ![profile.left, profile.top, profile.size].every(Number.isSafeInteger) ||
      profile.left < 0 || profile.top < 0 || profile.size < 1 || profile.left + profile.size > Number(width) ||
      profile.top + profile.size > Number(height))) throw Error('Invalid profile frame for this outfit')
    shelf.approved.push({ slot, path, sha256, ...(profile && { profile }), bytes: bytes as number, width: width as number, height: height as number })
  }
  return shelf
}

/** Every full-length picture the library has published for a game. */
export async function readShelf(game: Game, read: ReadLibrary): Promise<Shelf> {
  const current = await read('v2/' + WORLD[game] + '/index.json')
  if (current) return selectedShelf(game, JSON.parse(new TextDecoder().decode(current)))
  const shelves = await Promise.all(GROUPS.map(async (group) => {
    const world = WORLD[game], folder = world + '/' + group
    const [base, faces] = await Promise.all(['base-art', 'expressions'].map(async (category) => {
      const bytes = await read(folder + '/' + category + '/board-index.json')
      return bytes && JSON.parse(new TextDecoder().decode(bytes)) as unknown
    }))
    const shelf: Shelf = base ? readCatalog(base, game, group, 'base-art') : { approved: [], unnamed: 0, spare: 0 }
    if (faces !== undefined) shelf.approved.push(...emotes(faces, world, group, base))
    return shelf
  }))
  return { approved: shelves.flatMap(({ approved }) => approved), unnamed: shelves.reduce((sum, { unnamed }) => sum + unnamed, 0), spare: shelves.reduce((sum, { spare }) => sum + spare, 0) }
}

/** A key as its slot again: `portrait/<soul>/<look>/<mood>`. */
export function slotOf(key: string): ArtSlot {
  const [kind, subject, ...rest] = key.split('/'), mood = rest.pop(), look = rest.join('/')
  return { kind: kind as ArtSlot['kind'], subject: subject!, ...(look && look !== '-' && { look }), ...(mood && mood !== '-' && { mood: mood as NonNullable<ArtSlot['mood']> }) }
}

/** A phone's full height at three pixels to one, and a card in a list. Her frame is three wide to four high, from the top of her head. */
const FULL = { width: 1050, height: 1400 }, SMALL = { width: 264, height: 352 }
/** Her face is near the top of a full-length picture, so a frame of another shape keeps that. */
const FOCUS = [0.5, 0.08] as const

export interface Pictures { index: Omit<ArtIndex, 'release'>; files: Map<string, Uint8Array> }
/** Makes the copies a phone loads. The approved picture is checked against its hash first, and only ever made smaller. */
export async function makePictures(game: Game, wanted: readonly Approved[], read: ReadLibrary): Promise<Pictures> {
  const files = new Map<string, Uint8Array>(), entries: [string, ArtFile][] = []
  const copy = async (bytes: Uint8Array, most: { width: number; height: number }, from: number) => {
    // Never larger than the picture, and always her frame's own shape.
    const width = Math.min(most.width, from - (from % 3)), height = Math.round(width * most.height / most.width)
    const { data, info } = await sharp(bytes).resize({ width, height, fit: 'cover', position: 'top' }).webp({ quality: 82, alphaQuality: 90 }).toBuffer({ resolveWithObject: true })
    const sha256 = createHash('sha256').update(data).digest('hex'), path = `files/portrait.${sha256}.webp`
    files.set(path, new Uint8Array(data))
    return { path, sha256, bytes: data.byteLength, width: info.width, height: info.height }
  }
  const used = new Set<string>()
  for (const item of wanted) {
    const key = artKey(item.slot)
    if (used.has(key)) throw Error('Conflicting approved art slot')
    used.add(key)
    if (item.slot.kind === 'expression') continue
    const { slot, sha256, width, height, profile } = item
    const bytes = await checkedPicture(item, read)
    if (slot.kind === 'splash' || slot.kind === 'sprite') {
      // Keep the approved composition intact. A wide scene must never be portrait-cropped.
      const path = 'files/' + slot.kind + '.' + sha256 + '.' + item.path.split('.').pop()
      files.set(path, bytes)
      entries.push([key, { path, width, height, bytes: bytes.length, sha256, from: sha256 }])
      continue
    }
    const { isOpaque } = await sharp(bytes).stats()
    // The full and miniature copies share a centred horizontal crop and a top-aligned vertical crop.
    const visibleWidth = Math.min(width, height * FULL.width / FULL.height)
    const visibleHeight = visibleWidth * FULL.height / FULL.width
    const left = (width - visibleWidth) / 2
    if (profile && (profile.left < left || profile.left + profile.size > left + visibleWidth ||
      profile.top + profile.size > visibleHeight)) throw Error('Profile falls outside the delivered outfit')
    const crop = profile && { x: (profile.left - left) / visibleWidth, y: profile.top / visibleHeight, size: profile.size / visibleWidth }
    entries.push([artKey(slot), { ...await copy(bytes, FULL, width), focus: FOCUS, ...(crop && { profile: crop }), ...(!isOpaque && { cutout: true as const }), small: await copy(bytes, SMALL, width), from: sha256 }])
  }
  entries.push(...await expressionPages(wanted, read, files))
  return { index: { schema: 1, game, source: 'authored', files: Object.fromEntries(entries.sort(([a], [b]) => (a < b ? -1 : 1))) }, files }
}

const wardrobe: Record<string, Look> = {
  'pajama': 'pajamas', 'swimsuit': 'swimwear', 'work': 'workwear', 'day-out': 'day-out', 'night-out': 'night-out',
  'spring': 'spring', 'summer': 'summer', 'fall': 'fall', 'winter': 'winter',
  'combat': 'combat', 'combat-awakened': 'awakened', 'pilot': 'pilot',
}

/** A selected catalog replaces the legacy boards atomically. Empty or malformed selections fail closed. */
export function selectedShelf(game: Game, value: unknown): Shelf {
  const index = value as { version: number; game: string; entries: {
    objectKey: string; bytes: number; width: number; height: number; baseSha256?: string
  }[] }
  if (index?.version !== 2 || index.game !== WORLD[game] || !Array.isArray(index.entries) || !index.entries.length) {
    throw Error('Invalid published art selection')
  }
  const slots = new Set<string>(), ids = new Map<string, string>()
  const shelf: Shelf = { approved: [], unnamed: 0, spare: 0 }
  const pairs: [ArtAddress, string | undefined][] = []
  for (const { objectKey, width, height, bytes, baseSha256 } of index.entries) {
    const { address, sha256 } = parseArtObjectKey(objectKey)
    const { subject, section, slot, form } = address
    const id = artId(address)
    if (address.game !== WORLD[game] || !isId(subject) || ids.has(id) ||
        ![bytes, width, height].every(n => Number.isSafeInteger(n) && n > 0)) throw Error('Invalid selected asset')
    ids.set(id, sha256)
    let target: ArtSlot
    if (form === 'splash') {
      pairs.push([address, baseSha256])
      target = { kind: 'splash', subject, look: slot }
    } else if (form === 'base' && Object.hasOwn(wardrobe, slot)) {
      target = { kind: 'portrait', subject, look: wardrobe[slot]! }
    } else if (section === 'expression' && form === 'face' && EMOTES.includes(slot as typeof EMOTES[number])) {
      target = { kind: 'expression', subject, mood: slot as typeof EMOTES[number] }
    } else if (section === 'sprite') {
      target = { kind: 'sprite', subject, look: slot }
    } else {
      shelf.unnamed++
      continue
    }
    const key = artKey(target)
    if (slots.has(key)) throw Error('Duplicate runtime selection')
    slots.add(key)
    shelf.approved.push({ slot: target, path: objectKey.slice('character-art/'.length), sha256, bytes, width, height })
  }
  for (const [address, digest] of pairs) {
    if (address.form !== 'splash') throw Error('Invalid selection')
    const base = { ...address, form: 'base' } as const
    verifyArtPair(base, address)
    if (!digest || ids.get(artId(base)) !== digest) throw Error('Stale splash selection')
  }
  return shelf
}
