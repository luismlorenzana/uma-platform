// Uma Design's bundle, built on this machine and sent to its one cloud copy, gs://uma-platform-content/design/, which the
// Uma Platform app's /design page reads (docs/platform-app/README.md, "Uma Design").
//   node tools/design/sync.mjs build [--to <folder>]   build the bundle into content/design (or <folder>), where the local API reads it
//   node tools/design/sync.mjs push [--dry-run]        build it, then send it to the bucket and read it back
//   node tools/design/sync.mjs status                  what the bucket holds now
// Options: --milestone "<title>" (default: the current milestone, below), --ref <branch> (the games' docs, default main).
//
// It reads each game's docs from GitHub at --ref (never the checkouts beside this repo, which other sessions have on their
// own branches), this repo's docs/ecosystem pages from this checkout, and the milestone's packets with `gh`. The bundle is
// built, never edited: a push sends a whole new copy, and the bucket's versioning keeps every earlier one. Nothing is
// ever deleted. gcloud is scoped with environment variables and never changes the active account or project.
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gcloudCommand, md5 } from '../sync/sync.mjs'
import { buildBundle, GAMES, PLATFORM_REPO, tally } from './bundle.mjs'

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

/** Reads everything the bundle draws on, and builds it. */
export function gather({ milestone = MILESTONE, ref = 'main' } = {}) {
  const reviews = Object.fromEntries(GAMES.map((g) => [g.id, githubFile(g.repo, 'docs/pillars.md', ref)]))
  const read = (path) => readFileSync(join(repoRoot, path), 'utf8')
  const issues = Object.fromEntries([...GAMES.map((g) => g.repo), PLATFORM_REPO].map((repo) => [repo, milestoneIssues(repo, milestone)]))
  return buildBundle({ reviews, roadmap: read('docs/ecosystem/roadmap.md'), place: read('docs/ecosystem/place.md'), issues, milestone, ref })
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
}

function main(argv) {
  const arg = (key) => { const i = argv.indexOf(key); return i >= 0 ? argv[i + 1] : undefined }
  const what = argv[0]
  const usage = 'Usage: node tools/design/sync.mjs <build|push|status> [--to <folder>] [--dry-run] [--milestone "<title>"] [--ref <branch>]'
  if (!['build', 'push', 'status'].includes(what)) { console.error(usage); process.exit(2) }

  if (what === 'status') {
    const r = command('gcloud', ['storage', 'objects', 'list', `${BUCKET}/**`, '--format=json(name,size,update_time)'], { allowFail: true })
    if (r.status !== 0) { console.error(r.stderr); console.error(`Couldn't list ${BUCKET}. Signed in? See ${README}.`); process.exit(1) }
    const rows = JSON.parse(r.stdout || '[]')
    if (!rows.length) { console.log(`${BUCKET}/ is empty: push builds and sends the first bundle.`); return }
    for (const row of rows) console.log(`  ${row.name}  ${row.size} bytes  ${row.update_time}`)
    return
  }

  const bundle = gather({ milestone: arg('--milestone') ?? MILESTONE, ref: arg('--ref') ?? 'main' })
  describe(bundle)
  const folder = resolve(arg('--to') ?? join(repoRoot, 'content', 'design'))
  const file = writeBundle(bundle, folder)
  console.log(`Wrote ${file}`)
  if (what === 'build') return
  if (argv.includes('--dry-run')) { console.log('Dry run: nothing sent.'); return }

  command('gcloud', ['storage', 'cp', file, `${BUCKET}/bundle.json`, '--content-type=application/json', '--cache-control=private, no-store'])
  const live = JSON.parse(command('gcloud', ['storage', 'objects', 'describe', `${BUCKET}/bundle.json`, '--format=json(md5_hash)']).stdout)
  if (live.md5_hash !== md5(file)) { console.error(`The bucket's copy differs from ${file}. Run push again.`); process.exit(1) }
  console.log(`Pushed ${BUCKET}/bundle.json. https://uma-platform.web.app/design reads it now.`)
}

if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) main(process.argv.slice(2))
