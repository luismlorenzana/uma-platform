// Uma Design's bundle, built on this machine and sent to its one cloud copy, gs://uma-platform-content/design/, which the
// Uma Platform app's /design page reads (docs/platform-app/README.md, "Uma Design").
//   node tools/design/sync.mjs build [--to <folder>]   build the bundle into content/design (or <folder>), where the local API reads it
//   node tools/design/sync.mjs push [--dry-run]        build it, then send it to the bucket and read it back
//   node tools/design/sync.mjs status                  what the bucket holds now
// Options: --milestone "<title>" (default: the current milestone, below), --ref <branch> (the games' docs, default main),
//   --workspace <folder> (where the game repos sit, default the folder beside this repo), --farm|--quest|--cyberpunk <folder>
//   (one game's repo folder), --export (run each game's `pnpm design:export` first), --no-life (leave Life's simulator out),
//   --screens (run each game's own phone playthrough first, recording a picture of every route it reaches).
// The mechanics come from each game's own export and from Life's simulator (packages/life/scripts/design-series.ts), played
// on each game's tuning. The screens come from each game's own playthrough, played as its CI plays it (the Farm with `CI=1`):
// `pnpm --filter web play --record <folder> --fight`, then `--week` into a folder of its own where the game has a week pass,
// whose new pictures join the run's (gameScreens). They show Uma art, so they're staged in this repo's ignored content/design and
// sent to the bucket, never to git. A push sends the pictures first, the bundle last. A picture whose name isn't an atlas route
// is named as it's dropped (bundle.mjs, readScreens).
//
// Both run in a clean worktree of each game at origin/main, `.claude/worktrees/design-main` in its repo folder, made or reset
// and installed by --export or --screens: never in the game's own checkout, which another session has on its own branch.
// Each records the commit it came from, and the page names it beside the game's latest merge.
//
// A refresh never loses what the page has: it reads the bundle already in the bucket first, and keeps any game's export,
// screens or Life's charts that this run has none newer of (bundle.mjs, keeps). It reads each game's docs from GitHub at
// --ref, this repo's docs/ecosystem pages from this checkout, and the milestone's packets and merges with `gh`. The bundle is
// built, never edited: a push sends a whole new copy, and the bucket's versioning keeps every earlier one. Nothing is ever
// deleted. gcloud is scoped with environment variables and never changes the active account or project.
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gcloudCommand, md5 } from '../sync/sync.mjs'
import { buildBundle, exportsToPlay, GAMES, origin, PLATFORM_REPO, tally } from './bundle.mjs'

const EXPORT = join('.cache', 'design', 'design.json')
const SCREENS = join('.cache', 'design', 'screens')
/** The commit each of the worktree's export and screens came from, written when they're made. */
const FROM = join('.cache', 'design', 'from.json')
/** Each game's clean worktree at origin/main, inside its own repo folder (which ignores .claude/worktrees/). */
export const WORKTREE = join('.claude', 'worktrees', 'design-main')

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '..', '..')
export const BUCKET = 'gs://uma-platform-content/design'
export const MILESTONE = 'M5 · The pillars, whole'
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

/** A game's merged pull requests into main, the latest first: its latest merge, and which merge a commit is. */
export function mergedPulls(repo) {
  const r = command('gh', ['pr', 'list', '-R', repo, '--state', 'merged', '--base', 'main', '--limit', '100', '--json', 'number,title,url,mergedAt,mergeCommit'])
  return JSON.parse(r.stdout)
}

function git(cwd, args) {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8' })
  if (r.status !== 0) { console.error(r.stderr); console.error(`git ${args[0]} failed in ${cwd}.`); process.exit(1) }
  return r.stdout.trim()
}

/** What the worktree's export and screens came from (FROM), and a way to record a new one. */
const fromOf = (dir) => (existsSync(join(dir, FROM)) ? JSON.parse(readFileSync(join(dir, FROM), 'utf8')) : {})
function recordFrom(dir, part, commit) {
  mkdirSync(dirname(join(dir, FROM)), { recursive: true })
  writeFileSync(join(dir, FROM), JSON.stringify({ ...fromOf(dir), [part]: commit }) + '\n')
}

/**
 * A clean worktree of a game at origin/main, in its own repo folder, installed: made the first time, then reset to the new
 * origin/main each time. Untracked files go; ignored ones (node_modules, the caches) stay, so the install is quick.
 */
