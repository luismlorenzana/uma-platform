// Refiles the published character art from the old role folders into the Ranker's five groups (UC60, P259).
//   node scripts/regroup-art.mjs [--owners=<file.json>]            a dry run: reads the bucket, writes only its report
//   node scripts/regroup-art.mjs --apply [--owners=<file.json>]    copies, checks every copy, then switches the indexes
//   node scripts/regroup-art.mjs --clear=<report.json>             deletes the old copies one report lists, once the owner has agreed
// Copies are server-side and never overwrite; every index write names the version it replaces. Running it again is safe.
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { ART_FOLDER_IDS, boardArtActors, regroupArt, repinApprovals, RETIRED_ART_FOLDERS } from './art-groups.mjs'
import { bucketURL, cloudClient, listObjects, mapLimit, query } from './storage/cloud.mjs'

const args = process.argv.slice(2)
const option = name => args.find(arg => arg.startsWith(`--${name}=`))?.slice(name.length + 3)
if (args.some(arg => arg !== '--apply' && !/^--(?:owners|clear)=./.test(arg)) || (option('clear') && args.length > 1)) {
  throw new Error('Use regroup-art [--apply] [--owners=<file.json>] or --clear=<report.json>.')
}
const bucket = 'uma-platform-content'
const cloud = cloudClient()
const objectURL = key => `${bucketURL(bucket)}/o/${encodeURIComponent(key)}`
const read = async (key, generation) => JSON.parse(Buffer.from(
  await cloud(query(objectURL(key), { alt: 'media', ...(generation ? { ifGenerationMatch: generation } : {}) }), { binary: true })))
const list = async () => new Map((await listObjects(cloud, bucket, { prefix: 'character-art/' })).map(item => [item.name, item]))
const text = value => Buffer.from(JSON.stringify(value) + '\n')
const hash = bytes => createHash('sha256').update(bytes).digest('hex')
const megabytes = bytes => Math.round(bytes / 1e6)

async function write(key, value, generation = '0') {
  const bytes = text(value)
  await cloud(query(`https://storage.googleapis.com/upload/storage/v1/b/${bucket}/o`, { uploadType: 'media', name: key, ifGenerationMatch: generation }),
    { method: 'POST', body: bytes })
  if (hash(await cloud(query(objectURL(key), { alt: 'media' }), { binary: true })) !== hash(bytes)) throw new Error('An index did not read back as written: ' + key)
}

