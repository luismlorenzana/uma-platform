// Uma Design's bundle, built on this machine and sent to its one cloud copy, gs://uma-platform-content/design/, which the
// Uma Platform app's /design page reads (docs/platform-app/README.md, "Uma Design").
//   node tools/design/sync.mjs build [--to <folder>]   build the bundle into content/design (or <folder>), where the local API reads it
//   node tools/design/sync.mjs push [--dry-run]        build it, then send it to the bucket and read it back
//   node tools/design/sync.mjs status                  what the bucket holds now
// Options: --milestone "<title>" (default: the current milestone, below), --ref <branch> (the games' docs, default main),
//   --workspace <folder> (where the game repos sit, default the folder beside this repo), --farm|--quest|--cyberpunk <folder>
//   (one game's repo folder), --export (run each game's `pnpm design:export` first), --no-life (leave Life's simulator out),
//   --screens (run each game's own phone playthrough first, recording a picture of every route it reaches).
// The mechanics come from each game's own export, `.cache/design/design.json` in its repo folder, and from Life's simulator
// (packages/life/scripts/design-series.ts), played on each game's tuning. The screens come from each game's own playthrough
// (`pnpm --filter web play --record`), kept in `.cache/design/screens` in its folder; they show Uma art, so they're staged in
// this repo's ignored content/design and sent to the bucket, never to git. A push sends the pictures first, the bundle last.
//
// It reads each game's docs from GitHub at --ref (never the checkouts beside this repo, which other sessions have on their
// own branches), this repo's docs/ecosystem pages from this checkout, and the milestone's packets with `gh`. The bundle is
// built, never edited: a push sends a whole new copy, and the bucket's versioning keeps every earlier one. Nothing is
// ever deleted. gcloud is scoped with environment variables and never changes the active account or project.
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gcloudCommand, md5 } from '../sync/sync.mjs'
import { buildBundle, GAMES, PLATFORM_REPO, tally } from './bundle.mjs'

const EXPORT = join('.cache', 'design', 'design.json')
const SCREENS = join('.cache', 'design', 'screens')

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '..', '..')
export const BUCKET = 'gs://uma-platform-content/design'
export const MILESTONE = 'M4 · The pillars'
const PROJECT = 'uma-rpg'
const README = 'docs/platform-app/README.md#uma-design'

function command(file, args, { allowFail = false } = {}) {
  const env = file === 'gcloud' ? { ...process.env, CLOUDSDK_ACTIVE_CONFIG_NAME: 'default', CLOUDSDK_CORE_PROJECT: PROJECT, PYTHONWARNINGS: 'ignore' } : process.env
  const c = file === 'gcloud' ? gcloudCommand(args) : { file, args, shell: false }
  const r = spawnSync(c.file, c.args, { env, encoding: 'utf8', shell: c.shell, maxBuffer: 256 * 1024 * 1024 })
  if (r.status !== 0 && !allowFail) {
    console.error(r.stderr)
    console.error(`${file} ${args.slice(0, 2).join(' ')} failed. Signed in? See ${README}.`)
    process.exit(1)
  }
  return r
}

/** A file of a repo at a branch, from GitHub; null when it isn't there. */
export function githubFile(repo, path, ref) {
  const r = command('gh', ['api', `repos/${repo}/contents/${path}?ref=${encodeURIComponent(ref)}`, '-H', 'Accept: application/vnd.github.raw'], { allowFail: true })
  if (r.status === 0) return r.stdout
  if (/HTTP 404|Not Found/i.test(r.stderr)) return null
  console.error(r.stderr)
  console.error(`Couldn't read ${repo}/${path} from GitHub. Signed in to gh? See ${README}.`)
  process.exit(1)
}

/** A milestone's issues in one repo, open and closed. */
export function milestoneIssues(repo, milestone) {
  const r = command('gh', ['issue', 'list', '-R', repo, '--milestone', milestone, '--state', 'all', '--limit', '500', '--json', 'number,title,state,body,closedAt,url'])
  return JSON.parse(r.stdout)
}

/** Each game's own export, from its repo folder (run there first with `run`), and the branch that folder is on. */
export function gameExports(folders, { run = false } = {}) {
  const exports = {}, from = {}
  for (const g of GAMES) {
    const folder = folders[g.id]
    if (!folder || !existsSync(join(folder, 'package.json'))) { console.log(`  ${g.title}: no repo folder at ${folder}; its mechanics wait.`); exports[g.id] = null; continue }
    if (run) {
      const r = spawnSync('pnpm', ['-s', 'design:export'], { cwd: folder, encoding: 'utf8', shell: process.platform === 'win32', maxBuffer: 64 * 1024 * 1024 })
      if (r.status !== 0) { console.error(r.stdout, r.stderr); console.error(`${g.title}'s design:export failed in ${folder}.`); process.exit(1) }
    }
    const file = join(folder, EXPORT)
    const git = (...args) => spawnSync('git', args, { cwd: folder, encoding: 'utf8' }).stdout.trim()
    // A checkout sitting exactly on origin/main reads as main; any other detached one as unnamed.
    const branch = git('branch', '--show-current') || (git('rev-parse', 'HEAD') === git('rev-parse', 'origin/main') ? 'main' : null)
    exports[g.id] = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null
    from[g.id] = { branch }
    console.log(`  ${g.title}: ${exports[g.id] ? `export of ${exports[g.id].builtAt}, from ${branch ?? 'a detached checkout'}` : `no export at ${file} (pnpm design:export there)`}`)
  }
  return { exports, from }
}

