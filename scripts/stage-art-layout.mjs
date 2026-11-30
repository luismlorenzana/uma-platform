import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { assertMoveInventory, SOURCE_INDEXES } from './art-move-inventory.mjs'
import { bucketURL, cloudClient, mapLimit, query } from './storage/cloud.mjs'

const [directory, action] = process.argv.slice(2)
if (!directory || !['--check', '--stage', '--move-one', '--move', '--copy', '--retire'].includes(action) || !resolve(directory).split(/[\\/]/).includes('.cache')) {
  throw new Error('Supply the verified .cache directory and --check, --stage, --move-one, --move, --copy, or --retire.')
}
const read = path => readFile(resolve(directory, path))
const hash = data => createHash('sha256').update(data).digest('hex')
const rawPlan = await read('migration-plan.json')
const plan = JSON.parse(rawPlan)
assertMoveInventory(plan.moves)
const proof = JSON.parse(await read('cloud-proof.json'))
if (proof.schemaVersion !== 1 || proof.inventorySha256 !== hash(rawPlan) || proof.failures.length ||
    proof.report.length !== plan.moves.length) throw new Error('The inventory needs a complete cloud verification receipt')
const verified = new Map(proof.report.map(row => [row.from, row]))
const albums = Map.groupBy(plan.moves, move => move.to.split('/').slice(0, -2).join('/'))
const worlds = Map.groupBy(plan.moves, move => move.to.split('/')[1])
for (const move of plan.moves) {
  const found = verified.get(move.from)
  if (!found || found.to !== move.to || found.sha256 !== move.sha256 || found.bytes !== move.bytes || !/^\d+$/.test(found.generation)) {
    throw new Error('A move candidate does not match its verified source generation')
  }
  if (found.recoveryObject !== undefined &&
      (!move.from.startsWith('art/universes/farm-life/profiles/') || found.proof !== 'pinned-master-profile' ||
       !/^files\/art\/dialogue-portraits\/[a-z0-9-]+\.[a-f0-9]{16}\.webp$/.test(found.recoveryObject) ||
       found.recoveryObject.split('.')[1] !== move.sha256.slice(0, 16))) {
    throw new Error('A missing profile recovery is outside the master release profile scope')
  }
}

const candidates = new Map()
for (const [folder, moves] of albums) {
  const key = folder + '/index.json'
  const bytes = await read('candidate/' + key), album = JSON.parse(bytes)
  const listed = new Map(album.assets.map(item => ['character-art/' + item.path, item]))
  if (album.schemaVersion !== 1 || album.kind !== 'uma-art-catalog' || moves.length !== listed.size || listed.size !== album.assets.length ||
      moves.some(move => {
        const item = listed.get(move.to)
        return !item || item.actorId !== move.actorId || item.bytes !== move.bytes || item.sha256 !== move.sha256 ||
          item.width !== move.width || item.height !== move.height
      })) throw new Error('A generated album does not match the verified inventory')
  candidates.set(key, bytes)
}
for (const [world, moves] of worlds) {
  const key = `character-art/${world}/source-layout.json`
  const bytes = await read('candidate/' + key), layout = JSON.parse(bytes)
  assertMoveInventory(layout.moves)
  if (layout.world !== world || layout.kind !== 'uma-art-source-layout' || layout.schemaVersion !== 1 || moves.length !== layout.moves.length ||
      layout.moves.some(move => {
        const item = verified.get(move.from)
        return !item || item.to !== move.to || item.bytes !== move.bytes || item.sha256 !== move.sha256 || item.to.split('/')[1] !== world
      })) throw new Error('A source layout does not match the verified inventory')
  candidates.set(key, bytes)
}

const cloud = cloudClient()
const bucket = 'uma-platform-content'
const objectURL = (key, home = bucket) => `${bucketURL(home)}/o/${encodeURIComponent(key)}`
const media = key => query(objectURL(key), { alt: 'media' })
await mapLimit(Object.values(SOURCE_INDEXES), 8, async path => {
  const data = await cloud(media(path), { binary: true })
  if (hash(data) !== plan.sourceDigests[path]) throw new Error('A live index changed since the inventory was prepared')
})

async function destination(move) {
  const meta = await cloud(query(objectURL(move.to), { fields: 'name,generation,md5Hash,size' }))
  if (meta.name !== move.to || Number(meta.size) !== move.bytes || !/^\d+$/.test(meta.generation) ||
      (move.md5Hash && move.md5Hash !== meta.md5Hash)) {
    throw new Error('A destination does not match the verified source')
  }
  if (!move.md5Hash) {
    const bytes = await cloud(query(objectURL(move.to), { alt: 'media', ifGenerationMatch: meta.generation }), { binary: true })
    if (hash(bytes) !== move.sha256) throw new Error('A destination does not match the approved SHA-256')
  }
}

