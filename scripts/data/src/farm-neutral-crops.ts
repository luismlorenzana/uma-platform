import { createHash } from 'node:crypto'
import { readFile, realpath } from 'node:fs/promises'
import { isAbsolute, relative, resolve, sep } from 'node:path'
import type { PackedDialoguePortraits } from './dialogue-portrait-release'
import { decodeRgba, encodeLossless, imageDistance, type Rgba } from './enemy-images'
import { planStandardFarmWardrobe } from './farm-wardrobe-illustrations'
import { cropProblem, faceExtent, faceOnBase, packProfile, profileCrop } from './profiles'

export const NEUTRAL_SIZE = { width: 525, height: 700 } as const
export const FACE_SIZE = { width: 224, height: 224 } as const
const seasonal = new Set(['spring', 'summer', 'fall', 'winter'])
const digest = /^[a-f0-9]{64}$/
const residentId = /^[1-9]\d*$/
const reserved = /(?:^|[\\/.])(?:private|owner-private|owner-only|private-variants|private-art-outbox|art-private|secrets)(?:[\\/.]|$)/i
const sha = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex')

type Point = { left: number; top: number }
type ImageSource = { path: string; sha256: string; width: number; height: number }
type Frame = { actorId: string; storyId: string; outfit: string; sourceBaseSha256: string; crop: Point; face: Point; pixelsSha256?: string }
type CropJob = Frame & { source: ImageSource }
type PortraitBase = PackedDialoguePortraits['bases'][string]

function inside(root: string, path: string): boolean {
  const subpath = relative(root, path)
  return !!subpath && !isAbsolute(subpath) && subpath !== '..' && !subpath.startsWith('..' + sep) && !reserved.test(path)
}

async function ordinaryFile(root: string, name: string): Promise<Buffer> {
  const candidate = resolve(root, name)
  if (!inside(root, candidate)) throw new Error('A Farm Neutral file left the ordinary wardrobe directory.')
  const path = await realpath(candidate)
  if (!inside(root, path)) throw new Error('A Farm Neutral file left the ordinary wardrobe directory.')
  return readFile(path)
}

async function localContent(path: string): Promise<string> {
  const ordinary = (value: string) => value.split(/[\\/]/).includes('content') && !reserved.test(value)
  if (!ordinary(resolve(path))) throw new Error('Use ordinary, ignored Farm content for Neutral cropping.')
  const actual = await realpath(path)
  if (!ordinary(actual)) throw new Error('Use ordinary, ignored Farm content for Neutral cropping.')
  return actual
}

function fits(point: Point, size: { width: number; height: number }, source: { width: number; height: number }): boolean {
  return !!point && Number.isSafeInteger(point.left) && Number.isSafeInteger(point.top) &&
    point.left >= 0 && point.top >= 0 && point.left + size.width <= source.width && point.top + size.height <= source.height
}

export async function loadFarmNeutralFrames(wardrobe: string, recipe: string) {
  const root = await localContent(wardrobe)
  const recipePath = await localContent(recipe)
  const [catalogBytes, recipeBytes] = await Promise.all([ordinaryFile(root, 'wardrobe.json'), readFile(recipePath)])
  const catalog = JSON.parse(catalogBytes.toString('utf8')) as {
    actors: { actorId: string; storyId: string; outfits: { outfit: string; base: ImageSource }[] }[]
  }
  planStandardFarmWardrobe(catalog)
  const selection = JSON.parse(recipeBytes.toString('utf8')) as { kind?: string; schemaVersion?: number; wardrobeSha256?: string; frames?: Frame[] }
  if (selection?.kind !== 'farm-neutral-frames' || selection.schemaVersion !== 1 || selection.wardrobeSha256 !== sha(catalogBytes) || !Array.isArray(selection.frames)) {
    throw new Error('The Farm Neutral framing recipe does not match this wardrobe catalog.')
  }
  const bySlot = new Map<string, Frame>()
  for (const frame of selection.frames) {
    const key = frame?.actorId + '/' + frame?.outfit
    if (!frame || !residentId.test(frame.storyId) || !digest.test(frame.sourceBaseSha256) || bySlot.has(key) ||
        (frame.pixelsSha256 !== undefined && !digest.test(frame.pixelsSha256))) {
      throw new Error('The Farm Neutral recipe repeats a slot or has an invalid source pin.')
    }
    bySlot.set(key, frame)
  }
  const jobs: CropJob[] = catalog.actors.flatMap(actor => actor.outfits.map(look => {
    const key = actor.actorId + '/' + look.outfit
    const frame = bySlot.get(key)
    if (!frame || frame.storyId !== actor.storyId || !Number.isSafeInteger(Number(frame.storyId)) ||
        frame.sourceBaseSha256 !== look.base.sha256 || !fits(frame.crop, NEUTRAL_SIZE, look.base) || !fits(frame.face, FACE_SIZE, NEUTRAL_SIZE)) {
      throw new Error(`${key}: expected a native Neutral crop and face window for the selected base.`)
    }
    return { ...frame, source: look.base }
  }))
  if (jobs.length !== bySlot.size) throw new Error('The Farm Neutral recipe includes a slot outside the wardrobe.')
  return { root, recipePath, jobs, recipeSha256: sha(recipeBytes) }
}