/** Life's simulator, each game on the tuning its export says it plays (null: the shared table). */
export function lifeSeries(exports, { days = 120, runs = 8 } = {}) {
  const work = join(repoRoot, 'content', 'design-work')
  mkdirSync(work, { recursive: true })
  const tunings = join(work, 'tunings.json'), out = join(work, 'series.json')
  writeFileSync(tunings, JSON.stringify(Object.fromEntries(GAMES.map((g) => [g.id, exports[g.id]?.life?.tuning ?? null]))))
  const r = spawnSync('pnpm', ['--filter', '@luismlorenzana/uma-life', 'exec', 'tsx', 'scripts/design-series.ts', tunings, out, String(days), String(runs)],
    { cwd: repoRoot, encoding: 'utf8', shell: process.platform === 'win32', maxBuffer: 64 * 1024 * 1024 })
  if (r.status !== 0) { console.error(r.stdout, r.stderr); console.error("Life's simulator failed. Is this repo installed (pnpm install)?"); process.exit(1) }
  return JSON.parse(readFileSync(out, 'utf8'))
}

/** A game's own commands in its own folder, with nothing of this repo's run left in the way (as tools/atlas/run.mjs does). */
function inGame(folder, args) {
  const env = Object.fromEntries(Object.entries({ NODE_AUTH_TOKEN: 'none', ...process.env }).filter(([k]) => !/^(?:npm_|pnpm_|INIT_CWD)/i.test(k)))
  return spawnSync('pnpm', args, { cwd: folder, env, encoding: 'utf8', shell: process.platform === 'win32', maxBuffer: 1 << 27 })
}

/** Each game's recorded playthrough: run there first with `play`, then its pictures hash-named into the staging folder. */
export function gameScreens(folders, stage, { play = false } = {}) {
  const runs = {}
  for (const g of GAMES) {
    const folder = folders[g.id], record = folder && join(folder, SCREENS)
    if (!folder || !existsSync(join(folder, 'package.json'))) { runs[g.id] = null; continue }
    if (play) {
      const r = inGame(folder, ['--filter', 'web', 'play', '--record', record])
      if (!existsSync(join(record, 'run.json'))) { console.error(r.stdout?.slice(-3000), r.stderr?.slice(-2000)); console.error(`${g.title}'s playthrough kept no record in ${record}.`); process.exit(1) }
    }
    const runFile = join(record, 'run.json')
    if (!existsSync(runFile)) { runs[g.id] = null; console.log(`  ${g.title}: no screens at ${record} (--screens records them)`); continue }
    const out = join(stage, g.id, 'screens'), files = {}
    rmSync(out, { recursive: true, force: true })
    mkdirSync(out, { recursive: true })
    for (const name of readdirSync(record).filter((f) => /^[a-z0-9-]+\.webp$/.test(f))) {
      const hash = createHash('sha256').update(readFileSync(join(record, name))).digest('hex').slice(0, 16), file = `${name.slice(0, -5)}.${hash}.webp`
      copyFileSync(join(record, name), join(out, file))
      files[name.slice(0, -5)] = file
    }
    runs[g.id] = { run: JSON.parse(readFileSync(runFile, 'utf8')), files }
    console.log(`  ${g.title}: ${Object.keys(files).length} screens from the run of ${runs[g.id].run.at ?? 'an unknown time'}`)
  }
  return runs
}

/** Reads everything the bundle draws on, and builds it. */
export function gather({ milestone = MILESTONE, ref = 'main', folders = {}, run = false, life = true, stage, play = false } = {}) {
  const reviews = Object.fromEntries(GAMES.map((g) => [g.id, githubFile(g.repo, 'docs/pillars.md', ref)]))
  const read = (path) => readFileSync(join(repoRoot, path), 'utf8')
  const issues = Object.fromEntries([...GAMES.map((g) => g.repo), PLATFORM_REPO].map((repo) => [repo, milestoneIssues(repo, milestone)]))
  console.log('The mechanics:')
  const { exports, from } = gameExports(folders, { run })
  const series = life ? lifeSeries(exports) : null
  console.log('The screens:')
  const runs = gameScreens(folders, stage, { play })
  return buildBundle({ reviews, roadmap: read('docs/ecosystem/roadmap.md'), place: read('docs/ecosystem/place.md'), issues, milestone, ref, exports, lifeSeries: series, from,
    atlas: JSON.parse(read('docs/atlas/routes.json')), runs })
}

