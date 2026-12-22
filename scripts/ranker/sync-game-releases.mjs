import { createHash } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { bucketURL, cloudClient, listObjects, mapLimit, query } from '../storage/cloud.mjs'

const games = {
  'uma-farm': { bucket: 'uma-farm-content', prefix: '', selector: 'lanternwell/release.json' },
  'uma-quest': { bucket: 'uma-quest-content', prefix: '', selector: 'elarion/canon/index.json' },
  'uma-cyberpunk': { bucket: 'uma-platform-content', prefix: 'campaign/cyberpunk/', selector: 'edition/selected.json' },
}
const hash = /^[a-f0-9]{64}$/
const archiveFarm = /^lanternwell\/book\.([a-f0-9]{64})\.json$/
const manifestQuest = /^elarion\/releases\/[a-z][a-z0-9-]{0,63}\.([a-f0-9]{64})\.json$/
const descriptorQuest = /^elarion\/files\/(?:campaign|presentation)\.([a-f0-9]{64})\.json$/
const artQuest = /^elarion\/art\/[a-z][a-z0-9-]{0,63}\.([a-f0-9]{64})\.(?:json|png|webp)$/
const archiveCyber = /^edition\/releases\/[a-z0-9][a-z0-9-]{0,63}\.json$/
const pageCyber = /^edition\/files\/pack\.([a-f0-9]{64})\.json$/
const artCyber = /^edition\/art\/([a-f0-9]{64})\.png$/
const scopeCyber = /^campaign\/media\/scope\.([a-f0-9]{64})\.json$/
const campaignMedia = /^campaign\/files\/pack\.([a-f0-9]{64})\.(?:json|png|webp)$/
const reserved = /(?:owner-private|owner-only|private-variants|private-art-outbox|art-private|\.private\.)/
const digest = (bytes, type = 'sha256', encoding = 'hex') => createHash(type).update(bytes).digest(encoding)
const parse = bytes => JSON.parse(bytes.toString('utf8'))
const defaultRoot = fileURLToPath(new URL('../..', import.meta.url))

function matches(bytes, pin) {
  return Boolean(bytes && (!pin.bytes || bytes.length === pin.bytes) &&
    (!pin.sha256 || digest(bytes) === pin.sha256) &&
    (!pin.md5Hash || digest(bytes, 'md5', 'base64') === pin.md5Hash))
}

function approvedPin(pin, allowed) {
  const match = typeof pin?.path === 'string' && !reserved.test(pin.path) && allowed.exec(pin.path)
  if (!match || !hash.test(pin.sha256) || match[1] && match[1] !== pin.sha256 ||
      !Number.isSafeInteger(pin.bytes) || pin.bytes < 1) throw new Error('An approved content pin has an invalid path or checksum.')
  return pin
}

async function put(path, bytes) {
  await mkdir(dirname(path), { recursive: true })
  const temporary = path + '.' + process.pid + '.partial'
  await writeFile(temporary, bytes, { flag: 'wx' })
  await rename(temporary, path)
}

function snapshot(world, root, cloud) {
  const { bucket, prefix } = games[world]
  const files = new Map()
  const expected = new Map()
  const fetchObject = async (path, generation) => Buffer.from(await cloud(query(bucketURL(bucket) + '/o/' +
    encodeURIComponent(prefix + path), { alt: 'media', ...(generation && { generation }) }), { binary: true }))
  const fetchPinned = pin => {
    if (reserved.test(pin.path)) throw new Error('Unexpected content path.')
    const previous = expected.get(pin.path)
    if (previous && ((pin.sha256 && previous.sha256 && pin.sha256 !== previous.sha256) ||
        (pin.bytes && previous.bytes && pin.bytes !== previous.bytes))) throw new Error('An object has competing release pins.')
    expected.set(pin.path, pin)
    if (!files.has(pin.path)) files.set(pin.path, (async () => {
      const local = join(root, pin.path)
      const installed = await readFile(local).catch(error => { if (error.code !== 'ENOENT') throw error })
      if ((pin.sha256 || pin.md5Hash) && matches(installed, pin)) return installed
      const bytes = await fetchObject(pin.path, pin.generation)
      if (!matches(bytes, pin)) throw new Error('A release object failed its checksum.')
      if (installed && !installed.equals(bytes)) throw new Error('A locally cached immutable object differs.')
      if (!installed) await put(local, bytes)
      return bytes
    })())
    return files.get(pin.path)
  }
  const listed = async (path, pattern) => (await listObjects(cloud, bucket, { prefix: prefix + path }))
    .map(row => ({ path: row.name.slice(prefix.length), generation: row.generation, bytes: Number(row.size), md5Hash: row.md5Hash }))
    .filter(row => pattern.test(row.path) && !reserved.test(row.path))
  const policy = async (path, target = path) => {
    const bytes = await fetchObject(path).catch(error => {
      if (error.status !== 404) throw error
      return null
    })
    if (!bytes) return null
    const value = parse(bytes)
    await put(join(root, target), bytes)
    return value
  }
  return { fetchObject, fetchPinned, listed, policy, files }
}

