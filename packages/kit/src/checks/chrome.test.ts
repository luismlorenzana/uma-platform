/// <reference types="node" />
// What a game can draw with in the checks' Chrome: 3D on your own machine, none in CI, and either one when it's asked for.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { findChrome, openGame } from './chrome.js'

describe.skipIf(!findChrome() && !process.env.CI)('a game in the checks’ Chrome', { timeout: 60_000 }, () => {
  let dist: string
  beforeAll(() => { dist = mkdtempSync(join(tmpdir(), 'uma-chrome-test-')); writeFileSync(join(dist, 'index.html'), '<!doctype html><meta charset="utf-8"><div class="ue-root">Here</div>') })
  afterAll(() => { rmSync(dist, { recursive: true, force: true }) })
  afterEach(() => { vi.unstubAllEnvs() })
  const draws = async (threeD?: boolean, chrome?: string) => {
    const game = await openGame({ dist, threeD, chrome })
    try { await game.page.go('/'); return await game.page.eval<boolean>(`!!document.createElement('canvas').getContext('webgl2')`) } finally { await game.close() }
  }
  it('has no 3D in CI, unless a check asks for it', async () => {
    vi.stubEnv('CI', 'true')
    expect(await draws()).toBe(false)
    expect(await draws(true)).toBe(true)
    // A game that starts a Chrome of its own has set it up to draw.
    expect(await draws(undefined, findChrome())).toBe(true)
  })
  it('has it on your own machine, unless a check does without', async () => {
    // Drawn in software where there's no graphics card, so this is the same on every machine.
    vi.stubEnv('CI', '')
    vi.stubEnv('CHROME_FLAGS', '--no-sandbox')
    expect(await draws()).toBe(true)
    expect(await draws(false)).toBe(false)
  })
})