/** Writes the bundle into a folder as the bucket keeps it. */
export function writeBundle(bundle, folder) {
  mkdirSync(folder, { recursive: true })
  const file = join(folder, 'bundle.json')
  writeFileSync(file, JSON.stringify(bundle) + '\n')
  return file
}

function describe(bundle) {
  const { done, total } = tally(bundle)
  console.log(`${bundle.milestone}: ${done} of ${total} packets done.`)
  for (const g of bundle.games) console.log(`  ${g.title}: ${g.review ? g.review.url : 'no review yet'}; ${g.packets.length} packets`)
  if (bundle.shelf) console.log(`  The shelf: ${bundle.shelf.patterns.length} patterns, ${bundle.shelf.pitfalls.length} pitfalls, ${bundle.shelf.rules.length} rules`)
  for (const g of bundle.mechanics?.games ?? []) console.log(`  ${g.id}'s mechanics: ${g.export ? `${g.export.charts.length} charts` : 'not exported'}`)
  for (const g of bundle.screens?.games ?? []) console.log(`  ${g.id}'s screens: ${Object.keys(g.routes).length}${g.at ? `, from the run of ${g.at}` : ''}`)
  if (bundle.mechanics?.life) console.log(`  Life: ${bundle.mechanics.life.charts.length} charts, ${bundle.mechanics.life.runs} players a kind over ${bundle.mechanics.life.days} days`)
}

function main(argv) {
  const arg = (key) => { const i = argv.indexOf(key); return i >= 0 ? argv[i + 1] : undefined }
  const what = argv[0]
  const usage = 'Usage: node tools/design/sync.mjs <build|push|status> [--to <folder>] [--dry-run] [--milestone "<title>"] [--ref <branch>] [--workspace <folder>] [--farm|--quest|--cyberpunk <folder>] [--export] [--no-life] [--screens]'
  if (!['build', 'push', 'status'].includes(what)) { console.error(usage); process.exit(2) }

  if (what === 'status') {
    const r = command('gcloud', ['storage', 'objects', 'list', `${BUCKET}/**`, '--format=json(name,size,update_time)'], { allowFail: true })
    if (r.status !== 0) { console.error(r.stderr); console.error(`Couldn't list ${BUCKET}. Signed in? See ${README}.`); process.exit(1) }
    const rows = JSON.parse(r.stdout || '[]')
    if (!rows.length) { console.log(`${BUCKET}/ is empty: push builds and sends the first bundle.`); return }
    for (const row of rows) console.log(`  ${row.name}  ${row.size} bytes  ${row.update_time}`)
    return
  }

  const workspace = resolve(arg('--workspace') ?? join(repoRoot, '..'))
  const folders = Object.fromEntries(GAMES.map((g) => [g.id, resolve(arg(`--${g.id}`) ?? join(workspace, g.repo.split('/')[1]))]))
  const folder = resolve(arg('--to') ?? join(repoRoot, 'content', 'design'))
  const bundle = gather({ milestone: arg('--milestone') ?? MILESTONE, ref: arg('--ref') ?? 'main', folders, run: argv.includes('--export'), life: !argv.includes('--no-life'),
    stage: folder, play: argv.includes('--screens') })
  describe(bundle)
  const file = writeBundle(bundle, folder)
  console.log(`Wrote ${file}`)
  if (what === 'build') return
  if (argv.includes('--dry-run')) { console.log('Dry run: nothing sent.'); return }

  // The pictures first, so the bundle never names one that isn't there; nothing in the bucket is deleted.
  for (const g of bundle.screens?.games ?? []) {
    const screens = join(folder, g.id, 'screens')
    if (Object.keys(g.routes).length && existsSync(screens)) command('gcloud', ['storage', 'rsync', screens, `${BUCKET}/${g.id}/screens`, '--checksums-only'])
  }
  command('gcloud', ['storage', 'cp', file, `${BUCKET}/bundle.json`, '--content-type=application/json', '--cache-control=private, no-store'])
  const live = JSON.parse(command('gcloud', ['storage', 'objects', 'describe', `${BUCKET}/bundle.json`, '--format=json(md5_hash)']).stdout)
  if (live.md5_hash !== md5(file)) { console.error(`The bucket's copy differs from ${file}. Run push again.`); process.exit(1) }
  console.log(`Pushed ${BUCKET}/bundle.json. https://uma-platform.web.app/design reads it now.`)
}

if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) main(process.argv.slice(2))
