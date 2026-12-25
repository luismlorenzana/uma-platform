// The canon's one copy in the cloud: gs://uma-platform-content/canon/, which the Uma Platform app's /canon page reads.
//   node tools/canon-viewer/sync.mjs status            what differs between this folder and the bucket
//   node tools/canon-viewer/sync.mjs push [--dry-run]  send this folder's changes, and the page list (manifest.json)
//   node tools/canon-viewer/sync.mjs pull [--dry-run]  bring the bucket's changes into this folder (made if missing)
//   node tools/canon-viewer/sync.mjs push --to <folder> write what push would send into a local folder instead
// Options: --canon <folder> (default: UMA_CANON, else ../uma-canon beside this repo), --force (see below).
//
// Only the canon's own files move: README.md, pages/*.md, games/<farm|quest|cyberpunk>/*.md and proposals/*.md.
// The folder keeps .canon-sync.json: each file's MD5 as of the last push or pull. That's what tells a file you changed
// here from one changed in the bucket since, so a sync never quietly overwrites anybody's work:
//   push refuses while the bucket has changes this folder doesn't (pull first);
//   pull keeps your unpushed edits, and refuses when a file changed on both sides;
//   --force lets the side you're syncing from win those files.
// The bucket keeps every earlier version of every file (object versioning), and deleted files for seven days.
// gcloud is scoped with environment variables and never changes the active account or project.
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { manifest } from './serve.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const BUCKET = 'gs://uma-platform-content/canon'
const PROJECT = 'uma-rpg'
const STATE = '.canon-sync.json'
const NAME = /^[a-z0-9][a-z0-9-]*$/
const GAME_DIRS = ['farm', 'quest', 'cyberpunk']

const argv = process.argv.slice(2)
const flag = (key) => argv.includes(key)
const arg = (key) => { const i = argv.indexOf(key); return i >= 0 ? argv[i + 1] : undefined }
const command = argv[0]
const root = resolve(arg('--canon') ?? process.env.UMA_CANON ?? join(here, '..', '..', '..', 'uma-canon'))
const dry = flag('--dry-run'), force = flag('--force'), to = arg('--to')

/** The canon's own files under a folder, as paths with forward slashes. */
export function canonFiles(dir) {
  const md = (sub) => {
    const abs = join(dir, sub)
    return existsSync(abs) && statSync(abs).isDirectory()
      ? readdirSync(abs).filter((f) => f.endsWith('.md') && NAME.test(f.slice(0, -3))).map((f) => `${sub}/${f}`)
      : []
  }
  return [
    ...(existsSync(join(dir, 'README.md')) ? ['README.md'] : []),
    ...md('pages'), ...md('proposals'), ...GAME_DIRS.flatMap((g) => md(`games/${g}`)),
  ].sort()
}

const md5 = (file) => createHash('md5').update(readFileSync(file)).digest('base64')
const hashes = (dir) => Object.fromEntries(canonFiles(dir).map((f) => [f, md5(join(dir, f))]))

/** Each file's side of the story against the last sync: changed here, changed in the bucket, or both. */
export function plan(local, remote, base) {
  const out = { up: [], down: [], both: [], same: [] }
  for (const f of [...new Set([...Object.keys(local), ...Object.keys(remote), ...Object.keys(base)])].sort()) {
    const l = local[f], r = remote[f], b = base[f]
    if (l === r) { if (l !== undefined) out.same.push(f); continue }
    const here = l !== b, there = r !== b
    out[here && there ? 'both' : here ? 'up' : 'down'].push(f)
  }
  return out
}

