import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { ART_RETIREMENTS, assertMoveInventory, isRetiredArt, officialCharacterArtActors, parseArtRetirements, SOURCE_INDEXES } from './art-move-inventory.mjs'
import { bucketURL, cloudClient, mapLimit, query } from './storage/cloud.mjs'

const [directory, action] = process.argv.slice(2)
if (!directory || !['--check', '--stage', '--move-one', '--move', '--copy', '--retire', '--sync'].includes(action) || !resolve(directory).split(/[\\/]/).includes('.cache')) {
  throw new Error('Supply the verified .cache directory and --check, --stage, --move-one, --move, --copy, --retire, or --sync.')
}
const read = path => readFile(resolve(directory, path))
const hash = data => createHash('sha256').update(data).digest('hex')
const rawPlan = await read('migration-plan.json')
const plan = JSON.parse(rawPlan)
assertMoveInventory(plan.moves)
if (plan.moves.some(move => move.from.startsWith('art/universes/farm-life/profiles/'))) {
  throw new Error('This inventory includes retired Farm profile moves. Prepare a new inventory.')
}
const baseArtWorld = plan.baseArtWorld
const partialBaseArt = plan.partialBaseArt === true
if (partialBaseArt && !baseArtWorld) throw new Error('A partial Base Art sync needs its world')
const baseArtAlbum = key => key.startsWith('character-art/' + baseArtWorld + '/') && key.endsWith('/base-art/index.json')
if (baseArtWorld && (!['uma-farm', 'uma-cyberpunk'].includes(baseArtWorld) ||
    plan.moves.some(move => !baseArtAlbum(move.to.split('/').slice(0, -2).join('/') + '/index.json')))) {
  throw new Error('A scoped refresh contains media outside its Base Art albums')
}
if (action === '--sync' && plan.held.some(item => item.reason !== 'retired Quest artwork')) {
  throw new Error('A current art entry needs a resolved identity, category or approval before the library can update')
}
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
  if (found.proof === 'existing-canonical' && action !== '--check' && action !== '--sync') {
    throw new Error('An incremental verification receipt requires --sync')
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
const scopeInputs = baseArtWorld === 'uma-farm'
  ? ['ranker', 'farm-looks', ...(!partialBaseArt ? ['farm-profiles'] : [])]
  : baseArtWorld === 'uma-cyberpunk' ? ['ranker', 'cyberpunk-looks', 'cyberpunk-legacy-enemies'] : Object.keys(SOURCE_INDEXES)
const sources = new Map(await mapLimit(scopeInputs, 8, async name => {
  const path = SOURCE_INDEXES[name]
  const data = await cloud(media(path), { binary: true })
  if (hash(data) !== plan.sourceDigests[path]) throw new Error('A live index changed since the inventory was prepared')
  return [name, data]
}))
const official = officialCharacterArtActors(JSON.parse(Buffer.from(sources.get('ranker'))))
if (plan.moves.some(move => !official.has(move.actorId))) throw new Error('The inventory includes local-only roster art')
const retirements = new Map()
await Promise.all([...worlds].map(async ([world, moves]) => {
  const data = await cloud(media(ART_RETIREMENTS[world].path), { binary: true }).catch(error => {
    if (error.status === 404) return null
    throw error
  })
  const retired = parseArtRetirements(data, world)
  retirements.set(world, retired)
  if (moves.some(move => isRetiredArt(retired, move.to.split('/')[3], move.sha256, move.from))) {
    throw new Error('The inventory includes unpublished art. Refresh the inventory before publishing.')
  }
}))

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
async function writeCandidate(key, bytes, generation = '0') {
  const upload = query(`https://storage.googleapis.com/upload/storage/v1/b/${bucket}/o`, {
    uploadType: 'media', name: key, ifGenerationMatch: generation,
  })
  const written = await cloud(upload, { method: 'POST', body: bytes }).catch(error => {
    if (error.status !== 412 || generation !== '0') throw error
  })
  const stored = await cloud(media(key), { binary: true })
  if (hash(stored) !== hash(bytes)) throw new Error('An existing canonical index has different data')
  return written?.generation
}

if (action === '--check') {
  console.log(`Checked ${candidates.size} candidate indexes and layouts against the verified art and current source indexes.`)
} else if (action === '--stage') {
  const recovered = entries.filter(move => move.recoveryObject)
  await mapLimit(recovered, 12, copy)
  const ordered = [...candidates].sort(([a], [b]) => Number(b.endsWith('/source-layout.json')) - Number(a.endsWith('/source-layout.json')))
  for (const [key, bytes] of ordered) await writeCandidate(key, bytes)
  console.log(`Staged and read back ${candidates.size} indexes and layouts. Recovered ${recovered.length} missing profiles from master data.`)
} else if (action === '--sync') {
  const readCurrent = async ([key, bytes]) => {
    const meta = await cloud(query(objectURL(key), { fields: 'generation' })).catch(error => {
      if (error.status === 404) return null
      throw error
    })
    const previous = meta && await cloud(query(objectURL(key), { alt: 'media', ifGenerationMatch: meta.generation }), { binary: true })
    return { key, bytes, generation: meta?.generation ?? '0', previous }
  }
  const active = await mapLimit([...candidates], 8, readCurrent)
  const layouts = active.filter(item => item.key.endsWith('/source-layout.json'))
  const fresh = entries.filter(move => move.proof !== 'existing-canonical')
  const scope = new Set(entries.map(move => move.from))
  const newPaths = new Set(fresh.map(move => move.from))
  const oldPaths = new Map()
  for (const item of layouts) {
    if (!item.previous) throw new Error('Incremental publishing requires an active canonical layout for every world')
    const previous = JSON.parse(Buffer.from(item.previous))
    const next = JSON.parse(item.bytes)
    assertMoveInventory(previous.moves)
    if (previous.kind !== next.kind || previous.schemaVersion !== next.schemaVersion || previous.world !== next.world) {
      throw new Error('The live art layout changed')
    }
    for (const move of previous.moves) oldPaths.set(move.from, move)
    const merged = new Map(previous.moves.map(move => [move.from, move]))
    for (const move of next.moves) {
      const prior = merged.get(move.from)
      if (prior && (prior.to !== move.to || prior.sha256 !== move.sha256 || prior.bytes !== move.bytes)) {
        throw new Error('A proposed album changes an existing canonical object')
      }
      merged.set(move.from, move)
    }
    next.moves = [...merged.values()]
    const pending = new Set(previous.pending ?? [])
    next.pending = next.moves.map(move => move.from).filter(path => pending.has(path) || newPaths.has(path))
    if (!next.pending.length) delete next.pending
    assertMoveInventory(next.moves)
    item.bytes = Buffer.from(JSON.stringify(next) + '\n')
  }
  for (const move of entries) {
    if (move.proof !== 'existing-canonical') continue
    const prior = oldPaths.get(move.from)
    if (!prior || prior.to !== move.to || prior.sha256 !== move.sha256 || prior.bytes !== move.bytes) {
      throw new Error('The incremental proof no longer matches the live source layout')
    }
  }
  const legacyKeys = partialBaseArt ? [] : [...oldPaths.values()].map(move => move.to.split('/').slice(0, -2).join('/') + '/index.json')
  const baseRoles = ['uma', 'human', 'elf', 'devil', 'angel']
  const directBaseKeys = [...worlds.keys()].flatMap(world =>
    baseRoles.map(role => 'character-art/' + world + '/' + role + '/base-art/index.json'))
  const currentOnly = new Set([...legacyKeys, ...directBaseKeys]
    .filter(key => !candidates.has(key) && (!baseArtWorld || baseArtAlbum(key))))
  const emptyAlbum = Buffer.from(JSON.stringify({ schemaVersion: 1, kind: 'uma-art-catalog', assets: [] }) + '\n')
  const priorOnly = await mapLimit([...currentOnly].map(key => [key, emptyAlbum]), 8, readCurrent)
  const catalogs = [...active.filter(item => !item.key.endsWith('/source-layout.json')), ...priorOnly.filter(item => item.previous)]
  const directFiles = []
  for (const item of catalogs) {
    const world = item.key.split('/')[1]
    if (!item.previous || !item.key.endsWith('/base-art/index.json') || !retirements.has(world)) continue
    const before = JSON.parse(Buffer.from(item.previous)), after = JSON.parse(item.bytes)
    if (before.schemaVersion !== 1 || before.kind !== 'uma-art-catalog' || !Array.isArray(before.assets)) {
      throw new Error('The existing Base Art album is invalid')
    }
    const identity = asset => asset.actorId + '/' + asset.path.split('/').at(-1).replace(/\.[a-f0-9]{16}\.(?:png|webp)$/, '')
    const updated = new Set(after.assets.map(identity))
    const prefix = item.key.slice(0, -'index.json'.length) + 'images/'
    const carried = before.assets.filter(asset => {
      const key = 'character-art/' + asset.path
      if (!official.has(asset.actorId) || isRetiredArt(retirements.get(world), 'base-art', asset.sha256, key) ||
          updated.has(identity(asset))) return false
      const pin = asset.directApproval
      if (!pin) return partialBaseArt
      const name = key.startsWith(prefix) ? key.slice(prefix.length) : ''
      if (!/^[a-z0-9-]+\.[a-f0-9]{16}\.png$/.test(name) || !/^[a-f0-9]{64}$/.test(asset.sha256) ||
          name.split('.')[1] !== asset.sha256.slice(0, 16) || !/^\d+$/.test(pin.generation) ||
          !/^[a-zA-Z0-9+/]{22}==$/.test(pin.md5Hash) || !Number.isSafeInteger(asset.bytes) || asset.bytes < 1) {
        throw new Error('A direct official Base Art approval has an invalid canonical pin')
      }
      directFiles.push({ key, asset, pin })
      return true
    })
    after.assets = [...carried, ...after.assets]
    item.bytes = Buffer.from(JSON.stringify(after) + '\n')
  }
  await mapLimit(directFiles, 18, async ({ key, asset, pin }) => {
    const live = await cloud(query(objectURL(key), { fields: 'generation,md5Hash,size' }))
    if (live.generation !== pin.generation || live.md5Hash !== pin.md5Hash || Number(live.size) !== asset.bytes) {
      throw new Error('A directly approved official Base Art object no longer matches its pin')
    }
  })
  for (const item of [...layouts, ...catalogs]) {
    if (!item.previous || hash(item.previous) !== hash(item.bytes)) {
      item.generation = await writeCandidate(item.key, item.bytes, item.generation) ?? item.generation
    }
  }
  await mapLimit(fresh, 16, moveObject)
  for (const item of layouts) {
    const next = JSON.parse(item.bytes)
    const pending = next.pending?.filter(path => !scope.has(path))
    if (pending?.length !== next.pending?.length) {
      if (pending?.length) next.pending = pending
      else delete next.pending
      await writeCandidate(item.key, Buffer.from(JSON.stringify(next) + '\n'), item.generation)
    }
  }
  console.log(`Synchronized ${catalogs.length} shared albums. Moved ${fresh.length} new approved files.`)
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
