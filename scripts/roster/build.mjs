// Preview by default. Publishing requires explicit approval. Only invented data belongs in examples or test logs.
import { deepStrictEqual } from 'node:assert'
import { mkdir, readFile, realpath, stat, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { isDeepStrictEqual, parseArgs } from 'node:util'
import { neutralRosterExport, validateRoster } from './neutral-roster.mjs'
import { cloudClient } from '../storage/cloud.mjs'
import { names, publish, snapshot } from './publish.mjs'

const root = fileURLToPath(new URL('../../', import.meta.url))

function profiles(rows, revision) {
  const souls = rows.map(({ id, displayName, keywords }) => ({ id, displayName, keywords }))
  const roster = { schemaVersion: 1, revision, souls }
  validateRoster(roster)
  return roster
}

export function preview([base, editions], canon) {
  if (base.schemaVersion !== 1 || !Number.isSafeInteger(base.rosterRevision) || !Number.isSafeInteger(base.placementRevision)) {
    throw new Error('Invalid revision header.')
  }
  for (const key of Object.keys(base)) {
    if (!isDeepStrictEqual(base[key], editions[key])) throw new Error('The current feeds disagree. Reconcile them first.')
  }
  const old = profiles(base.souls, base.rosterRevision)
  const next = profiles(canon.souls, old.revision + 1)
  const byId = new Map(next.souls.map(row => [row.id, row]))
  const missing = old.souls.filter(row => !byId.has(row.id)).map(row => row.id)
  const original = new Set(old.souls.map(row => row.id))
  const extra = next.souls.filter(row => !original.has(row.id)).map(row => row.id)
  if (missing.length || extra.length || original.size !== 200) {
    throw new Error(`Expected the same 200 IDs. Missing: ${missing.join(', ')}. Extra: ${extra.join(', ')}.`)
  }
  const check = neutralRosterExport(next, {
    schemaVersion: 1, revision: base.placementRevision, rosterRevision: next.revision, slots: base.placements,
  }, old)
  deepStrictEqual(check.groups, base.groups)
  const changed = old.souls.filter(row => row.displayName !== byId.get(row.id).displayName).map(row => row.id)
  const retagged = old.souls.filter(row => !isDeepStrictEqual(row.keywords, byId.get(row.id).keywords)).length
  const feeds = [base, editions].map(feed => ({
    ...feed, rosterRevision: next.revision, souls: feed.souls.map(row => ({ ...row, ...byId.get(row.id) })),
  }))
  return { feeds, changed, retagged }
}

async function build() {
  const { values } = parseArgs({ options: { out: { type: 'string' }, publish: { type: 'boolean' } } })
  if (!values.publish && !values.out) throw new Error('Provide --out or --publish.')
  if (values.publish && values.out) throw new Error('Choose either --out or --publish.')
  const cloud = cloudClient()
  const originals = await snapshot(cloud)
  const current = originals.map(entry => JSON.parse(entry.bytes))
  const canon = JSON.parse(await readFile(join(process.env.UMA_CANON ?? join(root, '..', 'uma-canon'), 'registers', 'heroines.json'), 'utf8'))
  const { feeds, changed, retagged } = preview(current, canon)
  const report = { before: current[0].rosterRevision, after: feeds[0].rosterRevision,
    placement: feeds[0].placementRevision, members: feeds[0].souls.length, renamed: changed.length, retagged }
  if (values.publish) {
    await publish(cloud, originals, feeds)
    console.log(JSON.stringify(report))
    return
  }
  const parent = await realpath(dirname(resolve(values.out)))
  for (let at = parent; ; at = dirname(at)) {
    const git = await stat(join(at, '.git')).catch(err => { if (err.code !== 'ENOENT') throw err })
    if (git) throw new Error('The output must be outside a repository.')
    if (at === dirname(at)) break
  }
  const destination = resolve(values.out)
  await mkdir(destination, { mode: 0o700 })
  for (const [i, feed] of feeds.entries()) {
    const file = join(destination, names[i])
    await writeFile(file, JSON.stringify(feed, null, 2) + '\n', { flag: 'wx', mode: 0o600 })
    deepStrictEqual(JSON.parse(await readFile(file, 'utf8')), feed)
  }
  console.log(JSON.stringify(report))
  for (const id of changed) console.log(id)
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  build().catch(error => {
    // An exception can contain a whole row. Only the validated difference of opaque IDs is safe to show.
    console.error(error.message?.startsWith('Expected the same 200 IDs.') ? error.message : 'Roster build stopped. Check the feed revisions, archive and readback before retrying.')
    process.exitCode = 1
  })
}
