import { createHash } from 'node:crypto'
import { mkdir, readFile, realpath, rename, stat, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { parseArgs } from 'node:util'
import { bucketURL, cloudClient, mapLimit, query } from '../storage/cloud.mjs'

const { values } = parseArgs({ options: { ranker: { type: 'string' }, stage: { type: 'boolean' }, cache: { type: 'boolean' }, retire: { type: 'boolean' } } })
const cloud = cloudClient(), quest = 'uma-quest-content', platform = 'uma-platform-content'
const oldPath = 'wardrobe/index.json', canonPath = 'wardrobe/canon-index.json'
const archivePath = 'ranker/archive/retired-game-releases/uma-quest/' + oldPath
const boards = ['uma', 'gen', 'hsr', 'wuwa', 'zzz']
const slots = ['spring', 'summer', 'fall', 'winter', 'sleepwear', 'swimwear', 'work-outfit', 'night-ball', 'knight-armor', 'knight-armor-arcane-wings']
const soul = /^soul-[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/
const legacyArt = /^uma-quest\/(?:uma|gen|hsr|wuwa|zzz|human|elf|devil|angel)\/base-art\/images\/[a-z0-9-]+\.([a-f0-9]{16})\.(png|webp)$/
const reserved = /private|owner-only|personal-studio/i
const hash = (kind, body, encoding) => createHash(kind).update(body).digest(encoding)
const key = (bucket, path) => bucketURL(bucket) + '/o/' + encodeURIComponent(path)
async function metadata(bucket, path) {
  return cloud(query(key(bucket, path), { fields: 'generation,md5Hash,size' })).catch(error => {
    if (error.status === 404) return null
    throw error
  })
}
async function load(bucket, path) {
  const pin = await metadata(bucket, path)
  if (!pin) return null
  const body = Buffer.from(await cloud(query(key(bucket, path), { alt: 'media', ifGenerationMatch: pin.generation }), { binary: true }))
  if (body.length !== Number(pin.size) || hash('md5', body, 'base64') !== pin.md5Hash) throw new Error('The Quest wardrobe input changed.')
  return { pin, body }
}
async function store(bucket, path, bytes) {
  const prior = await load(bucket, path)
  if (prior) {
    if (!prior.body.equals(bytes)) throw new Error('The existing Quest wardrobe document differs.')
    return
  }
  await cloud(query('https://storage.googleapis.com/upload/storage/v1/b/' + bucket + '/o',
    { uploadType: 'media', name: path, ifGenerationMatch: '0' }), { method: 'POST', body: bytes, headers: { 'Content-Type': 'application/json' } })
  if (!(await load(bucket, path))?.body.equals(bytes)) throw new Error('The Quest wardrobe document did not verify.')
}

function convert(previous, canon, plan) {
  if (previous.kind !== 'quest-wardrobe' || previous.schema !== 1 || previous.actors.length !== 200 ||
      previous.rankerRevision !== canon.albums.sourceRevision || previous.rankerRevision !== plan.rankerCanon.revision) {
    throw new Error('The approved Quest wardrobe does not match the pinned Ranker selection.')
  }
  const placed = new Map(canon.placements.map(row => [[row.group, 'T' + row.tier, row.slot].join('/'), row.soulId]))
  const names = new Map(canon.souls.map(row => [row.id, row.displayName]))
  const actors = new Map()
  for (const [offset, board] of boards.entries()) {
    const group = canon.albums.groups[offset]
    for (const tier of plan.rankerCanon.franchiseRankings.find(row => row.id === board).tiers.filter(row => /^T[1-4]$/.test(row.tier))) {
      for (const slot of tier.slots) {
        const newId = placed.get([group, tier.tier, slot.spot].join('/'))
        if (!soul.test(newId) || !names.has(newId) || actors.has(slot.pick.identity)) throw new Error('Quest wardrobe placement is ambiguous.')
        actors.set(slot.pick.identity, { id: newId, name: names.get(newId), board: group })
      }
    }
  }
  const media = new Set(), people = new Set()
  const rows = previous.actors.map(row => {
    const actor = actors.get(row.id)
    if (!actor || people.has(actor.id) || Object.keys(row.looks).length !== slots.length) {
      throw new Error('A Quest wardrobe is outside the official soul roster.')
    }
    people.add(actor.id)
    const looks = Object.fromEntries(slots.map(slot => {
      const { path, sha256, bytes, width, height } = row.looks[slot]
      const match = legacyArt.exec(path)
      if (!/^[a-f0-9]{64}$/.test(sha256) || match?.[1] !== sha256.slice(0, 16) || reserved.test(path) || media.has(sha256) ||
          ![bytes, width, height].every(value => Number.isSafeInteger(value) && value > 0)) throw new Error('An approved Quest wardrobe pin is invalid.')
      media.add(sha256)
      return [slot, { path: 'concord-art/files/' + sha256 + '.' + match[2], sha256, bytes, width, height }]
    }))
    return { ...actor, looks }
  })
  return { schema: 2, kind: 'quest-wardrobe', rosterRevision: canon.rosterRevision, actors: rows }
}

async function main() {
  const root = await realpath(values.ranker)
  const cache = await realpath(join(root, 'game-releases', 'uma-quest'))
  const read = async path => JSON.parse(await readFile(join(root, path), 'utf8'))
  const [source, canon, plan] = await Promise.all([load(quest, oldPath), read('neutral-roster/editions-v2.json'), read('plan.json')])
  const previous = source ?? await load(platform, archivePath)
  if (!previous) throw new Error('The approved Quest wardrobe handoff is unavailable.')
  const catalog = convert(JSON.parse(previous.body), canon, plan)
  const encoded = Buffer.from(JSON.stringify(catalog) + '\n')
  if (values.retire) {
    if (!(await load(quest, canonPath))?.body.equals(encoded)) throw new Error('The canon Quest wardrobe is not installed.')
    if (source) {
      await store(platform, archivePath, source.body)
      await cloud(query(key(quest, oldPath), { ifGenerationMatch: source.pin.generation }), { method: 'DELETE' })
    }
    console.log(JSON.stringify({ actors: catalog.actors.length, archived: Boolean(source) }))
    return
  }
  const images = catalog.actors.flatMap(actor => Object.values(actor.looks))
  const dir = join(cache, 'concord-art', 'files')
  if (values.cache) {
    await mkdir(dir, { recursive: true })
    if (await realpath(dir) !== dir) throw new Error('The Quest media cache is redirected.')
  }
  let verified = 0
  await mapLimit(images, 20, async part => {
    const pin = await metadata(quest, part.path)
    if (!pin?.md5Hash || Number(pin.size) !== part.bytes) throw new Error('An approved Quest wardrobe object is missing or changed.')
    if (values.cache) {
      const destination = join(cache, part.path)
      const cached = await stat(destination).catch(error => { if (error.code !== 'ENOENT') throw error })
      if (cached && (await realpath(destination) !== destination || !cached.isFile() || cached.size !== part.bytes)) {
        throw new Error('An existing Quest media cache does not match the approved pin.')
      }
      if (!cached || hash('sha256', await readFile(destination), 'hex') !== part.sha256) {
        const bytes = Buffer.from(await cloud(query(key(quest, part.path), { alt: 'media', ifGenerationMatch: pin.generation }), { binary: true }))
        if (bytes.length !== part.bytes || hash('sha256', bytes, 'hex') !== part.sha256) throw new Error('A cached Quest wardrobe image differs.')
        const temp = destination + '.native-' + process.pid
        await writeFile(temp, bytes, { flag: 'wx' })
        await rename(temp, destination)
      }
    }
    verified++
    if (verified % 250 === 0) console.log(JSON.stringify({ verified, cachedLocally: Boolean(values.cache) }))
  })
  if (values.stage) await store(quest, canonPath, encoded)
  if (values.cache) {
    const destination = join(cache, canonPath)
    await mkdir(dirname(destination), { recursive: true })
    if (await realpath(dirname(destination)) !== dirname(destination)) throw new Error('The Quest index cache is redirected.')
    await writeFile(destination, encoded, { flag: 'wx' }).catch(async error => {
      if (error.code !== 'EEXIST' || !(await readFile(destination)).equals(encoded)) throw error
    })
  }
  console.log(JSON.stringify({ actors: catalog.actors.length, verified, staged: Boolean(values.stage), cached: Boolean(values.cache) }))
}

await main().catch(error => {
  console.error(error.status ? 'Quest wardrobe operation failed with HTTP ' + error.status + '.' :
    error.code ? 'Quest wardrobe operation failed (' + error.code + ').' : error.message)
  process.exitCode = 1
})