function uniquePins(items) {
  const pins = new Map()
  for (const row of items) {
    const first = pins.get(row.path)
    if (first && (first.sha256 !== row.sha256 || first.bytes !== row.bytes)) throw new Error('An asset has competing pins.')
    pins.set(row.path, row)
  }
  return [...pins.values()]
}

async function mirrorArt(source, active, archives) {
  const required = new Set(active.map(row => row.path))
  let unlistedArchiveAssets = 0
  await mapLimit(uniquePins([...active, ...archives]), 12, async pin => {
    await source.fetchPinned(pin).catch(error => {
      if (error.status !== 404 || required.has(pin.path)) throw error
      unlistedArchiveAssets++
    })
  })
  return { assets: uniquePins([...active, ...archives]).length - unlistedArchiveAssets, unlistedArchiveAssets }
}

async function farmPack(source, selected) {
  if (selected.kind !== 'accepted' || !hash.test(selected.release)) throw new Error('Farm has no accepted release.')
  const active = { path: 'lanternwell/book.' + selected.release + '.json', bytes: selected.bytes, sha256: selected.release }
  const archive = await source.listed('lanternwell/book.', archiveFarm)
  const books = await mapLimit([active, ...archive.filter(row => row.path !== active.path)
    .map(row => ({ ...row, sha256: archiveFarm.exec(row.path)[1] }))], 6, async pin => parse(await source.fetchPinned(pin)))
  const media = book => Object.values(book.campaign?.presentation?.assets ?? {}).map(asset => {
    if (!hash.test(asset.sha256) || !Number.isSafeInteger(asset.bytes) || asset.bytes < 1) throw new Error('Invalid Farm media pin.')
    return { ...asset, path: 'lanternwell/asset.' + asset.sha256 + '.webp' }
  })
  const summary = await mirrorArt(source, media(books[0]), books.slice(1).flatMap(media))
  await Promise.all([source.policy('lanternwell/derived-visuals.json'),
    source.policy('standard/splash-retirement.json', 'lanternwell/splash-retirement.json')])
  return { archives: archive.length, ...summary, release: selected.release }
}

async function questPack(source, selected) {
  const active = approvedPin(selected.selected?.manifest, manifestQuest)
  const archive = await source.listed('elarion/releases/', manifestQuest)
  const manifests = await mapLimit([active, ...archive.filter(row => row.path !== active.path)
    .map(row => ({ ...row, sha256: manifestQuest.exec(row.path)[1] }))], 8, async pin => parse(await source.fetchPinned(pin)))
  const pins = manifests.flatMap(manifest => [manifest.campaign, manifest.presentation].filter(Boolean))
    .map(pin => approvedPin(pin, descriptorQuest))
  const values = await mapLimit(uniquePins(pins), 8, async pin => parse(await source.fetchPinned(pin)))
  const media = []
  const findArt = value => {
    if (Array.isArray(value)) return value.forEach(findArt)
    if (!value || typeof value !== 'object') return
    if (typeof value.path === 'string' && value.path.startsWith('elarion/art/')) media.push(approvedPin(value, artQuest))
    else Object.values(value).forEach(findArt)
  }
  values.forEach(findArt)
  await mapLimit(uniquePins(media), 10, source.fetchPinned)
  return { archives: archive.length, assets: uniquePins(media).length, release: active.sha256 }
}

