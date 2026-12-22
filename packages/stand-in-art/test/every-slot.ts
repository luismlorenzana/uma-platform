// Shared: ask for every slot a game has, for a few Heroines, every foe, every place at every hour, and look at each answer.
import { expect } from 'vitest'
import { needs, standIn, type Game } from '../src/index.js'
import { CLEARED, HELD } from './roster.js'

/** A picture's address, checked: a whole SVG with no broken number in it, or a PNG. */
export function whole(url: string): 'svg' | 'png' {
  if (url.startsWith('data:image/png;base64,')) { expect(url.startsWith('data:image/png;base64,iVBORw0KGgo')).toBe(true); return 'png' }
  const text = decodeURIComponent(url.slice('data:image/svg+xml,'.length)), bad = /NaN|undefined|Infinity|\[object|null/.exec(text)
  expect(bad?.[0]).toBeUndefined()
  const open: string[] = []
  for (const [, close, name, self] of text.matchAll(/<(\/?)([a-zA-Z]+)[^>]*?(\/?)>/g)) { if (self) continue; if (close) expect(open.pop()).toBe(name); else open.push(name!) }
  expect(open).toEqual([])
  for (const [, id] of text.matchAll(/url\(#(\w+)\)/g)) if (!text.includes(`id='${id}'`)) throw new Error(`no paint called ${id}`)
  return 'svg'
}
export function askForAll(game: Game, which: 'foes' | 'more foes' | 'the rest'): { asked: number; biggest: number } {
  let asked = 0, biggest = 0
  for (const need of needs(game, { heroines: [CLEARED[0], CLEARED[1], HELD[0]] })) {
    // The foes are most of the work, so their five courts are shared between two files.
    const part = need.slot.kind !== 'foe' ? 'the rest' : /^(arclight|nacre|cindervale)/.test(need.slot.subject) ? 'foes' : 'more foes'
    if (part !== which) continue
    const art = standIn({ ...need.slot, game }), at = `${game} ${JSON.stringify(need.slot)}`
    whole(art.url)
    // The frame never changes shape, or a layout would move when the real picture lands.
    if (art.sheet) { expect([art.width / art.sheet.columns, art.height / art.sheet.rows.length], at).toEqual([need.frame.width, need.frame.height]); expect(art.sheet.frames, at).toBeLessThanOrEqual(art.sheet.columns) }
    else expect([art.width, art.height], at).toEqual([need.frame.width, need.frame.height])
    expect(art.source).toBe('stand-in')
    asked++; biggest = Math.max(biggest, art.url.length)
  }
  return { asked, biggest }
}
