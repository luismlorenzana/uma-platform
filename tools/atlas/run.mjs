// Plays a game from its title and grades what it found.
//   node tools/atlas/run.mjs <farm|quest|cyberpunk> [--packs <folder>] [--in <folder>]
//   node tools/atlas/run.mjs skeleton --in <a repo made from templates/game>
// The playing is the game's own: `apps/web/scripts/check-play.mjs`, the one its CI runs. This only asks it to keep a record, runs the
// tests the game's file names, counts what its packs cover, and writes docs/atlas/runs/<game>.json.
// Pictures show private art, so they stay in this repo's git-ignored .cache/atlas. The record that's kept in git has ids and numbers.
import { execFile } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { dir, load, problems, root, TITLES, write } from './build.mjs'
import { counts } from './counts.mjs'

export const PICTURES = join(root, '.cache/atlas')
const exec = promisify(execFile), windows = process.platform === 'win32'
/** A game's own commands, in its own folder, with nothing of this repo's run left in the way. */
const pnpm = async (cwd, args) => {
  const env = Object.fromEntries(Object.entries({ NODE_AUTH_TOKEN: 'none', ...process.env }).filter(([k]) => !/^(?:npm_|pnpm_|INIT_CWD)/i.test(k)))
  try { return { ok: true, said: (await exec('pnpm', args, { cwd, env, shell: windows, maxBuffer: 1 << 26 })).stdout } } catch (error) { return { ok: false, said: `${error.stdout ?? ''}${error.stderr ?? ''}` } }
}

/** What a run may say in public. A fault keeps what went wrong and loses what was on the screen. */
export function publicRun({ at, minutes, words, bars, routes, faults }, more) {
  const plain = (fault) => (fault.startsWith('broke: ') ? 'Something broke in the page' : fault.replace(/\.? (?:On the screen|It broke): [\s\S]*$/, '').replace(/[“”"·`]/g, '')).slice(0, 160)
  return { schema: 1, at, ...more, minutes, words, bars, routes: routes.map(({ path: _, ...route }) => route), faults: [...new Set(faults.map(plain))] }
}

async function main([game, ...flags]) {
  const option = (name) => { const i = flags.indexOf(name); return i < 0 ? undefined : resolve(flags[i + 1]) }
  if (!Object.hasOwn(TITLES, game ?? '') || (game === 'skeleton' && !option('--in'))) throw new Error('node tools/atlas/run.mjs <farm|quest|cyberpunk> [--packs <folder>] [--in <folder>], or skeleton --in <folder>')
  const repo = option('--in') ?? resolve(root, '..', `uma-${game}`), packs = option('--packs'), record = join(PICTURES, game)
  if (!existsSync(join(repo, 'apps/web/scripts/check-play.mjs'))) throw new Error(`${TITLES[game]} has no apps/web/scripts/check-play.mjs yet. It comes with the skeleton: templates/game/README.md`)
  const played = await pnpm(repo, ['--filter', 'web', 'play', '--record', record, ...(packs ? ['--packs', packs] : [])])
  console.log(played.said.split('\n').filter((line) => /^ {2}(?:by minute|✗)|^Play:/.test(line)).join('\n'))
  if (!existsSync(join(record, 'run.json'))) throw new Error(`The game was never played:\n${played.said.slice(-3000)}`)
  const { tests = {} } = load().games[game], found = {}
  for (const [route, { in: folder, file }] of Object.entries(tests)) { const { ok } = await pnpm(join(repo, folder), ['exec', 'vitest', 'run', file]); found[route] = { file: `${folder}/${file}`, passed: ok }; console.log(`  ${ok ? 'passes' : 'FAILS'}: ${folder}/${file}`) }
  const run = publicRun(JSON.parse(readFileSync(join(record, 'run.json'), 'utf8')), { packs: packs ? 'real' : 'invented', tests: found, counts: packs ? counts(packs) : {} })
  mkdirSync(join(dir, 'runs'), { recursive: true })
  writeFileSync(join(dir, 'runs', `${game}.json`), `${JSON.stringify(run, null, 1)}\n`)
  const data = load(), bad = problems(data)
  if (bad.length) throw new Error(`The atlas doesn't add up:\n${bad.join('\n')}`)
  console.log(`${TITLES[game]} is graded: ${write(data)} pages in docs/atlas`)
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) await main(process.argv.slice(2)).catch((error) => { console.error(error.message); process.exitCode = 1 })
