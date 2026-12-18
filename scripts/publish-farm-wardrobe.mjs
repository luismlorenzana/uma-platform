import { createHash } from 'node:crypto'
import { readFile, realpath, writeFile } from 'node:fs/promises'
import { isAbsolute, relative, resolve, sep } from 'node:path'
import { bucketURL, cloudClient, listObjects, mapLimit, query } from './storage/cloud.mjs'

const reserved = /(?:^|[\\/.])(?:private|owner-private|owner-only|private-variants|private-art-outbox|art-private|secrets)(?:[\\/.]|$)/i
const media = /^characters\/[a-z0-9]+(?:-[a-z0-9]+)*\/BASE(?:0[1-9]|10)-[a-z-]+\/(?:base|splash)\.[a-f0-9]{16}\.png$/
const eligibleSource = /^character-art\/uma-farm\/uma\/(?:base-art|splash-art)\/images\/[a-z0-9-]+\.[a-f0-9]{16}\.png$/
const hash = (data, algorithm = 'sha256', encoding = 'hex') => createHash(algorithm).update(data).digest(encoding)

const [selection, mode, ...options] = process.argv.slice(2)
const baseEdition = options[0]?.match(/^--from=([a-f0-9]{64})$/)?.[1]
if (!selection || !['--apply', '--dry-run'].includes(mode) ||
    options.length > 1 || (options.length && !baseEdition)) {
  throw new Error('Supply the staged Farm wardrobe folder and --dry-run or --apply, with an optional --from=<published digest>.')
}
const root = await realpath(selection)
if (reserved.test(root) || !root.split(/[\\/]/).includes('content')) throw new Error('Use ordinary ignored Farm content.')
async function stagedFile(path) {
  const physical = await realpath(resolve(root, path)), inside = relative(root, physical)
  if (reserved.test(physical) || !inside || isAbsolute(inside) || inside === '..' || inside.startsWith('..' + sep)) {
    throw new Error('A staged file left the ordinary Farm wardrobe.')
  }
  return physical
}
const indexBytes = await readFile(await stagedFile('wardrobe.json'))
const catalog = JSON.parse(indexBytes)
if (catalog.kind !== 'farm-wardrobe' || catalog.schemaVersion !== 1 || !Array.isArray(catalog.actors) ||
    !Array.isArray(catalog.illustratedOutfits)) throw new Error('Expected an approved Farm wardrobe catalog.')
const editionAssets = catalog => catalog.actors.flatMap(actor => actor.outfits.flatMap(look => [look.base, ...(look.splash ? [look.splash] : [])]))
const assets = editionAssets(catalog)
const id = hash(indexBytes)
const prefix = 'character-art/uma-farm/wardrobe-releases/' + id + '/'
const bucket = 'uma-platform-content'
const cloud = cloudClient()
const at = path => bucketURL(bucket) + '/o/' + encodeURIComponent(path)
const upload = (key, bytes, contentType) => cloud(query('https://storage.googleapis.com/upload/storage/v1/b/' + bucket + '/o', {
  name:key, uploadType:'media', ifGenerationMatch:'0',
}), { method:'POST', body:bytes, contentType })
const layout = JSON.parse(Buffer.from(await cloud(query(at('character-art/uma-farm/source-layout.json'), {alt:'media'}), {binary:true})))
const originals = Map.groupBy(layout.moves.filter(move => eligibleSource.test(move.to)), move => move.sha256)
const prior = new Map((await listObjects(cloud,bucket,{prefix})).map(object => [object.name,object]))
const sourceMetadata = new Map((mode === '--apply' ? (await Promise.all(['base-art','splash-art'].map(folder =>
  listObjects(cloud,bucket,{prefix:'character-art/uma-farm/uma/'+folder+'/images/'})))).flat() : []).map(object => [object.name,object]))
