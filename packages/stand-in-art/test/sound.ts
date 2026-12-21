// Shared by the sprite tests: a frame's print, and everything the format asks of a set.
import { parseSpriteSet } from '@luismlorenzana/uma-data'
import { expect } from 'vitest'
import type { BuiltSet } from '../src/sprites/index.js'

/** The pixels of one frame, as a short key. */
export function print(b: BuiltSet, action: string, index = 0): string {
  const f = b.set.actions[action]!.frames[index]!, p = b.pages[f.page]!
  let h = 2166136261
  for (let y = 0; y < f.h; y += 3) for (let x = 0; x < f.w; x += 3) { const k = ((f.y + y) * p.width + f.x + x) * 4; for (let c = 0; c < 4; c++) { h ^= p.data[k + c]!; h = Math.imul(h, 16777619) } }
  return `${f.w}x${f.h}:${h >>> 0}`
}
/** Everything the format asks of a set, beyond what uma-data's own parser checks. */
export function sound(b: BuiltSet): void {
  const set = parseSpriteSet(b.set, 'set'), ground = Math.round(set.cell * 240 / 256)
  expect(set.pages.map((p) => [p.width, p.height])).toEqual(b.pages.map((p) => [p.width, p.height]))
  for (const p of b.pages) { expect(p.data.length).toBe(p.width * p.height * 4); expect(p.height).toBeLessThanOrEqual(2048) }
  for (const [name, a] of Object.entries(set.actions)) for (const [i, f] of a.frames.entries()) {
    expect(f.dx, `${name} ${i}`).toBeGreaterThan(0)
    expect(f.dx + f.w, `${name} ${i} keeps a clear border`).toBeLessThan(set.cell)
    if (f.air) expect(f.bounds.bottom, `${name} ${i} is in the air`).toBeLessThan(ground)
    else expect(f.bounds.bottom, `${name} ${i} stands on row ${ground}`).toBe(ground)
    if (f.handOcclusion) expect(f.handOcclusion.x >= f.dx && f.handOcclusion.y >= f.dy).toBe(true)
  }
}
