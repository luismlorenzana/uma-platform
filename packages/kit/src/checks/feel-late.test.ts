/// <reference types="node" />
// The page check on a slow machine: pictures of the page as it was, and a page that moves on just after its picture's been taken.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { findChrome, type OpenGame } from './chrome.js'
import { checkFeel } from './feel.js'

const slow = vi.hoisted(() => ({
  /** How many pictures come late after each change of size. */
  late: 0,
  /** How many times the page moves on just after a picture. */
  moves: 0,
  taken: 0,
  /** How wide the game was in each picture that wasn't late, beside how wide the phone was. */
  widths: [] as [number, number][],
}))
vi.mock('./chrome.js', async (real) => {
  const chrome = await real<typeof import('./chrome.js')>()
  return {
    ...chrome,
    openGame: async (options: Parameters<typeof chrome.openGame>[0]): Promise<OpenGame> => {
      const game = await chrome.openGame(options)
      let old = '', left = 0
      return {
        ...game,
        size: async (at) => { if (slow.late) old = await game.shot(); left = slow.late; return game.size(at) },
        shot: async (format) => {
          slow.taken++
          if (left-- > 0) return old
          const picture = await game.shot(format)
          slow.widths.push(await game.page.eval(`[document.querySelector('.ue-frame').offsetWidth, innerWidth]`))
          if (slow.moves-- > 0) await game.page.eval(`window.moveOn()`)
          return picture
        },
      }
    },
  }
})

const made: string[] = []
afterAll(() => { for (const folder of made) rmSync(folder, { recursive: true, force: true }) })
/** White words on a dark board, on a white page. The board's further right on a bigger phone, and `moveOn` moves it too. */
const page = (script = '') => `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0;background:#fff;font:16px/1.4 sans-serif}.ue-root{height:100%}.ue-frame{position:fixed;top:0;left:0;width:100%;height:100%}
  p{position:absolute;top:120px;left:0;margin:0;padding:20px;background:#101020;color:#fff} @media (min-width:800px){p{left:560px}}</style><div class="ue-frame"><div class="ue-root"><p>Read me</p></div></div>
  <script>let n = 0; window.moveOn = () => { document.querySelector('p').style.left = (n++ % 2 ? 560 : 20) + 'px' }; ${script}</script>`
const look = async (html = page()) => {
  const dist = mkdtempSync(join(tmpdir(), 'uma-late-test-'))
  made.push(dist)
  writeFileSync(join(dist, 'index.html'), html)
  const { faults } = await checkFeel({ dist, walk: async (p) => { await p.until('.ue-root'); await p.look('it') } })
  return faults.map((f) => f.says)
}

describe.skipIf(!findChrome() && !process.env.CI)('on a slow machine', { timeout: 60_000 }, () => {
  beforeEach(() => { Object.assign(slow, { late: 0, moves: 0, taken: 0, widths: [] }) })
  it('a page isn’t judged on a picture from before its size changed', async () => {
    slow.late = 3
    expect(await look()).toEqual([])
    // Three late ones and a good one, at each of the two text sizes. The machine may have a late one of its own.
    expect(slow.taken).toBeGreaterThanOrEqual(8)
  })
  it('a page that moves on after its picture is looked at again', async () => {
    slow.moves = 3
    expect(await look()).toEqual([])
    expect(slow.taken).toBeGreaterThanOrEqual(5)
  })
  it('a game that sizes itself late is waited for', async () => {
    const fits = `const frame = document.querySelector('.ue-frame'), fit = () => { frame.style.width = innerWidth + 'px' }; fit(); addEventListener('resize', () => setTimeout(fit, 250))`
    expect(await look(page(fits))).toEqual([])
    expect(slow.widths.length).toBeGreaterThanOrEqual(2)
    for (const [game, phone] of slow.widths) expect(game).toBe(phone)
  })
  it('a page that’s too wide, and zoomed out for it, is still looked at', async () => {
    await look(page().replace('position:fixed;top:0;left:0;width:100%', 'width:1200px'))
    // The dot was found: a picture for each text size, and none taken over and over.
    expect(slow.taken).toBeGreaterThanOrEqual(2)
    expect(slow.taken).toBeLessThan(20)
  })
})