async function copy(move) {
  const source = move.recoveryObject ? objectURL(move.recoveryObject, 'uma-platform-master-data') : objectURL(move.from)
  const rewrite = `${source}/rewriteTo/b/${bucket}/o/${encodeURIComponent(move.to)}`
  let rewriteToken
  do {
    const result = await cloud(query(rewrite, {
      ifSourceGenerationMatch: move.generation, ifGenerationMatch: '0', ...(rewriteToken ? { rewriteToken } : {}),
    }), { method: 'POST' }).catch(error => {
      if (error.status !== 412 && error.status !== 404) throw error
      // A restart can see a verified destination after the earlier copy already finished.
      return { done: true }
    })
    rewriteToken = result.done ? undefined : result.rewriteToken
    if (!result.done && !rewriteToken) throw new Error('Cloud rewrite needs a continuation token')
  } while (rewriteToken)
  await destination(move)
}

async function validateStage() {
  await mapLimit([...candidates], 8, async ([key, bytes]) => {
    if (hash(await cloud(media(key), { binary: true })) !== hash(bytes)) throw new Error('The staged album or source layout changed')
  })
}

async function moveObject(move) {
  const rename = `${objectURL(move.from)}/moveTo/o/${encodeURIComponent(move.to)}`
  await cloud(query(rename, { ifSourceGenerationMatch: move.generation, ifGenerationMatch: '0' }), { method: 'POST' }).catch(async error => {
    if (error.status !== 404 && error.status !== 412) throw error
    const original = await cloud(query(objectURL(move.from), { fields: 'generation' })).catch(lookup => {
      if (lookup.status === 404) return null
      throw lookup
    })
    if (original) throw error
    // A previous attempt may have completed the move before its readback.
  })
  await destination(move)
}

const entries = [...verified.values()]
if (action === '--check') {
  console.log(`Checked ${candidates.size} candidate indexes and layouts against the verified art and current source indexes.`)
} else if (action === '--stage') {
  const recovered = entries.filter(move => move.recoveryObject)
  await mapLimit(recovered, 12, copy)
  const ordered = [...candidates].sort(([a], [b]) => Number(b.endsWith('/source-layout.json')) - Number(a.endsWith('/source-layout.json')))
  for (const [key, bytes] of ordered) {
    const upload = query(`https://storage.googleapis.com/upload/storage/v1/b/${bucket}/o`, {
      uploadType: 'media', name: key, ifGenerationMatch: '0',
    })
    await cloud(upload, { method: 'POST', body: bytes }).catch(error => {
      if (error.status !== 412) throw error
    })
    const stored = await cloud(media(key), { binary: true })
    if (hash(stored) !== hash(bytes)) throw new Error('An existing canonical index has different data')
  }
  console.log(`Staged and read back ${candidates.size} indexes and layouts. Recovered ${recovered.length} missing profiles from master data.`)
} else {
  await validateStage()
  if (action === '--move' || action === '--move-one') {
    const originals = entries.filter(move => !move.recoveryObject)
    const selection = action === '--move-one' ? originals.slice(0, 1) : originals
    let count = 0
    await mapLimit(selection, 24, async move => {
      await moveObject(move)
      if (++count % 1000 === 0) console.log(`Moved and verified ${count}/${selection.length} objects.`)
    })
    console.log(`Atomically moved and verified ${selection.length} objects.`)
  } else if (action === '--copy') {
    let count = 0
    await mapLimit(entries, 24, async move => {
      await copy(move)
      if (++count % 1000 === 0) console.log(`Verified ${count}/${entries.length} canonical destinations.`)
    })
    console.log(`Verified all ${entries.length} canonical destinations.`)
  } else {
    const metadata = await cloud(bucketURL(bucket))
    if (metadata.versioning?.enabled !== true || Number(metadata.softDeletePolicy?.retentionDurationSeconds ?? 0) < 604800) {
      throw new Error('The live source cannot be retired without bucket versioning and the recovery window')
    }
    await mapLimit(entries, 24, destination)
    const originals = entries.filter(move => !move.recoveryObject)
    let count = 0
    await mapLimit(originals, 24, async move => {
      await cloud(query(objectURL(move.from), { ifGenerationMatch: move.generation }), { method: 'DELETE' }).catch(error => {
        if (error.status !== 404) throw error
      })
      if (++count % 1000 === 0) console.log(`Retired ${count}/${originals.length} verified live legacy paths.`)
    })
    console.log(`Retired ${originals.length} live legacy paths. Previous generations remain recoverable.`)
  }
}
