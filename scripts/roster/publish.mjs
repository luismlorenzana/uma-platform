import { randomUUID } from 'node:crypto'
import { bucketURL, query } from '../storage/cloud.mjs'

export const names = ['v2.json', 'editions-v2.json']
const root = bucketURL('uma-platform-content')
const prefix = 'neutral-roster/'
const object = path => root + '/o/' + encodeURIComponent(prefix + path)
const encode = value => Buffer.from(JSON.stringify(value, null, 2) + '\n')

async function read(cloud, path, expected) {
  const { generation } = await cloud(query(object(path), { fields: 'generation', ...(expected && { ifGenerationMatch: expected }) }))
  if (!generation) throw new Error('Missing generation.')
  const bytes = Buffer.from(await cloud(query(object(path), { alt: 'media', ifGenerationMatch: generation }), { binary: true }))
  return { generation, bytes }
}

async function write(cloud, path, bytes, generation) {
  // Set cache policy in the same operation as content. A previously cached revision must not win on refresh.
  const boundary = 'roster-' + randomUUID()
  const header = { name: prefix + path, cacheControl: 'no-store', contentType: 'application/json' }
  const body = Buffer.concat([
    Buffer.from(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(header)}\r\n--${boundary}\r\nContent-Type: application/json\r\n\r\n`),
    bytes, Buffer.from(`\r\n--${boundary}--\r\n`),
  ])
  const url = query(root.replace('/storage/v1/', '/upload/storage/v1/') + '/o', {
    uploadType: 'multipart', ifGenerationMatch: generation, fields: 'generation',
  })
  const saved = await cloud(url, { method: 'POST', contentType: 'multipart/related; boundary=' + boundary, body })
  if (!saved.generation) throw new Error('Missing write receipt.')
  return saved.generation
}

export async function snapshot(cloud) {
  return Promise.all(names.map(name => read(cloud, name)))
}

function matches(actual, expected) {
  if (!actual.bytes.equals(expected)) throw new Error('Roster readback mismatch.')
}

export async function publish(cloud, originals, feeds) {
  const archive = 'revisions/r2-p1/'
  const editions = 1, base = 0
  // Owner approval covers this transition only. Never use a newer pair as the source of a retry.
  for (const file of originals) {
    const row = JSON.parse(file.bytes)
    if (row.rosterRevision !== 2 || row.placementRevision !== 1) throw new Error('Source revision changed.')
  }
  if (feeds.length !== names.length || feeds.some(f => f.rosterRevision !== 3 || f.placementRevision !== 1)) throw new Error('Wrong candidate.')
  const desired = feeds.map(encode)
  for (const [i, name] of names.entries()) {
    // A previous attempt may have archived only one file. Never overwrite a prior snapshot.
    try { await write(cloud, archive + name, originals[i].bytes, '0') }
    catch (error) { if (error.status !== 412) throw error }
    matches(await read(cloud, archive + name), originals[i].bytes)
  }
  for (const [i, name] of names.entries()) matches(await read(cloud, name, originals[i].generation), originals[i].bytes)

  // Bucket operations are atomic per object. Write the editions first, and the base (the revision readers see) last.
  const staged = await write(cloud, names[editions], desired[editions], originals[editions].generation)
  try {
    matches(await read(cloud, names[editions], staged), desired[editions])
    await write(cloud, names[base], desired[base], originals[base].generation)
  } catch (error) {
    // A lost response can follow a successful commit. Reconcile both sides before compensating.
    const [live, other] = await snapshot(cloud)
    if (live.bytes.equals(desired[base]) && other.bytes.equals(desired[editions])) return
    if (live.generation === originals[base].generation && other.generation === staged) {
      const restored = await write(cloud, names[editions], originals[editions].bytes, staged)
      matches(await read(cloud, names[editions], restored), originals[editions].bytes)
    }
    throw error
  }
  const final = await snapshot(cloud)
  for (const [i, feed] of final.entries()) matches(feed, desired[i])
}