async function cyberPack(source, selected, activeBytes) {
  if (selected.frame || !Array.isArray(selected.pages)) throw new Error('Cyberpunk has no accepted edition.')
  const archive = await source.listed('edition/releases/', archiveCyber)
  const manifests = await mapLimit(archive, 8, async pin => parse(await source.fetchPinned(pin)))
  const pages = [selected, ...manifests].flatMap(manifest => manifest.pages).map(pin => approvedPin(pin, pageCyber))
  await mapLimit(uniquePins(pages), 10, source.fetchPinned)
  const media = manifest => (manifest.art ?? []).map(pin => approvedPin(pin, artCyber))
  const summary = await mirrorArt(source, media(selected), manifests.flatMap(media))
  const [selector, derived, scopes] = await Promise.all([source.policy('campaign/base-art.json'),
    source.policy('campaign/derived-media.json'), source.policy('campaign/archive-media.json')])
  const choices = Object.values(scopes?.archives ?? {}).map(pin => approvedPin(pin, scopeCyber))
  const mediaScopes = await mapLimit(uniquePins(choices), 7, async pin => parse(await source.fetchPinned(pin)))
  const bases = [selector, derived?.base, ...mediaScopes.map(scope => scope.base)].filter(Boolean)
    .map(pin => approvedPin(pin, campaignMedia))
  const baseArt = new Map(await mapLimit(uniquePins(bases), 7, async pin => [pin.path, parse(await source.fetchPinned(pin))]))
  const basePins = base => base.actors.flatMap(row => Object.values(row.outfits)).map(pin => approvedPin(pin, campaignMedia))
  const release = digest(activeBytes)
  const activeScope = mediaScopes.find(scope => scope.archive.sha256 === release)
  const activeBasePaths = new Set([selector?.path, derived?.base?.path, activeScope?.base?.path].filter(Boolean))
  const currentReplacements = [...activeBasePaths].flatMap(path => basePins(baseArt.get(path)))
  const archivedReplacements = [...baseArt.values()].flatMap(basePins)
  const replacementSummary = await mirrorArt(source, currentReplacements, archivedReplacements)
  return { archives: archive.length, ...summary, replacementAssets: replacementSummary.assets,
    unlistedArchiveReplacements: replacementSummary.unlistedArchiveAssets, release }
}

export async function syncGame(world, root, cloud) {
  const { selector } = games[world]
  const destination = join(root, world)
  const source = snapshot(world, destination, cloud)
  const selectedBytes = await source.fetchObject(selector)
  const selected = parse(selectedBytes)
  const summary = world === 'uma-farm' ? await farmPack(source, selected)
    : world === 'uma-quest' ? await questPack(source, selected) : await cyberPack(source, selected, selectedBytes)
  const bindingPath = selector.split('/')[0] + '/canon-roster-v2.json'
  const binding = await source.fetchObject(bindingPath)
  const canon = parse(binding)
  if (canon.schemaVersion !== 1 || canon.editions?.[world]?.release !== summary.release || canon.souls?.length !== 200) {
    throw new Error('The active edition and its canon roster binding disagree.')
  }
  if (!(await source.fetchObject(selector)).equals(selectedBytes) || !(await source.fetchObject(bindingPath)).equals(binding)) {
    throw new Error('The cloud edition changed while it was being synced. The local selector still points to its previous release.')
  }
  await put(join(destination, bindingPath), binding)
  await put(join(destination, selector), selectedBytes)
  return { game: world, ...summary, files: source.files.size + 2 }
}

async function main() {
  const { values } = parseArgs({ options: { root: { type: 'string' }, game: { type: 'string' } } })
  const platform = resolve(values.root ?? defaultRoot)
  const manifest = parse(await readFile(join(platform, 'package.json')))
  if (manifest.name !== 'uma-platform') throw new Error('The cache must be under an Uma Platform checkout.')
  const names = values.game ? [values.game] : Object.keys(games)
  if (names.some(name => !Object.hasOwn(games, name))) throw new Error('Use uma-farm, uma-quest or uma-cyberpunk.')
  const cloud = cloudClient()
  const root = join(platform, 'content/authoring/ranker/game-releases')
  const results = await Promise.allSettled(names.map(world => syncGame(world, root, cloud)))
  for (const [index, result] of results.entries()) {
    if (result.status === 'fulfilled') console.log(JSON.stringify(result.value))
    else {
      console.error(names[index] + ': ' + result.reason.message)
      process.exitCode = 1
    }
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main().catch(error => { console.error(error.message); process.exitCode = 1 })
}
