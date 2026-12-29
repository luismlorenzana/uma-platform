// One folder on this machine kept in step with one prefix of the private content bucket. The canon and the story each
// use it, through their own command:
//   node tools/canon-viewer/sync.mjs <status|push|pull>   the canon, ../uma-canon ⇄ gs://uma-platform-content/canon/
//   node tools/story-viewer/sync.mjs <status|push|pull>   the story, ../uma-story ⇄ gs://uma-platform-content/uma-story/
// Options: --dry-run, --force, --to <folder> (push: write what would be sent into a local folder), and the set's own
// folder flag (--canon <folder>, --story <folder>).
//
// The folder keeps a state file (.canon-sync.json, .story-sync.json): each file's MD5 as of the last push or pull.
// That's what tells a file you changed here from one changed in the bucket since, so a sync never quietly overwrites
// anybody's work:
//   push refuses while the bucket has changes this folder doesn't (pull first);
//   pull keeps your unpushed edits, and refuses when a file changed on both sides, unless the set knows how to merge
//   that file (the story's verdicts merge item by item);
//   --force lets the side you're syncing from win those files.
// The bucket keeps every earlier version of every file (object versioning), and deleted files for seven days.
// gcloud is scoped with environment variables and never changes the active account or project.
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'

const PROJECT = 'uma-rpg'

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

/** Every file under a folder, as paths with forward slashes, that `allowed` takes. Hidden entries are never walked. */
export function walk(dir, allowed) {
  const out = []
  const go = (abs, rel) => {
    for (const e of readdirSync(abs, { withFileTypes: true })) {
      if (e.name.startsWith('.') || e.name === 'node_modules') continue
      const path = rel ? `${rel}/${e.name}` : e.name
      if (e.isDirectory()) go(join(abs, e.name), path)
      else if (e.isFile() && allowed(path)) out.push(path)
    }
  }
  if (existsSync(dir) && statSync(dir).isDirectory()) go(dir, '')
  return out.sort()
}

export const md5 = (file) => createHash('md5').update(readFileSync(file)).digest('base64')

/** A copy that keeps the file's time, so "last changed" means the file, not the copy. */
export function copyKeepingTime(from, toFile) {
  mkdirSync(dirname(toFile), { recursive: true })
  copyFileSync(from, toFile)
  const { atime, mtime } = statSync(from)
  utimesSync(toFile, atime, mtime)
}

/** How to start gcloud. On Windows it's `gcloud.cmd`, which Node only starts through the shell, so arguments with spaces
 * or quotes are quoted there. Anywhere else it runs directly: a shell would read the ( in --format=json(…) as syntax. */
