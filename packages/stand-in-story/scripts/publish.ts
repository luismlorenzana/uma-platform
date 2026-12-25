// node scripts/publish.ts [farm|quest|cyberpunk ...] [--dry-run]
// Builds the golden packs (the anonymous build: no Heroine by name) and publishes each to the folder its game's /next reads,
// in that game's private bucket. The pack's files go first and the layer pointer, stand-in.json, last, so a game never
// points at a file that isn't there yet. A game plays the new pack on its next load.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { GAMES, type Game } from '../src/contracts.ts'
import { ROOT } from '../src/load.ts'

/** Where each game's /next reads its packs (its NextModule settings, in that game's repo). */
export const DESTINATIONS: Record<Game, string> = {
  farm: 'gs://uma-farm-content/next/',
  quest: 'gs://uma-quest-content/next/',
  cyberpunk: 'gs://uma-platform-content/campaign/cyberpunk/next/',
}

const args = process.argv.slice(2)
const dryRun = args.includes('--dry-run')
const asked = args.filter((arg) => !arg.startsWith('--'))
const unknown = asked.filter((arg) => !(GAMES as readonly string[]).includes(arg))
if (unknown.length) { console.error(`Not a game: ${unknown.join(', ')}. Use ${GAMES.join(', ')}.`); process.exit(1) }
const games = (asked.length ? asked : GAMES) as Game[]

// Scoped to the owner's own configuration and the games' project, never the machine's active one.
const env = { ...process.env, CLOUDSDK_ACTIVE_CONFIG_NAME: 'default', CLOUDSDK_CORE_PROJECT: 'uma-rpg', PYTHONWARNINGS: 'ignore' }
const gcloud = (...rest: string[]) => {
  if (dryRun) { console.log(`  would run: gcloud ${rest.join(' ')}`); return }
  execFileSync('gcloud', rest, { env, stdio: ['ignore', 'ignore', 'inherit'], shell: process.platform === 'win32' })
}

const out = mkdtempSync(join(tmpdir(), 'golden-packs-'))
try {
  execFileSync(process.execPath, ['--experimental-strip-types', '--no-warnings', join(ROOT, 'scripts/build.ts'), '--out', out], { stdio: 'inherit' })
  for (const game of games) {
    const from = join(out, game), to = DESTINATIONS[game]
    if (!existsSync(join(from, 'stand-in.json'))) throw new Error(`The build made no pack for ${game}.`)
    console.log(`${game} → ${to}`)
    for (const part of ['packs', 'files']) gcloud('storage', 'cp', '--recursive', '--no-clobber', join(from, part), to)
    gcloud('storage', 'cp', '--cache-control=no-store', join(from, 'stand-in.json'), `${to}stand-in.json`)
  }
  console.log(dryRun ? 'Dry run: nothing published.' : `Published. ${games.join(', ')} play${games.length === 1 ? 's' : ''} the new golden pack on the next load of /next.`)
} finally {
  rmSync(out, { recursive: true, force: true })
}
