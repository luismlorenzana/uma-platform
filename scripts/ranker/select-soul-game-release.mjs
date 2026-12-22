import { createHash } from 'node:crypto'
import { readFile, readdir } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { bucketURL, cloudClient, mapLimit, query } from '../storage/cloud.mjs'

const worlds = {
  'uma-farm': { bucket: 'uma-farm-content', prefix: '', selector: 'lanternwell/release.json', base: 'lanternwell',
    policy: ['lanternwell/derived-visuals.json'] },
  'uma-quest': { bucket: 'uma-quest-content', prefix: '', selector: 'elarion/canon/index.json', base: 'elarion', policy: [] },
  'uma-cyberpunk': { bucket: 'uma-platform-content', prefix: 'campaign/cyberpunk/', selector: 'edition/selected.json', base: 'edition',
    policy: ['campaign/base-art.json', 'campaign/derived-media.json'] },
}
const pathShape = /^(?:lanternwell\/(?:book\.[a-f0-9]{64}\.json|release\.json|derived-visuals\.json|canon-roster-v2\.json)|elarion\/(?:canon\/index\.json|releases\/[a-z][a-z0-9-]{0,63}\.[a-f0-9]{64}\.json|files\/(?:presentation|campaign)\.[a-f0-9]{64}\.json|canon-roster-v2\.json)|edition\/(?:selected\.json|releases\/[a-z][a-z0-9-]{0,63}\.json|files\/pack\.[a-f0-9]{64}\.json|canon-roster-v2\.json)|campaign\/(?:files\/pack\.[a-f0-9]{64}\.json|base-art\.json|derived-media\.json))$/
const questArt = /^elarion\/art\/[a-z][a-z0-9-]{0,63}\.([a-f0-9]{64})\.(png|webp|json)$/
const reserved = /(?:owner-private|owner-only|private-variants|private-art-outbox|art-private|\.private\.)/i
const sha = b => createHash('sha256').update(b).digest('hex')
const parse = b => JSON.parse(b.toString('utf8'))

async function documents(base, path = '') {
  const contents = await readdir(join(base, path), { withFileTypes: true })
  const groups = await Promise.all(contents.filter(entry => !reserved.test(entry.name) && !entry.name.startsWith('.')).map(async entry => {
    const key = path ? path + '/' + entry.name : entry.name
    if (entry.isDirectory()) return documents(base, key)
    if (!entry.isFile() || !pathShape.test(key)) return []
    return [{ key, bytes: await readFile(join(base, key)) }]
  }))
  return groups.flat()
}

function activePin(world, bytes) {
  if (world === 'uma-cyberpunk') return sha(bytes)
  const body = parse(bytes)
  return world === 'uma-farm' ? body.release : body.selected.manifest.sha256
}

