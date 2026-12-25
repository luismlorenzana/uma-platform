import { parseArgs } from 'node:util'
import { bucketURL, cloudClient, mapLimit, query } from './storage/cloud.mjs'

const bucket = 'uma-platform-content'
const worlds = ['uma-farm', 'uma-cyberpunk', 'uma-quest']
const boardIds = process.env.UMA_RETIRED_ART_BOARDS?.split(',') ?? []
const categories = ['base-art', 'expressions', 'splash-art', 'sprites', 'duos', 'weapons']
const imagePath = /^uma-(?:farm|quest|cyberpunk)\/(?:[a-z][a-z0-9-]{1,19})\/(?:base-art|expressions|splash-art|sprites|duos|weapons)\/images\/[a-z0-9][a-z0-9.-]*\.(?:png|webp)$/
const deny = /(?:owner-only|owner-private|private-variants|private-art-outbox|art-private|\.private\.)/i
const cloud = cloudClient()
const object = path => bucketURL(bucket) + '/o/' + encodeURIComponent(path)
const meta = key => cloud(query(object(key), { fields: 'generation,size,md5Hash' })).catch(error => {
  if (error.status === 404) return null
  throw error
})
async function read(key) {
  const snapshot = await meta(key)
  if (!snapshot) return null
  const bytes = await cloud(query(object(key), { alt: 'media', ifGenerationMatch: snapshot.generation }), { binary: true })
  return { key, snapshot, data: JSON.parse(Buffer.from(bytes)) }
}

async function archive(key, snapshot) {
  const target = 'archive/retired-character-art/' + key.slice('character-art/'.length)
  const older = await meta(target)
  if (older) {
    if (older.size !== snapshot.size || older.md5Hash !== snapshot.md5Hash) throw new Error('The archive copy differs.')
    return
  }
  let result, rewriteToken
  do {
    result = await cloud(query(object(key) + '/rewriteTo/b/' + bucket + '/o/' + encodeURIComponent(target),
      { ifSourceGenerationMatch: snapshot.generation, ifGenerationMatch: '0', ...(rewriteToken && { rewriteToken }) }), { method: 'POST' })
    rewriteToken = result.rewriteToken
  } while (!result.done)
  if (result.resource.size !== snapshot.size || result.resource.md5Hash !== snapshot.md5Hash) throw new Error('An archive copy changed bytes.')
}

async function main() {
  const { values } = parseArgs({ options: { apply: { type: 'boolean' } } })
  // Only the explicitly selected old folders may be retired. Canon group folders are never inputs.
  if (boardIds.length !== 5 || new Set(boardIds).size !== 5 ||
      boardIds.some(id => !/^[a-z][a-z0-9]{1,15}$/.test(id))) {
    throw new Error('Set UMA_RETIRED_ART_BOARDS to five distinct retired folder IDs in album order.')
  }
  const binding = (await read('neutral-roster/editions-v2.json'))?.data
  if (!binding?.rosterRevision) throw new Error('The published canon placement is missing.')
  const targets = worlds.flatMap(world => boardIds.flatMap((legacy, i) => categories.map(category =>
    ({ world, legacy, group: binding.albums.groups[i], category }))))
  const retired = new Map()
  const active = await mapLimit(targets, 12, async ({ world, legacy, group, category }) => {
    const root = 'character-art/' + world
    const target = await read([root, group, category, 'board-index.json'].join('/'))
    if (!target || target.data.kind !== 'canon-art-catalog' || target.data.group !== group ||
        target.data.rosterRevision !== binding.rosterRevision || !Array.isArray(target.data.assets)) {
      throw new Error('The canon art indexes must all be installed before cleanup.')
    }
    for (const name of ['index.json', 'board-index.json']) {
      const source = await read([root, legacy, category, name].join('/'))
      if (!source) continue
      if (!Array.isArray(source.data.assets)) throw new Error('An old board was not a normal art index.')
      retired.set(source.key, source.snapshot)
      for (const row of source.data.assets) {
        if (typeof row.path === 'string' && imagePath.test(row.path) && !deny.test(row.path) &&
            (boardIds.includes(row.path.split('/')[1]) || ['human', 'elf', 'devil', 'angel'].includes(row.path.split('/')[1]))) {
          const key = 'character-art/' + row.path
          if (!retired.has(key)) retired.set(key, null)
        }
      }
    }
    return target
  })
  for (const world of worlds) {
    const actors = new Set(active.filter(item => item.data.world === world && item.data.category === 'base-art')
      .flatMap(item => item.data.assets.map(asset => asset.actorId)))
    if (actors.size !== 200) throw new Error('An official art roster is incomplete.')
  }
  console.log(JSON.stringify({ canonIndexes: active.length, knownLegacyObjects: retired.size, apply: Boolean(values.apply) }))
  if (!values.apply) return

  const result = await mapLimit([...retired], 24, async ([key, prior]) => {
    const snapshot = prior ?? await meta(key)
    if (!snapshot) return null
    await archive(key, snapshot)
    return { key, snapshot }
  })
  await mapLimit(active, 12, async pin => {
    if ((await meta(pin.key))?.generation !== pin.snapshot.generation) throw new Error('A canon art index changed before cleanup.')
  })
  await mapLimit(result.filter(Boolean), 24, ({ key, snapshot }) =>
    cloud(query(object(key), { ifGenerationMatch: snapshot.generation }), { method: 'DELETE' }))
  console.log(JSON.stringify({ archivedLegacyObjects: result.filter(Boolean).length }))
}

await main().catch(error => {
  console.error(error.status ? 'Cloud art retirement failed with HTTP ' + error.status + '.' : error.message)
  process.exitCode = 1
})
