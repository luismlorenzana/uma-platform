import { createHash } from 'node:crypto'
import { artKey, ART_FRAMES, isKeyArt, type ArtFile, type ArtSlot } from '@luismlorenzana/uma-engine'
import sharp from 'sharp'
import { slotOf, type Pictures } from './pictures.ts'

/** A fallback does not count as a new commission in library coverage. */
export function closest(requested: ArtSlot, lead: string, have: (key: string) => boolean) {
  if (!isKeyArt(requested) || (requested.kind !== 'portrait' && requested.kind !== 'splash')) return
  const subject = requested.subject === 'title' ? lead : requested.subject
  const looks = requested.look?.startsWith('wedding') ? ['wedding', 'outing', 'spring']
    : requested.look?.startsWith('true-love') ? ['outing', 'spring']
    : requested.look?.startsWith('ending') ? ['awakened', 'spring'] : ['spring']
  return looks.map(look => artKey({ kind: 'portrait', subject, look })).find(have)
}

/**
 * A real scene selection always wins. For a protected gap use only the same person's
 * approved portrait. The title has no subject, so the caller supplies the opening lead.
 */
export async function placeApproved(pictures: Pictures, held: readonly string[], lead: string) {
  const { index, files } = pictures
  const framed = new Map<string, ArtFile>()
  let reused = 0
  for (const key of held) {
    if (Object.hasOwn(index.files, key)) continue
    const requested = slotOf(key)
    const source = closest(requested, lead, candidate => !!index.files[candidate]?.from)
    const portrait = source ? index.files[source] : undefined
    if (!portrait?.from) continue
    if (requested.kind === 'portrait') {
      index.files[key] = portrait
    } else if (requested.kind === 'splash') {
      let frame = framed.get(portrait.path)
      if (!frame) {
        const bytes = files.get(portrait.path)
        if (!bytes || digest(bytes) !== portrait.sha256) throw Error('Missing approved fallback bytes')
        frame = await fitApproved(bytes, portrait.from, files)
        framed.set(portrait.path, frame)
      }
      index.files[key] = frame
    } else continue
    reused++
  }
  return reused
}

const digest = (data: Uint8Array) => createHash('sha256').update(data).digest('hex')

/** Keep the whole figure. The scene shows through the sides on a wide screen. */
export async function fitApproved(bytes: Uint8Array, from: string, files: Map<string, Uint8Array>): Promise<ArtFile> {
  const { width, height } = ART_FRAMES.splash
  const data = await sharp(bytes).resize({ width, height, fit: 'contain', background: '#00000000' })
    .webp({ quality: 88 }).toBuffer()
  const sha256 = digest(data), path = 'files/portrait.' + sha256 + '.webp'
  files.set(path, new Uint8Array(data))
  return { path, sha256, bytes: data.length, width, height, from }
}