const previousPrefix = baseEdition ? 'character-art/uma-farm/wardrobe-releases/' + baseEdition + '/' : undefined
let previousAssets = new Map(), previousMetadata = new Map()
if (previousPrefix) {
  if (baseEdition === id) throw new Error('The Farm wardrobe copy source must be an earlier edition.')
  const previousBytes = await cloud(query(at(previousPrefix + 'wardrobe.json'), {alt:'media'}), {binary:true})
  const previous = JSON.parse(Buffer.from(previousBytes))
  if (hash(previousBytes) !== baseEdition || previous.kind !== 'farm-wardrobe' || previous.schemaVersion !== 1) {
    throw new Error('The earlier Farm wardrobe catalog does not match its published digest.')
  }
  previousAssets = new Map(editionAssets(previous).map(asset => [asset.path, asset]))
  previousMetadata = new Map((await listObjects(cloud,bucket,{prefix:previousPrefix})).map(object => [object.name,object]))
}
const seen = new Set()
for (const asset of assets) {
  if (!media.test(asset.path) || seen.has(asset.path) || !/^[a-f0-9]{64}$/.test(asset.sha256) ||
      !asset.path.endsWith('.' + asset.sha256.slice(0,16) + '.png')) {
    throw new Error('A staged PNG is outside the standard Farm wardrobe layout.')
  }
  seen.add(asset.path)
}
const totals = { checked:0, retained:0, copied:0, uploaded:0, pending:0 }
const expected = new Map()
function same(meta, size, md5) {
  return meta && Number(meta.size) === size && meta.md5Hash === md5
}
async function copy(source, original, target) {
  let rewriteToken
  do {
    const call = await cloud(query(at(source) + '/rewriteTo/b/' + bucket + '/o/' + encodeURIComponent(target), {
      ifSourceGenerationMatch:original.generation, ifGenerationMatch:'0', ...(rewriteToken ? {rewriteToken} : {}),
    }), {method:'POST'})
    rewriteToken = call.done ? undefined : call.rewriteToken
    if (!call.done && !rewriteToken) throw new Error('Cloud Storage did not finish the wardrobe object copy.')
  } while (rewriteToken)
}

await mapLimit(assets, 20, async asset => {
  let bytes
  const readApproved = async () => {
    const png = await readFile(await stagedFile(asset.path))
    if (hash(png) !== asset.sha256) throw new Error('A staged Farm PNG changed since approval.')
    return png
  }
  const hasStageChecksum = Number.isSafeInteger(asset.bytes) && asset.bytes > 0 &&
    /^[A-Za-z0-9+/]{22}==$/.test(asset.md5)
  const previousAsset = previousAssets.get(asset.path)
  const previousKey = previousPrefix + asset.path
  const previousObject = previousMetadata.get(previousKey)
  const reusePrevious = hasStageChecksum && previousAsset?.sha256 === asset.sha256 &&
    previousAsset.bytes === asset.bytes && previousAsset.md5 === asset.md5
  if (reusePrevious && !same(previousObject,asset.bytes,asset.md5)) {
    throw new Error('A PNG in the earlier Farm wardrobe differs from its published checksum.')
  }
  if ((mode === '--dry-run' && !reusePrevious) || !hasStageChecksum) bytes = await readApproved()
  const size = bytes?.length ?? asset.bytes
  const md5 = bytes ? hash(bytes, 'md5', 'base64') : asset.md5
  if (hasStageChecksum && (asset.bytes !== size || asset.md5 !== md5)) throw new Error('The Farm wardrobe image has a different staging checksum.')
  const target = prefix + asset.path, existing = prior.get(target)
  expected.set(target, { size, md5 })
  if (existing && !same(existing,size,md5)) throw new Error('An existing Farm wardrobe object differs from its approved file.')
  if (existing) totals.retained++
  else if (mode === '--dry-run') totals.pending++
  else if (reusePrevious) {
    await copy(previousKey,previousObject,target)
    totals.copied++
  } else {
    let reused = false
    for (const candidate of originals.get(asset.sha256) ?? []) {
      const found = sourceMetadata.get(candidate.to)
      if (!same(found,size,md5)) continue
      await copy(candidate.to,found,target)
      reused = true
      break
    }
    if (reused) totals.copied++
    else {
      bytes ??= await readApproved()
      if (bytes.length !== size || hash(bytes, 'md5', 'base64') !== md5) throw new Error('The Farm wardrobe image has a different staging checksum.')
      await upload(target,bytes,'image/png')
      totals.uploaded++
    }
  }
  if (++totals.checked % 250 === 0) console.log(JSON.stringify(totals))
})
const missing = catalog.actors.reduce((sum, actor) => sum + actor.outfits.filter(look =>
  catalog.illustratedOutfits.includes(look.outfit) && !look.splash).length, 0)
if (mode === '--apply') {
  const published = new Map((await listObjects(cloud,bucket,{prefix})).map(object => [object.name,object]))
  for (const [path, file] of expected) {
    const actual = published.get(path)
    if (!actual || Number(actual.size) !== file.size || actual.md5Hash !== file.md5) {
      throw new Error('A published Farm wardrobe image failed readback.')
    }
  }
  const name = prefix + 'wardrobe.json'
  await upload(name,indexBytes,'application/json').catch(error => { if(error.status !== 412) throw error })
  const final = await cloud(query(at(name),{alt:'media'}),{binary:true})
  if (hash(final) !== id) throw new Error('Farm wardrobe catalog failed readback.')
}
const receipt = { id, catalog:prefix+'wardrobe.json', mode, ...(baseEdition ? { baseEdition } : {}), missing, ...totals }
await writeFile(resolve(root,mode==='--apply'?'publication.json':'publication-dry-run.json'),JSON.stringify(receipt,null,2)+'\n')
console.log(JSON.stringify(receipt))