export function mainCheckout(folder, title) {
  const dir = join(folder, WORKTREE)
  git(folder, ['fetch', '--quiet', 'origin', 'main'])
  if (!existsSync(join(dir, '.git'))) {
    rmSync(dir, { recursive: true, force: true })
    git(folder, ['worktree', 'prune'])
    git(folder, ['worktree', 'add', '--quiet', '--detach', dir, 'origin/main'])
  } else {
    git(dir, ['checkout', '--quiet', '--detach', '--force', 'origin/main'])
    git(dir, ['clean', '-fdq'])
  }
  const commit = git(dir, ['rev-parse', 'HEAD'])
  const r = inGame(dir, ['install', '--frozen-lockfile'], { NODE_AUTH_TOKEN: command('gh', ['auth', 'token']).stdout.trim() })
  if (r.status !== 0) { console.error(r.stdout?.slice(-3000), r.stderr?.slice(-2000)); console.error(`${title}'s install failed in ${dir}.`); process.exit(1) }
  console.log(`  ${title}: origin/main at ${commit.slice(0, 12)}, in ${dir}`)
  return { dir, commit }
}

/** Each game's clean worktree: made or reset with `refresh`, otherwise the one already there (or none). */
export function checkoutsOf(folders, { refresh = false } = {}) {
  return Object.fromEntries(GAMES.map((g) => {
    const folder = folders[g.id], dir = folder && join(folder, WORKTREE)
    if (refresh) {
      if (folder && existsSync(join(folder, '.git'))) return [g.id, mainCheckout(folder, g.title)]
      console.log(`  ${g.title}: no repo at ${folder}; the page keeps what it has.`)
      return [g.id, null]
    }
    return [g.id, dir && existsSync(join(dir, 'package.json')) ? { dir, commit: null } : null]
  }))
}

