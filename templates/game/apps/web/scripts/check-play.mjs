// Plays the game in a real Chrome the way a person does, from the title with a new save: her first scene, the first fight, her page, a
// day on the calendar, then the app closed and opened. It fails when one of the first ten minutes' promises comes too late, and when
// anything is gone afterwards. It runs with `build`, on a build of its own with nobody signed in.
//   pnpm --filter web play [--tell] [--minutes] [--packs <folder>] [--record <folder>]
// `--tell` says every press and its minute. `--minutes` stops once the first ten are kept or missed. `--packs` plays real packs in
// place of the invented scene. `--record` keeps a picture of every screen, for the atlas. What it all means: uma-platform's docs/ux.md, "The playthrough".
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { checkPlaythrough, findChrome, sayPlayed } from '@luismlorenzana/uma-kit/checks'
import { build } from 'vite'

/** What this game can't do yet, and the packet that brings it. The day it can, the check says to take it out of here. */
const NOT_YET = { fight: '__FIGHT__' }
/**
 * This game's own steps, as its systems land:
 * - `fight(page, how)` plays the fight that's open, `'well'` or `'badly'`, and says `'won'` or `'lost'`.
 * - `toFight(page)` goes to the first fight from the day, when no scene opens it.
 * - `more(page)` goes to its own screens, for the atlas: `await page.touch('.map-button'); await page.at('hub', '/rpg/map')`, then
 *   `page.did('hub')` once it did what it's for.
 */
const STEPS = {}

const option = (name) => { const at = process.argv.indexOf(name); return at < 0 ? undefined : resolve(process.env.INIT_CWD ?? '.', process.argv[at + 1]) }
const web = resolve(dirname(fileURLToPath(import.meta.url)), '..'), dist = resolve(web, 'node_modules/.cache/play'), record = option('--record') ?? process.env.PLAY_RECORD, packs = option('--packs')
const tell = process.argv.includes('--tell') ? console.log : undefined, only = process.argv.includes('--minutes') ? 'minutes' : undefined
if (!findChrome() && !process.env.CI) console.log('Play: skipped, there’s no Chrome on this machine. CI has one.')
else {
  // Nobody's settings: a real build won't start without some, and this one never signs anybody in.
  Object.assign(process.env, { VITE_FIREBASE_API_KEY: 'check', VITE_FIREBASE_AUTH_DOMAIN: 'check.invalid', VITE_FIREBASE_PROJECT_ID: 'check', VITE_FIREBASE_APP_ID: 'check' })
  await build({ root: web, logLevel: 'warn', build: { outDir: dist, emptyOutDir: true } })
  const played = await checkPlaythrough({ dist, record, packs, tell, only, startsAt: 'opening-1', notYet: NOT_YET, ...STEPS })
  console.log(sayPlayed(played).join('\n'))
  if (played.faults.length) process.exitCode = 1
}
