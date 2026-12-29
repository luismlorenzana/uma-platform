// Published emotes are complete squares. Approval binds a mood to a hash, never to its place in an array.
import { createHash } from 'node:crypto'
import { artKey, isId, type ArtFile, type Mood } from '@luismlorenzana/uma-engine'
import sharp from 'sharp'
import type { Approved, ReadLibrary } from './pictures.ts'

export const EMOTES = ['neutral', 'happy', 'worried', 'pouting', 'tender', 'flustered', 'loving', 'determined', 'angry', 'relieved', 'thinking'] as const satisfies readonly Mood[]
const SIDE = 256, PAD = 4, PITCH = SIDE + 2 * PAD, COLS = 4, ROWS = 3
const hash = (v: Uint8Array) => createHash('sha256').update(v).digest('hex')
const positive = (n: unknown): n is number => Number.isSafeInteger(n) && Number(n) > 0
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)

/** Missing boards and old empty boards mean "no approved set". A partial selection is never silently upgraded. */
export function emotes(data: unknown, world: string, group: string, bases: unknown): Approved[] {
  if (!object(data) || data.schemaVersion !== 1 || data.kind !== 'canon-art-catalog' || data.world !== world ||
    data.group !== group || data.category !== 'expressions' || !Array.isArray(data.assets)) throw Error('Invalid expression catalog')
  if (!Object.hasOwn(data, 'faceEmotes')) return []
  if (!object(bases) || !Array.isArray(bases.assets) || !bases.rosterRevision || !bases.placementRevision ||
    data.rosterRevision !== bases.rosterRevision || data.placementRevision !== bases.placementRevision) throw Error('Stale expression placement')
  const roster = new Set(bases.assets.map(a => a.actorId as string))
  const info = data.faceEmotes
  if (!object(info) || info.schemaVersion !== 1 || !object(info.sets)) throw Error('Expected expression selections')
  const media = new Map<string, Approved>()
  for (const a of data.assets) {
    if (!object(a)) throw Error('Bad expression row')
    const { actorId, path, width, height, sha256, bytes } = a
    if (!isId(actorId) || !roster.has(actorId) || typeof sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(sha256) ||
      path !== [world, group, actorId, 'expressions', sha256 + '.png'].join('/') || typeof path !== 'string' ||
      !positive(bytes) || !positive(width) || width !== height || width < SIDE || width > 8192) throw Error('Invalid expression media')
    if (media.has(actorId + '/' + sha256)) throw Error('Duplicate expression media')
    media.set(actorId + '/' + sha256, { slot: { kind: 'expression', subject: actorId }, path, bytes, width, height, sha256 })
  }
  const approved: Approved[] = []
  for (const [subject, moods] of Object.entries(info.sets)) {
    if (!isId(subject) || !roster.has(subject) || !object(moods) || Object.keys(moods).length !== EMOTES.length) throw Error('Incomplete expression set')
    if (new Set(Object.values(moods)).size !== EMOTES.length) throw Error('A selection repeats an expression')
    for (const mood of EMOTES) {
      const sha = moods[mood]
      const piece = typeof sha === 'string' && Object.hasOwn(moods, mood) && media.get(subject + '/' + sha)
      if (!piece) throw Error('Missing approved expression for its own actor')
      approved.push({ ...piece, slot: { kind: 'expression', subject, mood } })
    }
  }
  if (media.size && !approved.length) throw Error('No active expression selection')
  return approved
}

export async function checkedPicture(item: Approved, read: ReadLibrary) {
  const bytes = await read(item.path)
  if (!bytes) throw Error('An approved picture is in the catalog and not in the library')
  if (bytes.length !== item.bytes || hash(bytes) !== item.sha256) throw Error("This isn't the picture that was approved")
  const info = await sharp(bytes).metadata()
  if (info.width !== item.width || info.height !== item.height || (info.pages ?? 1) !== 1 ||
    (item.slot.kind === 'expression' && info.format !== 'png')) throw Error('Approved image dimensions or encoding do not match')
  return bytes
}

/** One page per subject, never one per outfit, scene, or speaker turn. Neutral also has a cold-list thumbnail. */
export async function expressionPages(wanted: readonly Approved[], read: ReadLibrary, files: Map<string, Uint8Array>) {
  const rows = new Map<string, Map<Mood, Approved>>()
  for (const item of wanted) {
    const { subject, mood } = item.slot
    if (item.slot.kind !== 'expression') continue
    const one = rows.get(subject) ?? new Map<Mood, Approved>()
    if (!mood || one.has(mood) || !EMOTES.includes(mood as typeof EMOTES[number])) throw Error('Invalid expression choice')
    one.set(mood, item)
    rows.set(subject, one)
  }
  const deliver = (data: Uint8Array, width: number, height: number) => {
    const sha256 = hash(data), path = 'files/expression.' + sha256 + '.webp'
    files.set(path, new Uint8Array(data))
    return { path, width, height, bytes: data.byteLength, sha256 }
  }
  const entries: [string, ArtFile][] = []
  const options = { quality: 82, alphaQuality: 90 }
  for (const row of rows.values()) {
    const tiles: sharp.OverlayOptions[] = []
    const parts: { asset: Approved; x: number; y: number }[] = []
    let neutral: ReturnType<typeof deliver> | undefined
    for (const [i, mood] of EMOTES.entries()) {
      const asset = row.get(mood)
      if (!asset || asset.width < SIDE || asset.height !== asset.width) throw Error('Expected all eleven approved squares')
      const input = await checkedPicture(asset, read)
      const tile = sharp(input).resize(SIDE, SIDE, { withoutEnlargement: true }).ensureAlpha()
      if (mood === 'neutral') neutral = deliver(await tile.clone().webp(options).toBuffer(), SIDE, SIDE)
      const left = i % COLS * PITCH, top = Math.floor(i / COLS) * PITCH
      const padded = await tile.extend({ top: PAD, bottom: PAD, left: PAD, right: PAD, extendWith: 'copy' }).png().toBuffer()
      tiles.push({ input: padded, left, top })
      parts.push({ asset, x: left + PAD, y: top + PAD })
    }
    const width = COLS * PITCH, height = ROWS * PITCH
    const page = deliver(await sharp({ create: { width, height, channels: 4, background: '#00000000' } })
      .composite(tiles).webp(options).toBuffer(), width, height)
    for (const { asset, x, y } of parts) {
      entries.push([artKey(asset.slot), { ...page, from: asset.sha256, tile: { version: 1, x, y, size: SIDE },
        ...(asset.slot.mood === 'neutral' && neutral && { small: neutral }) }])
    }
  }
  return entries
}