export async function requireFarmNeutralApproval(file: string, recipeSha256: string): Promise<string> {
  const approval = JSON.parse(await readFile(await localContent(file), 'utf8')) as {
    kind?: string; status?: string; by?: string; recipeSha256?: string; approvedOn?: string
  }
  if (approval?.kind !== 'farm-neutral-framing-approval' || approval.status !== 'approved' || approval.by !== 'owner' ||
      approval.recipeSha256 !== recipeSha256 || !/^\d{4}-\d{2}-\d{2}$/.test(approval.approvedOn ?? '')) {
    throw new Error('The Farm Neutral framing approval does not pin this exact recipe.')
  }
  return approval.approvedOn!
}

export function neutralPixels(source: Rgba, crop: Point): Rgba {
  if (!fits(crop, NEUTRAL_SIZE, source)) throw new Error('The native Farm Neutral crop leaves its source image.')
  const { width, height } = NEUTRAL_SIZE
  const data = new Uint8Array(width * height * 4)
  const stride = width * 4
  for (let y = 0; y < height; y++) {
    const start = ((crop.top + y) * source.width + crop.left) * 4
    data.set(source.data.subarray(start, start + stride), y * stride)
  }
  return { width, height, data }
}

export async function renderFarmNeutral(root: string, job: CropJob) {
  const input = await ordinaryFile(root, job.source.path)
  const label = job.actorId + '/' + job.outfit
  if (sha(input) !== job.sourceBaseSha256) throw new Error(`${label}: the approved wardrobe PNG changed.`)
  const source = await decodeRgba(input)
  if (source.width !== job.source.width || source.height !== job.source.height) throw new Error(`${label}: the wardrobe dimensions changed.`)
  const rgba = neutralPixels(source, job.crop)
  const pixelsSha256 = sha(rgba.data)
  if (job.pixelsSha256 && pixelsSha256 !== job.pixelsSha256) throw new Error(`${label}: the crop differs from its reviewed pixels.`)
  const bytes = await encodeLossless(rgba)
  const delta = imageDistance(await decodeRgba(bytes), rgba)
  if (delta.alpha || delta.color) {
    throw new Error(`${label}: the lossless Neutral WebP does not reproduce the reviewed crop.`)
  }
  return { rgba, bytes, pixelsSha256 }
}

export async function packFarmNeutralBase(root: string, job: CropJob): Promise<PortraitBase> {
  const {rgba, bytes} = await renderFarmNeutral(root, job)
  const base = {width: rgba.width, height: rgba.height, bytes, face: job.face}
  if (!seasonal.has(job.outfit)) return base
  const bounds = faceOnBase(faceExtent([], FACE_SIZE), job.face)
  const crop = profileCrop(bounds, NEUTRAL_SIZE)
  const error = cropProblem(crop, bounds)
  const label = job.actorId + '/' + job.outfit
  if (error) throw new Error(`${label}: ${error}`)
  const profile = await packProfile(rgba, crop, label)
  return { ...base, profile }
}

/** A moved Neutral can only use face tiles explicitly fitted to it. Keep the rest of the wardrobe usable. */
export function replaceFarmNeutrals(packed: PackedDialoguePortraits, incoming: Record<string, PortraitBase>): PackedDialoguePortraits {
  const bases = { ...packed.bases }
  const changed = new Set<string>()
  for (const [outfit, item] of Object.entries(incoming)) {
    const prior = bases[outfit]
    if (!prior || prior.face.left !== item.face.left || prior.face.top !== item.face.top ||
        !Buffer.from(prior.bytes).equals(item.bytes)) {
      bases[outfit] = item
      changed.add(outfit)
    }
  }
  if (!changed.size) return packed
  // A short outfit (wedding) can also be the start of a longer numbered outfit's scoped key.
  const outfits = Object.keys(bases).sort((a, b) => b.length - a.length)
  const faces: PackedDialoguePortraits['faces'] = {}
  const shared: PackedDialoguePortraits['faces'] = {}
  for (const [expression, face] of Object.entries(packed.faces)) {
    const scope = outfits.find(outfit => expression.startsWith(`look-${outfit}-`))
    if (!scope) shared[expression] = face
    else if (!changed.has(scope)) faces[expression] = face
  }
  for (const outfit of outfits.filter(name => !changed.has(name))) {
    for (const [expression, face] of Object.entries(shared)) faces[`look-${outfit}-${expression}`] ??= face
  }
  return { ...packed, bases, faces }
}