if (option('clear')) {
  const report = JSON.parse(await readFile(resolve(option('clear')), 'utf8'))
  if (report.kind !== 'art-regroup-report' || !report.applied || !Array.isArray(report.old)) throw new Error('Give the report of an applied refiling.')
  const live = await list()
  const old = report.old.filter(item => live.has(item.path))
  for (const { path, generation, twin, md5Hash } of old) {
    if (live.get(path).generation !== generation) throw new Error('An old copy changed since the report: ' + path)
    if (twin && live.get(twin)?.md5Hash !== md5Hash) throw new Error('An old copy has no identical copy in its group: ' + path)
  }
  for (const key of [...live.keys()].filter(key => /^character-art\/uma-[a-z]+\/source-layout\.json$/.test(key))) {
    const { generation } = live.get(key), layout = await read(key, generation)
    const moves = layout.moves.filter(move => !RETIRED_ART_FOLDERS.includes(move.to.split('/')[2]))
    if (moves.length !== layout.moves.length) await write(key, { ...layout, moves }, generation)
  }
  await mapLimit(old, 24, ({ path, generation }) =>
    cloud(query(objectURL(path), { ifGenerationMatch: generation }), { method: 'DELETE' }))
  console.log(`Deleted ${old.length} old copies. The bucket keeps their earlier versions for its recovery window.`)
} else {
  const apply = args.includes('--apply')
  const owners = option('owners') ? JSON.parse(await readFile(resolve(option('owners')), 'utf8')) : {}
  const actors = boardArtActors(await read('ranker/plan.json'))
  const plan = async () => {
    const objects = await list()
    const keys = [...objects.keys()].filter(key => /^character-art\/uma-[a-z]+\/([a-z]+)\/[a-z-]+\/index\.json$/.test(key) && ART_FOLDER_IDS.includes(key.split('/')[2]))
    const layoutKeys = [...objects.keys()].filter(key => /^character-art\/uma-[a-z]+\/source-layout\.json$/.test(key))
    const load = async wanted => new Map(await mapLimit(wanted, 12, async key => [key, await read(key, objects.get(key).generation)]))
    const [catalogs, layouts] = await Promise.all([load(keys), load(layoutKeys)])
    return { objects, before: new Map([...catalogs, ...layouts]), ...regroupArt({ actors, catalogs, layouts, objects, owners }) }
  }
  let state = await plan()
  if (state.unclear.length) console.log(`${state.unclear.length} earlier pictures are named for two Heroines; name each owner in --owners.`)
  const waiting = state.copies.filter(copy => !copy.done)
  const summary = {
    heroines: [...actors.values()].filter(({ official }) => official).length, pictures: [...state.catalogs.values()].reduce((sum, { assets }) => sum + assets.length, 0),
    refiled: state.copies.length, toCopy: waiting.length, toCopyMB: megabytes(waiting.reduce((sum, { size }) => sum + size, 0)),
    ungrouped: state.ungrouped.length, unclear: state.unclear.length, applied: apply,
  }
  if (apply) {
    if (state.unclear.length) throw new Error('Name the unclear owners first.')
    let done = 0
    await mapLimit(waiting, 24, async ({ from, to, generation, md5Hash, size }) => {
      let rewriteToken, result
      do {
        result = await cloud(query(`${objectURL(from)}/rewriteTo/b/${bucket}/o/${encodeURIComponent(to)}`,
          { ifSourceGenerationMatch: generation, ifGenerationMatch: '0', ...(rewriteToken ? { rewriteToken } : {}) }), { method: 'POST' })
        rewriteToken = result.rewriteToken
      } while (!result.done)
      if (result.resource.md5Hash !== md5Hash || Number(result.resource.size) !== size) throw new Error('A copy differs from its picture: ' + to)
      if (++done % 1000 === 0) console.log(`Copied ${done} of ${waiting.length}.`)
    })
    // Read everything again: the indexes switch only when every picture is in its group.
    state = await plan()
    if (state.copies.some(copy => !copy.done)) throw new Error('A picture is still missing from its group. Run it again.')
    summary.approvalsRepinned = repinApprovals(state.catalogs, state.objects)
    const isRetired = key => RETIRED_ART_FOLDERS.includes(key.split('/')[2])
    const changed = [...state.layouts, ...state.catalogs].filter(([key, value]) => hash(text(value)) !== hash(text(state.before.get(key) ?? null)))
    const save = entries => mapLimit(entries, 8, ([key, value]) => write(key, value, state.objects.get(key)?.generation))
    await save(changed.filter(([key]) => key.endsWith('/source-layout.json')))
    await save(changed.filter(([key]) => !key.endsWith('/source-layout.json') && !isRetired(key)))
    await save(changed.filter(([key]) => !key.endsWith('/source-layout.json') && isRetired(key)))
    summary.indexesWritten = changed.length
    state.objects = await list()
  }
  const row = (path, why, twin) => {
    const { generation, size, md5Hash } = state.objects.get(path)
    return { path, why, ...(twin ? { twin } : {}), generation, md5Hash, size: Number(size) }
  }
  const old = [...state.copies.map(copy => row(copy.from, 'an identical copy is in her group', copy.to)),
    ...state.ungrouped.filter(path => state.objects.has(path)).map(path => row(path, 'a crossover character in no group and no album')),
    ...state.retiredFiles.map(path => row(path, 'an empty index of a retired folder'))]
  Object.assign(summary, { oldCopies: old.length, oldMB: megabytes(old.reduce((sum, { size }) => sum + size, 0)) })
  const folder = resolve('.cache', 'art-regroup')
  await mkdir(folder, { recursive: true })
  const file = resolve(folder, (apply ? 'applied-' : 'dry-run-') + new Date().toISOString().replace(/[:.]/g, '-') + '.json')
  await writeFile(file, JSON.stringify({ schemaVersion: 1, kind: 'art-regroup-report', applied: apply, summary, unclear: state.unclear, old }, null, 1) + '\n')
  console.log(JSON.stringify(summary, null, 1))
  console.log('Report: ' + file)
}
