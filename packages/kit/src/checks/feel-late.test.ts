/// <reference types="node" />
// The page check on a machine that draws late: the first pictures it's given after a change of size are of the page as it was.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it, vi } from 'vitest'
import { findChrome, type OpenGame } from './chrome.js'
import { checkFeel } from './feel.js'

/** How many pictures come late after each change of size, and how many were taken in all. */
const late = vi.hoisted(() => ({ by: 0, taken: 0 }))
vi.mock('./chrome.js', async (real) => {
  const chrome = await real<typeof import('./chrome.js')>()
  return {
    ...chrome,
    openGame: async (options: Parameters<typeof chrome.openGame>[0]): Promise<OpenGame> => {
      const game = await chrome.openGame(options)
      let old = '', left = 0
      return {
        ...game,
        size: async (at) => { old = await game.shot(); left = late.by; return game.size(at) },
        shot: async (format) => { late.taken++; return left-- > 0 ? old : game.shot(format) },
      }
    },
  }
})

const made: string[] = []
afterAll(() => { for (const folder of made) rmSync(folder, { recursive: true, force: true }) })
/** White words on a dark board that's on the left of a small phone and on the right of a bigger one, on a white page. */
const PAGE = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0;background:#fff;font:16px/1.4 sans-serif}.ue-root,.ue-frame{height:100vh}
  p{position:absolute;top:120px;left:0;margin:0;padding:20px;background:#101020;color:#fff} @media (min-width:800px){p{left:560px}}</style><div class="ue-root"><div class="ue-frame"><p>Read me</p></div></div>`
const look = async () => {
  const dist = mkdtempSync(join(tmpdir(), 'uma-late-test-'))
  made.push(dist)
  writeFileSync(join(dist, 'index.html'), PAGE)
  const { faults } = await checkFeel({ dist, walk: async (page) => { await page.until('.ue-root'); await page.look('it') } })
  return faults.map((f) => f.says)
}

describe.skipIf(!findChrome() && !process.env.CI)('a page that’s drawn late', { timeout: 60_000 }, () => {
  it('isn’t judged on a picture from before', async () => {
    late.by = 3
    expect(await look()).toEqual([])
    // Three late ones and a good one, at each of the two text sizes. A slow machine may have a late one of its own.
    expect(late.taken).toBeGreaterThanOrEqual(8)
  })
})