export function gcloudCommand(args, platform = process.platform) {
  if (platform !== 'win32') return { file: 'gcloud', args, shell: false }
  return { file: 'gcloud', args: args.map((a) => (/[\s"]/.test(a) ? `"${a.replace(/"/g, '\\"')}"` : a)), shell: true }
}

/** rsync sees only live objects. A deleted name may have many archived generations, even just one. */
export function liveHashes(objects, set) {
  const prefix = set.bucket.replace(/^gs:\/\/[^/]+\//, '') + '/'
  const hashes = Object.create(null)
  for (const obj of objects) {
    if (obj.timeDeleted || !obj.name.startsWith(prefix)) continue
    const file = obj.name.slice(prefix.length)
    if (file === 'manifest.json' || !set.allowed(file)) continue
    if (!obj.md5Hash) throw new Error('Missing checksum in the live listing: ' + file)
    if (Object.hasOwn(hashes, file)) throw new Error('Duplicate live object in the listing: ' + file)
    hashes[file] = obj.md5Hash
  }
  return hashes
}

export function verifyTransfer(expected, actual, paths) {
  for (const f of paths) {
    if (expected[f] !== actual[f]) throw new Error('Transfer differs at ' + f + '. State not saved. Run status again.')
  }
}

/**
 * Runs one set's command line. A set is:
 *   name, bucket ('gs://…/prefix'), state ('.x-sync.json'), folder (the default folder), flag ('--canon'), env ('UMA_CANON'),
 *   files(dir) → paths, allowed(path) → bool, manifest(dir) → object written as manifest.json on push,
 *   needs (a file a folder must have to be pushed), reads (who reads the bucket, said after a push),
 *   merge: { [path]: (base, local, remote) => text } for files whose two sides can be merged (texts; base may be null).
 */
export function run(set, argv = process.argv.slice(2)) {
  const flag = (key) => argv.includes(key)
  const arg = (key) => { const i = argv.indexOf(key); return i >= 0 ? argv[i + 1] : undefined }
  const command = argv[0]
  const root = resolve(arg(set.flag) ?? process.env[set.env] ?? set.folder)
  const dry = flag('--dry-run'), force = flag('--force'), to = arg('--to')
  const usage = `Usage: node ${set.command} <status|push|pull> [--dry-run] [--force] [${set.flag} <folder>] [--to <folder>]`

  const hashes = (dir) => Object.fromEntries(set.files(dir).map((f) => [f, md5(join(dir, f))]))
  const stateFile = join(root, set.state)
  const readState = () => (existsSync(stateFile) ? JSON.parse(readFileSync(stateFile, 'utf8')) : {})
  const writeState = (files, by, bases = {}) => writeFileSync(stateFile, JSON.stringify({ bucket: set.bucket, by, at: new Date().toISOString(), files, bases }, null, 2) + '\n')
  /** The text of each mergeable file as of this sync, so the next one has a base to merge from. */
  const basesOf = (dir) => Object.fromEntries(Object.keys(set.merge ?? {}).filter((f) => existsSync(join(dir, f))).map((f) => [f, readFileSync(join(dir, f), 'utf8')]))

  function gcloud(args, { quiet = false } = {}) {
    const env = { ...process.env, CLOUDSDK_ACTIVE_CONFIG_NAME: 'default', CLOUDSDK_CORE_PROJECT: PROJECT, PYTHONWARNINGS: 'ignore' }
    const c = gcloudCommand(args)
    const r = spawnSync(c.file, c.args, { env, encoding: 'utf8', shell: c.shell, maxBuffer: 256 * 1024 * 1024, stdio: quiet ? 'pipe' : ['ignore', 'pipe', 'inherit'] })
    if (r.status !== 0) {
      console.error(quiet ? r.stderr : '')
      console.error(`gcloud ${args[0]} ${args[1]} failed. Signed in? Run "gcloud auth list" and see ${set.readme}.`)
      process.exit(1)
    }
    return r.stdout
  }

  /** The bucket's files and their MD5s, leaving out manifest.json, which push writes. */
  function remoteHashes() {
    const fields = '--format=json(name,generation,timeDeleted,md5Hash)'
    const listed = JSON.parse(gcloud(['storage', 'objects', 'list', `${set.bucket}/**`, '--raw', fields], { quiet: true }))
    return liveHashes(listed, set)
  }

  /** This folder's files and its manifest, laid out as the bucket keeps them. */
  function stage(dir) {
    mkdirSync(dir, { recursive: true })
    for (const f of set.files(dir)) rmSync(join(dir, f))
    for (const f of set.files(root)) copyKeepingTime(join(root, f), join(dir, f))
    writeFileSync(join(dir, 'manifest.json'), JSON.stringify({ ...set.manifest(root), source: 'bucket', published: new Date().toISOString() }))
  }

  /** The bucket's copy in a temporary folder. Files this folder already holds as the bucket does are copied in first,
   * so rsync only fetches what differs. */
  function fetchRemote(remote, local) {
    const dir = mkdtempSync(join(tmpdir(), `${set.name}-pull-`))
    for (const [f, h] of Object.entries(remote)) if (local[f] === h) copyKeepingTime(join(root, f), join(dir, f))
    gcloud(['storage', 'rsync', set.bucket, dir, '--recursive', '--checksums-only', '--exclude=^manifest\\.json$'])
    return dir
  }

  const show = (title, list, mark) => { if (list.length) console.log(`${title} (${list.length}):\n${list.slice(0, 60).map((f) => `  ${mark} ${f}`).join('\n')}${list.length > 60 ? `\n  … and ${list.length - 60} more` : ''}`) }
  const describe = (p, local, remote) => {
    const what = (f, side) => (side[f] === undefined ? 'deleted' : 'changed')
    show('Changed here, not in the bucket', p.up.map((f) => `${f} (${what(f, local)} here)`), '↑')
    show('Changed in the bucket, not here', p.down.map((f) => `${f} (${what(f, remote)} there)`), '↓')
    show('Changed on both sides', p.both.map((f) => (set.merge?.[f] ? `${f} (merges on pull)` : f)), '!')
    console.log(`${p.same.length} files the same.`)
  }

  if (!['status', 'push', 'pull'].includes(command)) { console.error(usage); process.exit(2) }
  if (command !== 'pull' && !existsSync(join(root, set.needs))) {
    console.error(`No ${set.name} at ${root}: it needs ${set.needs}. Pull it first, or pass ${set.flag} <folder>.`)
    process.exit(1)
  }
  if (command === 'push' && to) {
    if (resolve(to) === root) { console.error('--to is a folder apart from the one you sync.'); process.exit(2) }
    stage(resolve(to))
    console.log(`Wrote ${set.files(root).length} files and manifest.json to ${resolve(to)}`)
    return
  }

  const local = existsSync(root) ? hashes(root) : {}
  const remote = remoteHashes()
  const state = readState()
  const p = plan(local, remote, state.files ?? {})
  console.log(`${root}  ⇄  ${set.bucket}/`)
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
    const dir = mkdtempSync(join(tmpdir(), `${set.name}-push-`))
    try {
      stage(dir)
      gcloud(['storage', 'rsync', dir, set.bucket, '--recursive', '--checksums-only', '--delete-unmatched-destination-objects'])
    } finally { rmSync(dir, { recursive: true, force: true }) }
    const live = remoteHashes()
    verifyTransfer(local, live, new Set([...Object.keys(local), ...Object.keys(live)]))
    writeState(local, 'push', basesOf(root))
    console.log(`\nPushed. ${set.reads} reads it now.`)
    return
  }

  // pull
  const merging = p.both.filter((f) => set.merge?.[f] && local[f] !== undefined && remote[f] !== undefined)
  const stuck = p.both.filter((f) => !merging.includes(f))
  if (stuck.length && !force) {
    console.error('\nNot pulled: some files changed here and in the bucket. Push or move your copies first, or --force to take the bucket\'s.')
    process.exit(1)
  }
  const take = [...p.down, ...(force ? stuck : [])]
  if (p.up.length) console.log(`\nKeeping ${p.up.length} unpushed ${p.up.length === 1 ? 'edit' : 'edits'} here.`)
  if (dry) { console.log(take.length || merging.length ? '\nDry run: nothing changed.' : 'Nothing to pull.'); return }
  const merged = [], remoteText = {}
  if (take.length || merging.length) {
    const dir = fetchRemote(remote, local)
    try {
      verifyTransfer(remote, hashes(dir), [...take, ...merging])
      for (const f of take) {
        if (remote[f] === undefined) rmSync(join(root, f), { force: true })
        else copyKeepingTime(join(dir, f), join(root, f))
      }
      for (const f of merging) {
        const theirs = readFileSync(join(dir, f), 'utf8')
        writeFileSync(join(root, f), set.merge[f](state.bases?.[f] ?? null, readFileSync(join(root, f), 'utf8'), theirs))
        merged.push(f)
        remoteText[f] = theirs
      }
    } finally { rmSync(dir, { recursive: true, force: true }) }
  }
  // As of now this folder holds the bucket's copy of every file, except the unpushed edits it kept and the files it
  // merged: those keep (or take) the bucket's old base, so the next push still sends them.
  mkdirSync(root, { recursive: true })
  const keep = Object.fromEntries(p.up.map((f) => [f, state.files?.[f]]).filter(([, v]) => v))
  const mergedBase = Object.fromEntries(merged.map((f) => [f, remote[f]]))
  // A merged file's next base is the bucket's copy; a kept edit's is still the old one.
  const bases = basesOf(root)
  for (const f of p.up) if (f in bases) bases[f] = state.bases?.[f] ?? null
  for (const f of merged) bases[f] = remoteText[f]
  writeState({ ...remote, ...keep, ...mergedBase }, 'pull', bases)
  const said = [take.length && `pulled ${take.length} ${take.length === 1 ? 'file' : 'files'}`, merged.length && `merged ${merged.join(', ')} (push to send the merge)`].filter(Boolean)
  console.log(said.length ? `\n${said.join('; ')} into ${root}.`.replace(/^\n./, (c) => c.toUpperCase()) : 'Nothing to pull.')
}