function gcloud(args, { quiet = false } = {}) {
  const env = { ...process.env, CLOUDSDK_ACTIVE_CONFIG_NAME: 'default', CLOUDSDK_CORE_PROJECT: PROJECT, PYTHONWARNINGS: 'ignore' }
  const quoted = args.map((a) => (/[\s"]/.test(a) ? `"${a.replace(/"/g, '\\"')}"` : a))
  const run = spawnSync('gcloud', quoted, { env, encoding: 'utf8', shell: true, stdio: quiet ? 'pipe' : ['ignore', 'pipe', 'inherit'] })
  if (run.status !== 0) {
    console.error(quiet ? run.stderr : '')
    console.error(`gcloud ${args[0]} ${args[1]} failed. Signed in? Run "gcloud auth list" and see tools/canon-viewer/README.md.`)
    process.exit(1)
  }
  return run.stdout
}

/** The bucket's files and their MD5s, leaving out manifest.json, which push writes from the pages. */
function remoteHashes() {
  const listed = JSON.parse(gcloud(['storage', 'objects', 'list', `${BUCKET}/**`, '--format=json(name,md5_hash)'], { quiet: true }) || '[]')
  const prefix = BUCKET.replace(/^gs:\/\/[^/]+\//, '') + '/'
  return Object.fromEntries(listed.map((o) => [o.name.slice(prefix.length), o.md5_hash ?? o.md5Hash]).filter(([f]) => canonFiles.allowed(f)))
}
canonFiles.allowed = (f) => f === 'README.md' || /^(pages|proposals|games\/(farm|quest|cyberpunk))\/[a-z0-9][a-z0-9-]*\.md$/.test(f)

const readState = () => (existsSync(join(root, STATE)) ? JSON.parse(readFileSync(join(root, STATE), 'utf8')).files ?? {} : {})
const writeState = (files, by) => writeFileSync(join(root, STATE), JSON.stringify({ bucket: BUCKET, by, at: new Date().toISOString(), files }, null, 2) + '\n')

/** A copy that keeps the file's time, so the page list's "last changed" means the page, not the copy. */
function copyKeepingTime(from, toFile) {
  mkdirSync(dirname(toFile), { recursive: true })
  copyFileSync(from, toFile)
  const { atime, mtime } = statSync(from)
  utimesSync(toFile, atime, mtime)
}

/** This folder's canon and its page list, laid out as the bucket keeps it. */
function stage(dir) {
  mkdirSync(dir, { recursive: true })
  for (const f of canonFiles(dir)) rmSync(join(dir, f))
  for (const f of canonFiles(root)) copyKeepingTime(join(root, f), join(dir, f))
  writeFileSync(join(dir, 'manifest.json'), JSON.stringify({ ...manifest(root), source: 'bucket', published: new Date().toISOString() }))
}

const show = (title, list, mark) => { if (list.length) console.log(`${title} (${list.length}):\n${list.map((f) => `  ${mark} ${f}`).join('\n')}`) }
const describe = (p, local, remote) => {
  const what = (f, side) => (side[f] === undefined ? 'deleted' : 'changed')
  show('Changed here, not in the bucket', p.up.map((f) => `${f} (${what(f, local)} here)`), '↑')
  show('Changed in the bucket, not here', p.down.map((f) => `${f} (${what(f, remote)} there)`), '↓')
  show('Changed on both sides', p.both, '!')
  console.log(`${p.same.length} files the same.`)
}

function main() {
  if (!['status', 'push', 'pull'].includes(command)) {
    console.error('Usage: node tools/canon-viewer/sync.mjs <status|push|pull> [--dry-run] [--force] [--canon <folder>] [--to <folder>]')
    process.exit(2)
  }
  if (command !== 'pull' && !existsSync(join(root, 'README.md'))) {
    console.error(`No canon at ${root}: it needs README.md. Pull it first, or pass --canon <folder>.`)
    process.exit(1)
  }
  if (command === 'push' && to) {
    if (resolve(to) === root) { console.error('--to is a folder apart from the canon.'); process.exit(2) }
    stage(resolve(to))
    console.log(`Wrote ${canonFiles(root).length} files and manifest.json to ${resolve(to)}`)
    return
  }

  const local = existsSync(root) ? hashes(root) : {}
  const remote = remoteHashes()
  const p = plan(local, remote, readState())
  console.log(`${root}  ⇄  ${BUCKET}/`)
  describe(p, local, remote)
  if (command === 'status') return

  if (command === 'push') {
    const blocked = [...p.down, ...p.both]
    if (blocked.length && !force) {
      console.error('\nNot pushed: the bucket has changes this folder doesn\'t. Pull first, or --force to send this folder\'s copies anyway.')
      process.exit(1)
    }
    if (!p.up.length && !(force && blocked.length)) { console.log('\nNothing to push.'); return }
    if (dry) { console.log('\nDry run: nothing sent.'); return }
    const dir = mkdtempSync(join(tmpdir(), 'canon-push-'))
    try {
      stage(dir)
      gcloud(['storage', 'rsync', dir, BUCKET, '--recursive', '--checksums-only', '--delete-unmatched-destination-objects'])
    } finally { rmSync(dir, { recursive: true, force: true }) }
    writeState(local, 'push')
    console.log(`\nPushed. The Uma Platform app's /canon page reads it now.`)
    return
  }

  // pull
  if (p.both.length && !force) {
    console.error('\nNot pulled: some files changed here and in the bucket. Push or move your copies first, or --force to take the bucket\'s.')
    process.exit(1)
  }
  const take = [...p.down, ...(force ? p.both : [])]
  if (p.up.length) console.log(`\nKeeping ${p.up.length} unpushed ${p.up.length === 1 ? 'edit' : 'edits'} here.`)
  if (dry) { console.log(take.length ? '\nDry run: nothing changed.' : 'Nothing to pull.'); return }
  if (take.length) {
    const dir = mkdtempSync(join(tmpdir(), 'canon-pull-'))
    try {
      gcloud(['storage', 'rsync', BUCKET, dir, '--recursive'])
      for (const f of take) {
        if (remote[f] === undefined) rmSync(join(root, f), { force: true })
        else copyKeepingTime(join(dir, f), join(root, f))
      }
    } finally { rmSync(dir, { recursive: true, force: true }) }
  }
  // As of now this folder holds the bucket's copy of every file, except the unpushed edits it kept: those keep their old
  // base, so the next push still sends them.
  const base = readState()
  mkdirSync(root, { recursive: true })
  writeState({ ...remote, ...Object.fromEntries(p.up.map((f) => [f, base[f]]).filter(([, v]) => v)) }, 'pull')
  console.log(take.length ? `\nPulled ${take.length} ${take.length === 1 ? 'file' : 'files'} into ${root}.` : 'Nothing to pull.')
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) main()
