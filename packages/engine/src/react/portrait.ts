// Whole square expressions are separate from the approved outfit. A speaker crop uses a measured frame only.
import type { Art, ArtResolver, ArtSlot, Look } from '../art.js'
import type { Files } from '../device/files.js'

/** A stage direction takes precedence over the calendar; no look leaks onto backgrounds or key art. */
export function dress(slot: ArtSlot, calendar: Look | undefined): ArtSlot {
  if (slot.look || !calendar || slot.kind !== 'portrait' && slot.kind !== 'expression') return slot
  return { ...slot, look: calendar }
}

export function baseFor(resolver: ArtResolver, slot: ArtSlot) {
  const art = resolver.resolve(slot)
  // Stand-ins and old, painted expressions still work. They never receive a second face.
  if (slot.kind !== 'portrait' || art.source !== 'authored' || !slot.mood) return art
  if (slot.mood === 'neutral' || art.key.endsWith('/' + slot.mood)) return art
  const face = resolver.resolve({ kind: 'expression', subject: slot.subject, mood: slot.mood })
  return face.source === 'authored' && face.key.endsWith('/' + slot.mood) && validTile(face) ? { ...art, emote: face } : art
}

/** One promise per cold picture. Keep the signed file cache's ownership and eviction policy. */
const pending = new WeakMap<Files, Map<string, Promise<string>>>()
export function ready(files: Files, art: Art, url = art.url): Promise<string> {
  if (!art.signed) return Promise.resolve(url)
  let byUrl = pending.get(files)
  if (!byUrl) { byUrl = new Map(); pending.set(files, byUrl) }
  let job = byUrl.get(url)
  if (!job) {
    job = files.picture(url).then(async src => {
      const image = new Image()
      image.src = src
      await image.decode?.()
      return src
    }).finally(() => byUrl.delete(url))
    byUrl.set(url, job)
  }
  return job
}

export function validTile(art: Pick<Art, 'tile' | 'width' | 'height'>) {
  const f = art.tile
  return !!f && f.version === 1 && [f.x, f.y, f.size, art.width, art.height].every(Number.isSafeInteger) &&
    f.size > 0 && f.x >= 0 && f.y >= 0 && f.x + f.size <= art.width && f.y + f.size <= art.height
}