/** Each game's own export, from its clean worktree (made there first with `run`), and the commit it came from. */
export function gameExports(checkouts, merges = {}, { run = false } = {}) {
  const exports = {}, from = {}
  for (const g of GAMES) {
    const c = checkouts[g.id]
    if (!c) { console.log(`  ${g.title}: no clean worktree (--export makes it); the page keeps the export it has.`); exports[g.id] = null; continue }
    const file = join(c.dir, EXPORT)
    if (run) {
      rmSync(file, { force: true })
      const r = inGame(c.dir, ['-s', 'design:export'])
      if (r.status !== 0 || !existsSync(file)) { console.error(r.stdout?.slice(-3000), r.stderr?.slice(-2000)); console.error(`${g.title}'s design:export failed in ${c.dir}.`); process.exit(1) }
      recordFrom(c.dir, 'export', c.commit)
    }
    exports[g.id] = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null
    from[g.id] = origin(fromOf(c.dir).export ?? null, merges[g.id])
    const pr = from[g.id].merge ? ` (#${from[g.id].merge.number})` : ''
    console.log(`  ${g.title}: ${exports[g.id] ? `export of ${exports[g.id].builtAt}, from main at ${from[g.id].commit?.slice(0, 12) ?? 'an unknown commit'}${pr}` : `no export in ${c.dir}`}`)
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
function inGame(folder, args, extra = {}) {
  const env = Object.fromEntries(Object.entries({ NODE_AUTH_TOKEN: 'none', ...process.env, ...extra }).filter(([k]) => !/^(?:npm_|pnpm_|INIT_CWD)/i.test(k)))
  return spawnSync('pnpm', args, { cwd: folder, env, encoding: 'utf8', shell: process.platform === 'win32', maxBuffer: 1 << 27 })
}

/**
 * How each game's playthrough is run for its screens: as its CI plays it. The Farm's CI draws on paper (`CI=1`), and in 3D its
 * streets can't be walked by the run, which stops at "Nobody new came by".
 */
export const PLAY_ENV = { farm: { CI: '1' } }
/** The run itself, with five pictures of the first fight where a game takes them (`--fight`). */
export const PLAY_ARGS = ['--fight']
/** The week's own pass, in a game whose playthrough has one (`--week`): the Farm plays its week inside the run. */
export const WEEK_ARGS = ['--week']
const WEEK = join('.cache', 'design', 'screens-week')
const PICTURE = /^[a-z0-9-]+\.webp$/

/** Whether a game's playthrough script has a week pass of its own: it reads `--week`. */
export const hasWeek = (dir) => { const script = join(dir, 'apps', 'web', 'scripts', 'check-play.mjs'); return existsSync(script) && readFileSync(script, 'utf8').includes(`'${WEEK_ARGS[0]}'`) }

/** The pictures `from` has that `to` hasn't yet, copied over; what's there already stays. Says which names came. */
export function keepPictures(from, to) {
  const have = new Set(readdirSync(to)), added = readdirSync(from).filter((f) => PICTURE.test(f) && !have.has(f)).sort()
  for (const name of added) copyFileSync(join(from, name), join(to, name))
  return added.map((f) => f.slice(0, -5))
}

/** Each game's recorded playthrough in its clean worktree (run there first with `play`), its pictures hash-named into the staging folder. */
export function gameScreens(checkouts, stage, merges = {}, { play = false } = {}) {
  const runs = {}
  for (const g of GAMES) {
    const c = checkouts[g.id], record = c && join(c.dir, SCREENS)
    if (!c) { runs[g.id] = null; console.log(`  ${g.title}: no clean worktree (--screens makes it); the page keeps the screens it has.`); continue }
    if (play) {
      // A fresh folder, so no picture from an earlier run is taken for this one's.
      rmSync(record, { recursive: true, force: true })
      const env = PLAY_ENV[g.id] ?? {}, r = inGame(c.dir, ['--filter', 'web', 'play', '--record', record, ...PLAY_ARGS], env)
      if (!existsSync(join(record, 'run.json'))) { console.error(r.stdout?.slice(-3000), r.stderr?.slice(-2000)); console.error(`${g.title}'s playthrough kept no record in ${record}.`); process.exit(1) }
      if (r.status !== 0) console.log(`  ${g.title}: the playthrough kept its record, then a later check failed (exit ${r.status}); the screens it reached are used.`)
      // The week's pass records into a folder of its own, since a playthrough clears the folder it's given; its pictures join the
      // run's, and the run's own picture of a route stays, as does its run.json.
      if (hasWeek(c.dir)) {
        const week = join(c.dir, WEEK)
        rmSync(week, { recursive: true, force: true })
        mkdirSync(week, { recursive: true })
        const w = inGame(c.dir, ['--filter', 'web', 'play', '--record', week, ...WEEK_ARGS], env), added = keepPictures(week, record)
        console.log(`  ${g.title}: the week's pass${w.status !== 0 ? ` failed (exit ${w.status}), and` : ''} added ${added.length ? added.join(', ') : 'no picture'}`)
      } else console.log(`  ${g.title}: its playthrough has no week pass of its own.`)
      recordFrom(c.dir, 'screens', c.commit)
    }
    const runFile = join(record, 'run.json')
    if (!existsSync(runFile)) { runs[g.id] = null; console.log(`  ${g.title}: no screens in ${record} (--screens records them)`); continue }
    const out = join(stage, g.id, 'screens'), files = {}
    rmSync(out, { recursive: true, force: true })
    mkdirSync(out, { recursive: true })
    for (const name of readdirSync(record).filter((f) => PICTURE.test(f))) {
      const hash = createHash('sha256').update(readFileSync(join(record, name))).digest('hex').slice(0, 16), file = `${name.slice(0, -5)}.${hash}.webp`
      copyFileSync(join(record, name), join(out, file))
      files[name.slice(0, -5)] = file
    }
    runs[g.id] = { run: JSON.parse(readFileSync(runFile, 'utf8')), files, from: origin(fromOf(c.dir).screens ?? null, merges[g.id]) }
    console.log(`  ${g.title}: ${Object.keys(files).length} screens from the run of ${runs[g.id].run.at ?? 'an unknown time'}, main at ${runs[g.id].from.commit?.slice(0, 12) ?? 'an unknown commit'}`)
  }
  return runs
}

/**
 * The page already in the bucket, whose mechanics and screens a refresh keeps where it has none newer. A push must read it
 * (`strict`), or it could drop what the page has; a build can fall back to the folder's own copy.
 */
export function previousBundle(folder, { strict = false } = {}) {
  const r = command('gcloud', ['storage', 'cat', `${BUCKET}/bundle.json`], { allowFail: true })
  if (r.status === 0) { console.log(`Keeping what ${BUCKET}/bundle.json has where this run has nothing newer.`); return JSON.parse(r.stdout) }
  if (/matched no objects|No URLs matched|NotFound|404/i.test(r.stderr)) { console.log(`${BUCKET}/bundle.json isn't there yet: nothing to keep.`); return null }
  if (strict) { console.error(r.stderr); console.error(`Couldn't read ${BUCKET}/bundle.json, so a push can't keep what the page has. Signed in? See ${README}.`); process.exit(1) }
  const local = join(folder, 'bundle.json')
  console.log(`Couldn't read ${BUCKET}/bundle.json; keeping what ${existsSync(local) ? local : 'nothing'} has.`)
  return existsSync(local) ? JSON.parse(readFileSync(local, 'utf8')) : null
}

/** Reads everything the bundle draws on, and builds it, keeping from `previous` what this run has none newer of. */
export function gather({ milestone = MILESTONE, ref = 'main', folders = {}, run = false, life = true, stage, play = false, previous = null } = {}) {
  const reviews = Object.fromEntries(GAMES.map((g) => [g.id, githubFile(g.repo, 'docs/pillars.md', ref)]))
  const read = (path) => readFileSync(join(repoRoot, path), 'utf8')
  const issues = Object.fromEntries([...GAMES.map((g) => g.repo), PLATFORM_REPO].map((repo) => [repo, milestoneIssues(repo, milestone)]))
  const merges = Object.fromEntries(GAMES.map((g) => [g.id, mergedPulls(g.repo)]))
  if (run || play) console.log('Each game at origin/main:')
  const checkouts = checkoutsOf(folders, { refresh: run || play })
  console.log('The mechanics:')
  const { exports, from } = gameExports(checkouts, merges, { run })
  const series = life ? lifeSeries(exportsToPlay(exports, previous?.schema === 1 ? previous : null)) : null
  console.log('The screens:')
  const runs = gameScreens(checkouts, stage, merges, { play })
  return buildBundle({ reviews, roadmap: read('docs/ecosystem/roadmap.md'), place: read('docs/ecosystem/place.md'), issues, milestone, ref, exports, lifeSeries: series, from,
    atlas: JSON.parse(read('docs/atlas/routes.json')), runs, merges, previous })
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
  const at = (from) => (from?.commit ? ` from main at ${from.commit.slice(0, 12)}${from.merge ? ` (#${from.merge.number})` : ''}` : '')
  for (const g of bundle.games) console.log(`  ${g.title}: ${g.review ? g.review.url : 'no review yet'}; ${g.packets.length} packets; latest merge ${g.main ? `#${g.main.number} at ${g.main.mergedAt}` : 'none'}`)
  if (bundle.shelf) console.log(`  The shelf: ${bundle.shelf.patterns.length} patterns, ${bundle.shelf.pitfalls.length} pitfalls, ${bundle.shelf.rules.length} rules`)
  for (const g of bundle.mechanics?.games ?? []) console.log(`  ${g.id}'s mechanics: ${g.export ? `${g.export.charts.length} charts${at(g.export.from)}${g.export.carried ? ', kept from the page' : ''}` : 'not exported'}`)
  for (const g of bundle.screens?.games ?? []) console.log(`  ${g.id}'s screens: ${Object.keys(g.routes).length}${g.at ? `, from the run of ${g.at}` : ''}${at(g.from)}${g.carried ? ', kept from the page' : ''}`)
  if (bundle.mechanics?.life) console.log(`  Life: ${bundle.mechanics.life.charts.length} charts, ${bundle.mechanics.life.runs} players a kind over ${bundle.mechanics.life.days} days${bundle.mechanics.life.carried ? ', kept from the page' : ''}`)
}

/** The folder the game repos sit in: beside this repo's main checkout, even when this is one of its worktrees. */
function defaultWorkspace() {
  const r = spawnSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { cwd: repoRoot, encoding: 'utf8' })
  return r.status === 0 && r.stdout.trim() ? resolve(dirname(r.stdout.trim()), '..') : resolve(repoRoot, '..')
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

  const workspace = resolve(arg('--workspace') ?? defaultWorkspace())
  const folders = Object.fromEntries(GAMES.map((g) => [g.id, resolve(arg(`--${g.id}`) ?? join(workspace, g.repo.split('/')[1]))]))
  const folder = resolve(arg('--to') ?? join(repoRoot, 'content', 'design'))
  const previous = previousBundle(folder, { strict: what === 'push' })
  const bundle = gather({ milestone: arg('--milestone') ?? MILESTONE, ref: arg('--ref') ?? 'main', folders, run: argv.includes('--export'), life: !argv.includes('--no-life'),
    stage: folder, play: argv.includes('--screens'), previous })
  describe(bundle)
  const file = writeBundle(bundle, folder)
  console.log(`Wrote ${file}`)
  if (what === 'build') return
  if (argv.includes('--dry-run')) { console.log('Dry run: nothing sent.'); return }

  // The pictures first, so the bundle never names one that isn't there; kept ones are there already. Nothing is deleted.
  for (const g of bundle.screens?.games ?? []) {
    const screens = join(folder, g.id, 'screens')
    if (!g.carried && Object.keys(g.routes).length && existsSync(screens)) command('gcloud', ['storage', 'rsync', screens, `${BUCKET}/${g.id}/screens`, '--checksums-only'])
  }
  command('gcloud', ['storage', 'cp', file, `${BUCKET}/bundle.json`, '--content-type=application/json', '--cache-control=private, no-store'])
  const live = JSON.parse(command('gcloud', ['storage', 'objects', 'describe', `${BUCKET}/bundle.json`, '--format=json(md5_hash)']).stdout)
  if (live.md5_hash !== md5(file)) { console.error(`The bucket's copy differs from ${file}. Run push again.`); process.exit(1) }
  console.log(`Pushed ${BUCKET}/bundle.json. https://uma-platform.web.app/design reads it now.`)
}

if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) main(process.argv.slice(2))
