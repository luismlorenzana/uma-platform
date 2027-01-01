/// <reference types="node" />
// The sample place in a real Chrome, at a phone's size: three doors and five people, held to PLACE_BUDGET while you walk in it.
// What it draws and keeps is the same on any machine. How fast isn't, and this one has no graphics card in CI, so the frame rate is
// left out: a real phone's is seen when the live games are played.
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { findChrome, openGame, type OpenGame } from '@luismlorenzana/uma-kit/checks'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { build } from 'vite'
import { overBudget } from '../../src/place/budget.js'

const here = fileURLToPath(new URL('.', import.meta.url))
describe.skipIf(!findChrome() && !process.env.CI)('the sample place, at a phone’s size', { timeout: 300_000 }, () => {
  let dist: string, game: OpenGame
  beforeAll(async () => {
    dist = mkdtempSync(join(tmpdir(), 'uma-place-'))
    await build({ configFile: join(here, 'vite.config.mjs'), logLevel: 'error', build: { outDir: dist, emptyOutDir: true, chunkSizeWarningLimit: 5000 } })
    game = await openGame({ dist, threeD: true })
  }, 120_000)
  afterAll(async () => { await game?.close(); rmSync(dist, { recursive: true, force: true }) })

  // Each look, and one walked with a party behind you, a stick, a pin and a map.
  it.each([['city', ''], ['kingdom', ''], ['ship', ''], ['city', '&followers=2&stick=1&pin=park&map=1']])('holds the budget in the %s kit%s, with everybody in it and the lamps lit', async (kit, more) => {
    const { page } = game
    await page.go(`/?kit=${kit}&part=dusk${more}`)
    // Drawn in software it takes its time. A machine that can't draw at all shows the list, and there's nothing to measure.
    expect(await page.eval(`(async () => { for (let i = 0; i < 900 && !document.querySelector('[data-ready]'); i++) await new Promise((r) => setTimeout(r, 100)); return !!window.stage?.current })()`), 'this Chrome can’t draw the place').toBe(true)
    const seen = await page.eval<{ doors: number; people: number; left: string[]; at: { x: number; z: number }; most: { calls: number; triangles: number; gpuMB: number }; followed: boolean; line: string }>(`(async () => {
      const stage = window.stage.current, most = { calls: 0, triangles: 0, gpuMB: 0 }, behind = () => stage.line[1]?.at
      const before = behind()
      let going = true
      const look = () => { const c = stage.cost(); for (const k in most) most[k] = Math.max(most[k], c[k]); if (going) requestAnimationFrame(look) }
      look()
      // A few steps, so the shadows are drawn again too: that's as dear as it gets, and drawn in software each step is slow.
      await Promise.race([stage.walkTo({ x: 11, z: 13 }), new Promise((r) => setTimeout(r, 40_000))])
      going = false
      const after = behind()
      return { doors: document.querySelectorAll('[aria-label^="Go to"]').length, people: document.querySelectorAll('[aria-label^="Talk to"]').length, left: stage.left, at: stage.where, most, followed: !!before && !!after && Math.hypot(after.x - before.x, after.z - before.z) > 1 && Math.hypot(after.x - stage.where.x, after.z - stage.where.z) < 2.6, line: JSON.stringify({ before, after, line: stage.line, where: stage.where }) }
    })()`)
    // Those behind you came along.
    expect(seen.followed, seen.line).toBe(!!more)
    expect({ doors: seen.doors, people: seen.people, left: seen.left }).toEqual({ doors: 3, people: 5, left: [] })
    expect(seen.at.x).toBeLessThan(13)
    // It was drawn, and all of it.
    expect(seen.most.calls).toBeGreaterThan(40); expect(seen.most.triangles).toBeGreaterThan(10_000)
    expect(overBudget(seen.most), JSON.stringify(seen.most)).toEqual([])
    expect(game.trouble).toEqual([])
  })
})
