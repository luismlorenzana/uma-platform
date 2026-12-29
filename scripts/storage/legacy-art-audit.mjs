import { mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { dirname, posix, resolve, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { bucketURL, cloudClient, mapLimit, query } from './cloud.mjs'

const libraryBucket = 'uma-platform-content'
const worlds = ['uma-farm', 'uma-quest', 'uma-cyberpunk']
const categories = ['base-art', 'expressions', 'splash-art', 'sprites', 'duos', 'weapons']
const legacyBuckets = new Set(['uma-farm-content', 'uma-quest-content', libraryBucket])
const blocked = /(?:ranker|owner-private|owner-only|private-variants|private-art-outbox|art-private|\.private\.)/i
const picture = /\.(?:png|webp|jpe?g|avif|gif|svg)$/i
const manifest = /(?:index|manifest|catalog)(?:[-.][a-z0-9_-]+)?\.json$/i
const digest = /^[a-f0-9]{64}$/
const derivations = new Set(['crop', 'resize', 'recolour', 'recolor'])
const normal = (name) => typeof name === 'string' && !blocked.test(name) && !name.startsWith('/') && !name.includes('\\') &&
  !name.split('/').some((part) => part === '.' || part === '..')
const fingerprint = (object) => object?.md5Hash && object.crc32c && Number(object.size) > 0
  ? [object.size, object.md5Hash, object.crc32c].join('/') : undefined
const filenameHash = (name) => posix.basename(name).match(/(?:^|[.-])([a-f0-9]{64})(?=[.-]|$)/)?.[1]
const objectURL = (bucket, path) => bucketURL(bucket) + '/o/' + encodeURIComponent(path)

/** Name-only walks skip reserved directories before asking for any object metadata. */
async function list(cloud, bucket, root, versions = false) {
  const objects = [], pending = [root]
  async function folder(prefix) {
    let pageToken
    do {
      const page = await cloud(query(bucketURL(bucket) + '/o', {
        prefix, delimiter: '/', ...(versions && { versions: 'true' }),
        maxResults: '1000', fields: 'nextPageToken,prefixes,items(name,generation)',
        ...(pageToken && { pageToken }),
      }))
      pending.push(...(page.prefixes ?? []).filter((name) => normal(name) && name.startsWith(prefix) && name !== prefix))
      objects.push(...(page.items ?? []).filter(({ name }) => normal(name) && name.startsWith(prefix)))
      pageToken = page.nextPageToken
    } while (pageToken)
  }
  while (pending.length) await mapLimit(pending.splice(0, 48), 12, folder)
  return objects
}

async function metadata(cloud, bucket, name, generation) {
  if (!normal(name)) throw new Error('An art path is outside the approved audit scope.')
  try {
    return await cloud(query(objectURL(bucket, name), {
      fields: 'generation,size,md5Hash,crc32c,metadata',
      ...(generation && { generation }),
    }))
  } catch (error) {
    if (error.status !== 404) throw error
    return null
  }
}

async function readManifest(cloud, bucket, name, generation) {
  const meta = await metadata(cloud, bucket, name, generation)
  if (!meta || Number(meta.size) > 8 * 1024 * 1024) return undefined
  const body = await cloud(query(objectURL(bucket, name), {
    alt: 'media', generation: meta.generation, ifGenerationMatch: meta.generation,
  }), { binary: true })
  return JSON.parse(Buffer.from(body).toString('utf8'))
}

function rows(document) {
  return [document?.assets, document?.files, document?.art?.files].flatMap((field) =>
    Array.isArray(field) ? field : Object.values(field ?? {}))
}

function appendLibrary(index, { path, sha256, bytes }, kind) {
  if (!normal(path) || !digest.test(sha256) || !picture.test(path) || !Number.isSafeInteger(Number(bytes)) || Number(bytes) <= 0) return
  let name = path
  if (!path.startsWith(kind + '/')) name = kind + '/' + path
  if (!new RegExp('^' + kind + '/uma-(?:farm|quest|cyberpunk)/').test(name)) return
  const entry = { name, sha256, bytes: Number(bytes) }
  const existing = index.get(sha256) ?? []
  if (!existing.some((item) => item.name === name)) index.set(sha256, [...existing, entry])
}

async function readLibrary(cloud) {
  const catalogNames = worlds.flatMap((world) => categories.flatMap((category) =>
    Array.from({ length: 5 }, (_, i) => `character-art/${world}/group-${i + 1}/${category}/board-index.json`)))
  const sources = await Promise.all(worlds.map((world) => list(cloud, libraryBucket, `enemy-art/${world}/`)))
  catalogNames.push(...sources.flat().map(({ name }) => name).filter((name) => /\/(?:board-index|index)\.json$/.test(name)))
  const index = new Map()
  await mapLimit(catalogNames, 24, async (name) => {
    const document = await readManifest(cloud, libraryBucket, name)
    if (!document) return
    for (const entry of rows(document)) appendLibrary(index, entry, name.split('/')[0])
  })
  await mapLimit(worlds, 5, async (world) => {
    const layout = await readManifest(cloud, libraryBucket, `character-art/${world}/source-layout.json`)
    for (const { to, sha256, bytes } of layout?.moves ?? []) appendLibrary(index, { path: to, sha256, bytes }, 'character-art')
  })
  if (!index.size) throw new Error('No approved published artwork was indexed.')
  return index
}

function bindings(documents, names) {
  const result = new Map()
  for (const { name, document } of documents) for (const row of rows(document)) {
    if (!normal(row?.path) || !digest.test(row.sha256)) continue
    const found = [row.path, posix.join(posix.dirname(name), row.path)].find((path) => names.has(path))
    if (!found) continue
    const old = result.get(found)
    if (old && old.sha256 !== row.sha256) {
      result.set(found, {}) // Conflicting manifests are insufficient evidence.
      continue
    }
    result.set(found, { sha256: row.sha256, sourceSha256: row.sourceSha256, transform: row.transform })
  }
  return result
}

/** Every historical generation of an object must have proof before the path is safe to remove. */
export function classifyArtPath(versions, exactCopies, derivation) {
  const proof = versions.map((version) => {
    const key = fingerprint(version)
    if (key && exactCopies.has(key)) return { kind: 'copies', library: exactCopies.get(key) }
    if (derivation?.library?.name && version?.metadata?.sha256 === derivation.sha256 && derivations.has(derivation.transform)) {
      return { kind: 'derived', library: derivation.library }
    }
    return null
  })
  if (!proof.length || proof.some((item) => !item)) return { kind: 'unmatched', library: [] }
  return { kind: proof.some(({ kind }) => kind === 'derived') ? 'derived' : 'copies', library: proof.map(({ library }) => library) }
}

/** Read only published indices, regular legacy manifests, and object metadata. */
export async function auditLegacyArt(cloud, legacy) {
  const protectedPrefixes = /^(?:release|character-art|enemy-art|canon|uma-story|archive|neutral-roster)(?:\/|$)/
  if (!Array.isArray(legacy) || !legacy.length || legacy.some((target) =>
    !Array.isArray(target) || target.length !== 2 || !legacyBuckets.has(target[0]) ||
    !normal(target[1]) || !target[1].endsWith('/') || protectedPrefixes.test(target[1]))) {
    throw new Error('Provide legacy prefixes as [bucket, folder/] pairs.')
  }
  const library = await readLibrary(cloud)
  const pinned = new Map()
  const libraryMeta = (name) => {
    if (!pinned.has(name)) pinned.set(name, metadata(cloud, libraryBucket, name))
    return pinned.get(name)
  }
  const prepare = async (sha256) => (await Promise.all((library.get(sha256) ?? []).map(async (record) => {
    const meta = await libraryMeta(record.name)
    return meta && Number(meta.size) === record.bytes
      ? { name: record.name, generation: meta.generation, size: meta.size, md5Hash: meta.md5Hash, crc32c: meta.crc32c }
      : undefined
  }))).filter(Boolean)

  const reports = await mapLimit(legacy, 3, async ([bucket, prefix]) => {
    const objects = await list(cloud, bucket, prefix, true)
    const pictures = new Map()
    for (const { name, generation } of objects) if (picture.test(name)) {
      const versions = pictures.get(name) ?? []
      versions.push(generation)
      pictures.set(name, versions)
    }
    const documents = await mapLimit(objects.filter(({ name }) => manifest.test(posix.basename(name))), 8, async ({ name, generation }) => {
      const document = await readManifest(cloud, bucket, name, generation)
      return { name, document }
    })
    const declared = bindings(documents, pictures)
    const reported = await mapLimit([...pictures], 32, async ([name, generations]) => {
      const manifest = declared.get(name)
      const namedHash = filenameHash(name)
      const sha = namedHash ?? manifest?.sha256
      const unproven = { name, generations, kind: 'unmatched', library: [] }
      if (!sha || (namedHash && manifest?.sha256 && namedHash !== manifest.sha256) ||
          (!library.has(sha) && !library.has(manifest?.sourceSha256))) return unproven
      const witnesses = await prepare(sha)
      const byFingerprint = new Map(witnesses.filter(fingerprint).map((object) => [fingerprint(object), object]))
      const source = derivations.has(manifest?.transform) && manifest.sha256 === sha &&
        (await prepare(manifest.sourceSha256))[0]
      if (!byFingerprint.size && !source) return unproven
      const versions = await mapLimit(generations, 4, (generation) => metadata(cloud, bucket, name, generation))
      const proof = classifyArtPath(versions, byFingerprint, source && {
        sha256: sha, transform: manifest.transform, library: source,
      })
      return { name, generations, ...proof }
    })
    const counts = { copies: 0, derived: 0, unmatched: 0 }
    for (const { kind } of reported) counts[kind]++
    return { bucket, prefix, counts, pictures: reported }
  })
  return { libraryBucket, indexedHashes: library.size, reports }
}

async function main() {
  process.env.CLOUDSDK_ACTIVE_CONFIG_NAME = 'default'
  process.env.CLOUDSDK_CORE_PROJECT = 'uma-rpg'
  const input = process.argv[2]
  if (!input || process.argv.length !== 3) throw new TypeError('Expected the legacy target list.')
  const legacy = JSON.parse(readFileSync(input, 'utf8'))
  const report = await auditLegacyArt(cloudClient(), legacy)
  const repo = realpathSync(fileURLToPath(new URL('../../', import.meta.url)))
  const output = resolve(repo, '.cache', 'legacy-art-audit', new Date().toISOString().replaceAll(':', '-') + '.json')
  mkdirSync(dirname(output), { recursive: true })
  if (!realpathSync(dirname(output)).startsWith(resolve(repo, '.cache') + sep)) {
    throw new Error('The audit report directory must remain inside the ignored Platform cache.')
  }
  writeFileSync(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' })
  console.log(JSON.stringify({
    output, indexedHashes: report.indexedHashes,
    totals: report.reports.map(({ bucket, prefix, counts }) => ({ bucket, prefix, ...counts })),
  }, null, 2))
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main().catch((error) => {
    console.error(error.status ? 'Cloud art audit failed with HTTP ' + error.status + '.' : 'Legacy art audit failed: ' + error.name)
    process.exitCode = 1
  })
}
