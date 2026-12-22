import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { parseArgs } from 'node:util'
import { bucketURL, cloudClient, listObjects, mapLimit, query } from '../storage/cloud.mjs'

const rankerBucket = 'uma-platform-content'
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const reserved = /(?:owner-only|owner-private|private-variants|private-art-outbox|art-private|\.private\.)/i
const config = {
  'uma-farm': {
    bucket: 'uma-farm-content', prefix: '', selector: 'lanternwell/release.json',
    old: [/^lanternwell\/book\.[0-9a-f]{64}\.json$/, /^lanternwell\/pointer\.[0-9a-f]{64}\.json$/],
    scopes: ['lanternwell/book.', 'lanternwell/pointer.'],
  },
  'uma-quest': {
    bucket: 'uma-quest-content', prefix: '', selector: 'elarion/canon/index.json',
    old: [/^elarion\/releases\/[a-z][a-z0-9-]{0,63}\.[a-f0-9]{64}\.json$/, /^elarion\/files\/(?:campaign|presentation)\.[a-f0-9]{64}\.json$/],
    scopes: ['elarion/releases/', 'elarion/files/'],
  },
  'uma-cyberpunk': {
    bucket: rankerBucket, prefix: 'campaign/cyberpunk/', selector: 'edition/selected.json',
    old: [/^edition\/releases\/[a-z0-9][a-z0-9-]{0,63}\.json$/, /^edition\/files\/pack\.[a-f0-9]{64}\.json$/],
    scopes: ['edition/releases/', 'edition/files/'],
  },
}

async function archive(world, expected, apply) {
  const { bucket, prefix, selector, old, scopes } = config[world]
  const cloud = cloudClient()
  const url = (b, p) => bucketURL(b) + '/o/' + encodeURIComponent(p)
  const read = async path => Buffer.from(await cloud(query(url(bucket, prefix + path), { alt: 'media' }), { binary: true }))
  const selected = await read(selector), pointer = JSON.parse(selected)
  const release = world === 'uma-farm' ? pointer.release :
    world === 'uma-quest' ? pointer.selected.manifest.sha256 : sha(selected)
  if (release !== expected || !/^[a-f0-9]{64}$/.test(expected)) throw new Error('The verified canon edition is not selected.')
  const keep = new Set()
  const add = path => {
    if (typeof path !== 'string' || reserved.test(path) || !old.some(pattern => pattern.test(path))) {
      throw new Error('The selected release refers to an unexpected document.')
    }
    keep.add(path)
  }
  if (world === 'uma-farm') {
    add('lanternwell/book.' + release + '.json')
  } else if (world === 'uma-quest') {
    add(pointer.selected.manifest.path)
    const manifest = JSON.parse(await read(pointer.selected.manifest.path))
    add(manifest.story.manifest.path)
    add(manifest.presentation.path)
    add(JSON.parse(await read(manifest.story.manifest.path)).campaign.path)
  } else {
    add('edition/releases/' + pointer.release + '.json')
    for (const page of pointer.pages) add(page.path)
  }
  const inventory = (await Promise.all(scopes.map(path => listObjects(cloud, bucket, { prefix: prefix + path })))).flat()
  const candidates = inventory.filter(item => {
    const path = item.name.slice(prefix.length)
    return !reserved.test(path) && old.some(pattern => pattern.test(path)) && !keep.has(path)
  })
  console.log(JSON.stringify({ world, obsoleteDocuments: candidates.length, canonDocuments: keep.size, apply }))
  if (!apply) return
  await mapLimit(candidates, 24, async item => {
    const target = 'ranker/archive/retired-game-releases/' + world + '/' + item.name.slice(prefix.length)
    const destination = await cloud(query(url(rankerBucket, target), { fields: 'size,md5Hash' })).catch(error => {
      if (error.status !== 404) throw error
      return null
    })
    if (destination) {
      if (destination.size !== item.size || destination.md5Hash !== item.md5Hash) throw new Error('The prior Ranker archive differs.')
      return
    }
    let result, rewriteToken
    do {
      result = await cloud(query(url(bucket, item.name) + '/rewriteTo/b/' + rankerBucket + '/o/' + encodeURIComponent(target),
        { ifSourceGenerationMatch: item.generation, ifGenerationMatch: '0', ...(rewriteToken && { rewriteToken }) }), { method: 'POST' })
      rewriteToken = result.rewriteToken
    } while (!result.done)
    if (result.resource.md5Hash !== item.md5Hash || result.resource.size !== item.size) throw new Error('A Ranker archive copy changed its bytes.')
  })
  if (!(await read(selector)).equals(selected)) throw new Error('The selected canon release changed during retirement.')
  await mapLimit(candidates, 24, item => cloud(query(url(bucket, item.name), { ifGenerationMatch: item.generation }), { method: 'DELETE' }))
  console.log(JSON.stringify({ world, archivedObsoleteDocuments: candidates.length }))
}

const { values } = parseArgs({ options: { candidate: { type: 'string' }, apply: { type: 'boolean' } } })
if (!values.candidate) throw new Error('Supply the verified game candidate handoff.')
const candidate = JSON.parse(await readFile(values.candidate, 'utf8'))
if (!Object.hasOwn(config, candidate?.world)) throw new Error('The game candidate has an unknown world.')
await archive(candidate.world, candidate.release, values.apply).catch(error => {
  console.error(error.status ? 'Cloud archive operation failed with HTTP ' + error.status + '.' : error.message)
  process.exitCode = 1
})
