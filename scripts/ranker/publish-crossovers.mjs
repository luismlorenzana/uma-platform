// Verify and publish the three crossover catalogs to the existing private Ranker pack.
import { createHash } from 'node:crypto'
import { lstat, readFile, realpath } from 'node:fs/promises'
import { join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { IMPORT_PREFIX, parseEnemyCatalog, parseEnemyImport, parseSourceRarities } from '@uma-platform/tiers'
import { bucketURL, cloudClient, listObjects, mapLimit, query } from '../storage/cloud.mjs'

const franchises = ['granblue', 'arknights', 'priconne']
const apply = process.argv.includes('--apply')
if (process.argv.slice(2).some(arg => arg !== '--apply')) throw new Error('Usage: pnpm ranker:push-crossovers [--apply]')
const content = resolve(process.env.UMA_CONTENT_DIR ?? fileURLToPath(new URL('../../content/', import.meta.url)))
const mirror = await realpath(join(content, 'authoring/ranker'))
const md5 = bytes => createHash('md5').update(bytes).digest('base64')
const shortHash = bytes => createHash('sha256').update(bytes).digest('hex').slice(0, 8)

async function source(relativePath) {
  const path = join(mirror, relativePath)
  if (relative(path, await realpath(path)) || !(await lstat(path)).isFile()) throw new Error('The Ranker source file is redirected.')
  return readFile(path)
}

const bucket = process.env.CONTENT_BUCKET ?? 'uma-platform-content'
const cloud = cloudClient()
const object = path => bucketURL(bucket) + '/o/' + encodeURIComponent('ranker/' + path)
const metadata = path => cloud(query(object(path), { fields: 'generation,size,md5Hash' })).catch(error => {
  if (error.status === 404) return null
  throw error
})
const download = (path, generation) => cloud(query(object(path), { alt: 'media', ifGenerationMatch: generation }), { binary: true })
async function upload(path, bytes, generation, contentType) {
  const endpoint = 'https://storage.googleapis.com/upload/storage/v1/b/' + encodeURIComponent(bucket) + '/o'
  try {
    await cloud(query(endpoint, { uploadType: 'media', name: 'ranker/' + path, ifGenerationMatch: generation }),
      { method: 'POST', body: bytes, contentType })
  } catch (error) {
    if (error.status !== 412) throw error
  }
  const installed = await metadata(path)
  if (installed?.md5Hash !== md5(bytes) || Number(installed.size) !== bytes.length) {
    throw new Error('The hosted Ranker object does not match the released content.')
  }
}

const writes = await Promise.all(franchises.map(async franchise => {
  const path = 'imports/' + franchise + '.json'
  const raw = await source(path)
  const catalog = parseEnemyImport(JSON.parse(raw.toString('utf8')))
  const roster = JSON.parse((await source('source-rosters/' + franchise + '.json')).toString('utf8'))
  const ids = new Set(roster.units.filter(unit => unit.gender === 'female' && unit.evidence?.trim())
    .map(unit => IMPORT_PREFIX[franchise] + unit.key))
  if (catalog.franchise !== franchise || !catalog.units.length ||
      catalog.units.length !== ids.size || ids.size !== roster.units.length ||
      catalog.units.some(unit => !ids.has(unit.id) || !unit.images.face || !unit.images.art)) {
    throw new Error('The crossover catalog must match its verified women-only source roster.')
  }
  const [current, assets] = await Promise.all([
    metadata(path), listObjects(cloud, bucket, { prefix: 'ranker/assets/enemies/' + IMPORT_PREFIX[franchise] }),
  ])
  if (current) {
    const previous = parseEnemyImport(JSON.parse(Buffer.from(await download(path, current.generation)).toString('utf8')))
    const incoming = new Set(catalog.units.map(unit => unit.id))
    if (previous.franchise !== franchise || previous.units.some(unit => !incoming.has(unit.id))) {
      throw new Error('A released identity is missing from the new catalog.')
    }
  }
  const hosted = new Map(assets.map(asset => [asset.name.substring('ranker/'.length), asset]))
  const files = await mapLimit([...new Set(catalog.units.flatMap(unit => Object.values(unit.images)))], 16, async image => {
    const bytes = await source(image)
    const prior = hosted.get(image)
    if (bytes.toString('ascii', 8, 12) !== 'WEBP' || !image.endsWith('.' + shortHash(bytes) + '.webp') ||
        (prior && (prior.md5Hash !== md5(bytes) || Number(prior.size) !== bytes.length))) {
      throw new Error('A hash-addressed crossover image failed validation.')
    }
    return { path: image, bytes, ready: Boolean(prior) }
  })
  return { franchise, path, raw, catalog, current, files }
}))

const rarityPath = 'catalog/source-rarities.json'
const rarityRelease = await source(rarityPath).then(async raw => {
  const rarities = parseSourceRarities(JSON.parse(raw.toString('utf8')))
  const [ships, suits, current] = await Promise.all([
    source('catalog/enemies.json').then(bytes => parseEnemyCatalog(JSON.parse(bytes.toString('utf8')))),
    source('imports/hi3.json').then(bytes => parseEnemyImport(JSON.parse(bytes.toString('utf8')))),
    metadata(rarityPath),
  ])
  const ids = new Set([
    ...ships.units.filter(unit => unit.franchise === 'azurlane').map(unit => unit.id),
    ...suits.units.map(unit => unit.id),
    ...writes.flatMap(({ catalog }) => catalog.units.map(unit => unit.id)),
  ])
  if (!rarities.size || [...rarities.keys()].some(id => !ids.has(id))) {
    throw new Error('Source rarity entries must belong to installed crossover candidates.')
  }
  return { raw, current, size: rarities.size }
}, error => {
  if (error.code !== 'ENOENT') throw error
  return null
})

const imageWrites = writes.flatMap(({ files }) => files.filter(file => !file.ready))
if (apply) {
  await mapLimit(imageWrites, 16, ({ path, bytes }) => upload(path, bytes, '0', 'image/webp'))
  for (const entry of writes) {
    if (entry.current?.md5Hash !== md5(entry.raw)) {
      await upload(entry.path, entry.raw, entry.current?.generation ?? '0', 'application/json')
    }
  }
  if (rarityRelease && rarityRelease.current?.md5Hash !== md5(rarityRelease.raw)) {
    await upload(rarityPath, rarityRelease.raw, rarityRelease.current?.generation ?? '0', 'application/json')
  }
}
console.log(JSON.stringify({ apply, images: imageWrites.length, rarities: rarityRelease?.size ?? 0, catalogs: writes.map(({ franchise, catalog, files }) => ({
  franchise, candidates: catalog.units.length, images: files.length,
})) }))
