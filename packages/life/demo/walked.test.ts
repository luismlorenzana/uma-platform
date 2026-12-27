/// <reference types="node" />
// The phone playthrough on a day you walk: Life's demo with uma-stage's sample place in it, from the title to the morning after a promised
// evening. It walks up to her with real presses, in a real Chrome at a phone's size.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkPlaythrough, findChrome, sayPlayed } from '@luismlorenzana/uma-kit/checks'
import { expect, it } from 'vitest'
import { build } from 'vite'

it.skipIf(!findChrome() && !process.env.CI)('is walked by the phone playthrough, and nothing’s lost when the app is closed', { timeout: 240_000 }, async () => {
  const dist = mkdtempSync(join(tmpdir(), 'uma-walked-')), page = join(dist, 'index.html'), pressed: string[] = []
  try {
    await build({ configFile: fileURLToPath(new URL('vite.config.mjs', import.meta.url)), logLevel: 'error', build: { outDir: dist, emptyOutDir: true, chunkSizeWarningLimit: 5000 } })
    // The demo's own switches, as its address would set them.
    writeFileSync(page, readFileSync(page, 'utf8').replace('<script', '<script>for (const [k, v] of Object.entries({ game: \'farm\', place: \'1\', road: \'own\' })) sessionStorage.setItem(k, v)</script><script'))
    const played = await checkPlaythrough({ dist, threeD: true, notYet: { fight: 'the demo has none' }, tell: (line) => pressed.push(line) })
    expect(played.faults, sayPlayed(played).join('\n')).toEqual([])
    expect(played.routes.filter(({ did, kept }) => did && kept).map(({ id }) => id)).toEqual(expect.arrayContaining(['scene', 'her', 'day', 'calendar', 'evening']))
    // It was a place: somebody in it was walked up to.
    expect(pressed.filter((line) => /Talk to|Something to do with her/.test(line)).length, pressed.join('\n')).toBeGreaterThan(0)
  } finally { rmSync(dist, { recursive: true, force: true }) }
})