async function publish(world, stage, apply, stageOnly) {
  const settings = worlds[world]
  const { prefix, bucket, selector, base, policy } = settings
  const root = join(stage, world), cloud = cloudClient()
  const keyURL = name => bucketURL(bucket) + '/o/' + encodeURIComponent(prefix + name)
  const manifest = parse(await readFile(join(root, 'cutover.json')))
  const files = new Map((await documents(root)).map(file => [file.key, file.bytes]))
  const selected = files.get(selector), binding = files.get(base + '/canon-roster-v2.json')
  if (!selected || !binding || manifest.world !== world || activePin(world, selected) !== manifest.release ||
      parse(binding).editions[world].release !== manifest.release) throw new Error('The staged release and canon roster disagree.')
  const meta = key => cloud(query(keyURL(key), { fields: 'generation,size,md5Hash' })).catch(error => {
    if (error.status === 404) return null
    throw error
  })
  const read = async key => {
    const m = await meta(key)
    return m && { ...m, bytes: Buffer.from(await cloud(query(keyURL(key), { alt: 'media', ifGenerationMatch: m.generation }), { binary: true })) }
  }
  const old = await read(selector)
  if (!old || ![manifest.previous, manifest.release].includes(activePin(world, old.bytes))) {
    throw new Error('The selected game release changed since the canon candidate was staged.')
  }

  function checkedPin(file) {
    const bytes = files.get(file?.path)
    if (!bytes || bytes.length !== file.bytes || sha(bytes) !== file.sha256) throw new Error('A staged game document failed its pin.')
    return parse(bytes)
  }
  if (world === 'uma-farm') {
    const value = parse(selected)
    checkedPin({ path: 'lanternwell/book.' + value.release + '.json', ...value, sha256: value.release })
  } else if (world === 'uma-quest') {
    const outer = checkedPin(parse(selected).selected.manifest)
    checkedPin(checkedPin(outer.story.manifest).campaign)
    checkedPin(outer.presentation)
  } else {
    for (const page of parse(selected).pages) checkedPin(page)
    checkedPin(parse(files.get('campaign/base-art.json')))
  }
  const media = manifest.media
  if (!Array.isArray(media) || world !== 'uma-quest' && media.length) throw new Error('Unexpected media copy scope.')
  for (const pin of media) {
    if (questArt.exec(pin.before)?.[1] !== pin.sha256 || questArt.exec(pin.after)?.[1] !== pin.sha256 ||
        !pin.after.startsWith('elarion/art/asset.') || reserved.test(pin.before)) throw new Error('Invalid published media copy pin.')
  }
  console.log(JSON.stringify({ world, stage: 'verified-candidate', immutableAndSelectorDocuments: files.size,
    approvedCopies: media.length, requestedSelection: apply }))
  if (!apply && !stageOnly) return

  async function copy(pin) {
    if (pin.before === pin.after) return
    const [source, exists] = await Promise.all([meta(pin.before), meta(pin.after)])
    if (!source || Number(source.size) !== pin.bytes || !source.md5Hash) throw new Error('An approved Quest image is missing or changed.')
    if (exists) {
      if (exists.md5Hash !== source.md5Hash || exists.size !== source.size) throw new Error('A canon copy has different media bytes.')
      return
    }
    let result, rewriteToken
    do {
      result = await cloud(query(keyURL(pin.before) + '/rewriteTo/b/' + bucket + '/o/' + encodeURIComponent(prefix + pin.after),
        { ifSourceGenerationMatch: source.generation, ifGenerationMatch: '0', ...(rewriteToken && { rewriteToken }) }), { method: 'POST' })
      rewriteToken = result.rewriteToken
    } while (!result.done)
    if (result.resource.md5Hash !== source.md5Hash || result.resource.size !== source.size) throw new Error('A Quest copy changed its bytes.')
  }

  const updating = new Map((await Promise.all([...policy, base + '/canon-roster-v2.json'].filter(key => files.has(key)).map(async key => [key, await read(key)]))))
  async function write(key, bytes, expected) {
    const prior = await read(key)
    if (prior?.bytes.equals(bytes)) return
    if ((prior?.generation ?? '0') !== expected) throw new Error('A selected game document changed before publication.')
    await cloud(query('https://storage.googleapis.com/upload/storage/v1/b/' + bucket + '/o',
      { uploadType: 'media', name: prefix + key, ifGenerationMatch: expected }),
    { method: 'POST', contentType: 'application/json', body: bytes })
    if (!(await read(key))?.bytes.equals(bytes)) throw new Error('A published game document did not read back.')
  }
  await mapLimit(media, 16, copy)
  await mapLimit([...files].filter(([key]) => key !== selector && !updating.has(key)), 12,
    ([key, bytes]) => write(key, bytes, '0'))
  if (stageOnly) {
    console.log(JSON.stringify({ world, stage: 'staged-immutable-content', originalsUnselected: true }))
    return
  }
  if ((await meta(selector)).generation !== old.generation) throw new Error('The current release changed during staging.')
  for (const [key, old] of updating) await write(key, files.get(key), old?.generation ?? '0')
  await write(selector, selected, old.generation)
  console.log(JSON.stringify({ world, stage: 'selected', release: manifest.release, verified: true }))
}

const { values } = parseArgs({ options: { stage: { type: 'string' }, game: { type: 'string' }, apply: { type: 'boolean' }, 'stage-only': { type: 'boolean' } } })
if (!values.stage || !Object.hasOwn(worlds, values.game ?? '')) {
  throw new Error('Supply the Ranker staging directory and one game.')
}
await publish(values.game, resolve(values.stage), values.apply, values['stage-only']).catch(error => {
  console.error(error.status ? 'Content cloud request failed with HTTP ' + error.status + '.' : error.message)
  process.exitCode = 1
})
