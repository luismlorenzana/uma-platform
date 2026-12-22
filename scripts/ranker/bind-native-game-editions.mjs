import { createHash } from 'node:crypto'
import { readFile, rename, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { bucketURL, cloudClient, query } from '../storage/cloud.mjs'

const world = {
  'uma-farm': ['uma-farm-content', 'lanternwell/release.json', 'lanternwell/canon-roster-v2.json'],
  'uma-quest': ['uma-quest-content', 'elarion/canon/index.json', 'elarion/canon-roster-v2.json'],
  'uma-cyberpunk': ['uma-platform-content', 'campaign/cyberpunk/edition/selected.json', 'edition/canon-roster-v2.json'],
}
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const parse = bytes => JSON.parse(bytes.toString('utf8'))
const { values } = parseArgs({ options: { ranker: { type: 'string' }, stage: { type: 'string' }, apply: { type: 'boolean' } } })
if (!values.ranker || !values.stage) throw new Error('Supply the installed Ranker root and staged game directory.')

const cloud = cloudClient(), root = resolve(values.ranker), stage = resolve(root, values.stage)
const bucket = 'uma-platform-content', key = 'ranker/neutral-roster/editions-v2.json'
const url = (bucket, path) => bucketURL(bucket) + '/o/' + encodeURIComponent(path)
const meta = await cloud(query(url(bucket, key), { fields: 'generation' }))
const live = Buffer.from(await cloud(query(url(bucket, key), { alt: 'media', ifGenerationMatch: meta.generation }), { binary: true }))
const binding = parse(live)
const results = await Promise.all(Object.entries(world).map(async ([id, [bucket, selector, file]]) => {
  const body = Buffer.from(await cloud(query(url(bucket, selector), { alt: 'media' }), { binary: true }))
  const selection = parse(body)
  const edition = id === 'uma-farm' ? selection.release : id === 'uma-quest' ? selection.selected.manifest.sha256 : sha(body)
  const source = parse(await readFile(join(stage, id, file)))
  if (edition !== source.editions[id].release || source.rosterRevision !== binding.rosterRevision ||
      source.placementRevision !== binding.placementRevision) throw new Error('A live game differs from its staged canon binding.')
  return [id, source.editions[id]]
}))
const next = Buffer.from(JSON.stringify({ ...binding, editions: Object.fromEntries(results) }) + '\n')
if (values.apply) {
  if (!live.equals(next)) {
    await cloud(query('https://storage.googleapis.com/upload/storage/v1/b/' + bucket + '/o',
      { uploadType: 'media', name: key, ifGenerationMatch: meta.generation }),
    { method: 'POST', body: next, contentType: 'application/json' })
  }
  const stored = Buffer.from(await cloud(query(url(bucket, key), { alt: 'media' }), { binary: true }))
  if (!stored.equals(next)) throw new Error('The live Ranker game binding failed readback.')
  const file = join(root, 'neutral-roster/editions-v2.json')
  const temporary = file + '.soul-' + process.pid
  await writeFile(temporary, next, { flag: 'wx' })
  await rename(temporary, file)
  if (!(await readFile(file)).equals(next)) throw new Error('The local Ranker game binding failed readback.')
}
console.log(JSON.stringify({ games: results.length, canonRosterRevision: binding.rosterRevision, applied: Boolean(values.apply) }))
