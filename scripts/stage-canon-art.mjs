import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { parseArgs } from 'node:util'
import { bucketURL, cloudClient, mapLimit, query } from './storage/cloud.mjs'
import { SOURCE_BOARD_IDS } from './ranker/source-plan.mjs'

const worlds = ['uma-farm', 'uma-quest', 'uma-cyberpunk']
const categories = ['base-art', 'expressions', 'splash-art', 'sprites', 'duos', 'weapons']
const bucket = 'uma-platform-content'
const hash = /^[a-f0-9]{64}$/
const soul = /^soul-[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/
const sourceFolder = /^[a-z0-9-]+$/
const oldPicture = /^(?:[a-z0-9][a-z0-9-]*\.([a-f0-9]{16})|([a-f0-9]{64}))\.(png|webp)$/
const no = /(?:^|\/)(?:private|owner-private|owner-only|private-variants|private-art-outbox|art-private|secrets)(?:\/|$)|\.private\./i
const encode = value => Buffer.from(JSON.stringify(value) + '\n')
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const parse = bytes => JSON.parse(Buffer.from(bytes))
const object = path => bucketURL(bucket) + '/o/' + encodeURIComponent(path)

function fromPlacement(canon, plan) {
  if (canon.albums?.sourceRevision !== plan.rankerCanon?.revision) throw new Error('The pinned placement has a different Ranker revision.')
  const names = new Map(canon.souls.map(({ id, displayName }) => [id, displayName]))
  const slots = new Map(canon.placements.map(pick => [[pick.group, 'T' + pick.tier, pick.slot].join('/'), pick.soulId]))
  const table = new Map()
  for (const [index, board] of SOURCE_BOARD_IDS.entries()) {
    const group = canon.albums.groups[index]
    const roster = plan.rankerCanon.franchiseRankings.find(row => row.id === board)
    if (!/^group-[1-5]$/.test(group) || !roster || names.size !== 200 || slots.size !== 200) throw new Error('Missing canon placements.')
    const rows = roster.tiers.filter(tier => /^T[1-4]$/.test(tier.tier)).flatMap(tier =>
      tier.slots.map(slot => [slot.pick, slots.get([group, tier.tier, slot.spot].join('/'))]))
    const identities = new Set()
    const map = new Map(rows.map(([pick, id]) => {
      if (!pick?.identity || !soul.test(id) || !names.has(id) || identities.has(id)) throw new Error('An album does not have a unique soul.')
      identities.add(id)
      return [pick.identity, { id, name: names.get(id), oldName: pick.name }]
    }))
    if (map.size !== 40) throw new Error('Incomplete official art board.')
    table.set(board, { group, map })
  }
  return table
}

function pinnedPath(world, category, asset) {
  if (typeof asset.path !== 'string' || no.test(asset.path) || !hash.test(asset.sha256)) throw new Error('An art catalog has an invalid media pin.')
  const [base, folder, section, images, filename, ...extra] = asset.path.split('/')
  const match = oldPicture.exec(filename ?? '')
  if (base !== world || !sourceFolder.test(folder) || section !== category || images !== 'images' || extra.length ||
      !(match?.[1] === asset.sha256.slice(0, 16) || match?.[2] === asset.sha256) ||
      ![asset.bytes, asset.width, asset.height].every(n => Number.isSafeInteger(n) && n > 0)) {
    throw new Error('An art catalog has an invalid media route.')
  }
  return { oldKey: 'character-art/' + asset.path, extension: match[3] }
}

function converted(world, category, group, old, actors) {
  const seen = new Set(), count = new Map()
  const labels = { 'base-art': 'Base Art', expressions: 'Expression', 'splash-art': 'Splash Art',
    sprites: 'Sprite', duos: 'Duo', weapons: 'Weapon' }
  return old.assets.flatMap(raw => {
    const actor = actors.get(raw.actorId)
    if (!actor) return []
    const { oldKey, extension } = pinnedPath(world, category, raw)
    const title = typeof raw.title === 'string' ? raw.title.split(actor.oldName).join(actor.name).split(raw.actorId).join(actor.id) : ''
    const path = [world, group, actor.id, category, raw.sha256 + '.' + extension].join('/')
    if (!title) throw new Error('An approved art piece has no title.')
    const slot = [actor.id, title, raw.sha256].join('/')
    if (seen.has(slot)) return []
    seen.add(slot)
    const outfit = category === 'base-art' ?
      (/\b(?:pilot suit|evangelion)\b/i.test(title) ? 'pilot suit' :
        /\bship operating\b/i.test(title) ? 'ship operating' :
          /\bvillager\b/i.test(title) ? 'villager' :
            /\bfarm[- ]work\b/i.test(title) ? 'farm work' : /\bspring\b/i.test(title) ? 'spring' : undefined) : undefined
    const number = (count.get(actor.id) ?? 0) + 1
    count.set(actor.id, number)
    return [{ oldKey, key: 'character-art/' + path, asset: {
      actorId: actor.id, name: actor.name, title: labels[category] + ' ' + number, path, ...(outfit && { outfit }),
      sha256: raw.sha256, bytes: raw.bytes, width: raw.width, height: raw.height,
    } }]
  })
}

async function main() {
  const { values } = parseArgs({ options: { apply: { type: 'boolean' }, 'copy-only': { type: 'boolean' }, binding: { type: 'string' } } })
  const cloud = cloudClient()
  const metadata = key => cloud(query(object(key), { fields: 'generation,size,md5Hash' })).catch(error => {
    if (error.status === 404) return null
    throw error
  })
  const read = async key => {
    const meta = await metadata(key)
    if (!meta) return null
    const bytes = Buffer.from(await cloud(query(object(key), { alt: 'media', ifGenerationMatch: meta.generation }), { binary: true }))
    return { key, meta, bytes, data: parse(bytes) }
  }
  const canonKey = 'ranker/neutral-roster/editions-v2.json'
  const bound = await read(canonKey)
  if (!bound) throw new Error('The published canon roster binding is missing.')
  const canon = values.binding ? parse(await readFile(values.binding)) : bound.data
  if (canon.rosterRevision !== bound.data.rosterRevision || canon.placementRevision !== bound.data.placementRevision ||
      sha(encode(canon.placements)) !== sha(encode(bound.data.placements))) throw new Error('The binding changed before staging.')
  const plan = await read('ranker/plan.json')
  if (!plan) throw new Error('The approved Ranker plan is missing.')
  const table = fromPlacement(canon, plan.data)
  const inputs = [bound, plan]
  const jobs = worlds.flatMap(world => boards.flatMap(board => categories.map(category => ({ world, board, category }))))
  const staged = await mapLimit(jobs, 12, async ({ world, board, category }) => {
    const { group, map } = table.get(board)
    const old = await read(['character-art', world, board, category, 'board-index.json'].join('/'))
    if (old) {
      if (old.data.kind !== 'uma-franchise-art-catalog' || old.data.world !== world || old.data.board !== board ||
          old.data.category !== category || old.data.rankerRevision !== canon.albums.sourceRevision || !Array.isArray(old.data.assets)) {
        throw new Error('An approved art index disagrees with the pinned Ranker placement.')
      }
      inputs.push(old)
    }
    const copies = old ? converted(world, category, group, old.data, map) : []
    return { key: ['character-art', world, group, category, 'board-index.json'].join('/'),
      data: { schemaVersion: 1, kind: 'canon-art-catalog', world, group, category, rosterRevision: canon.rosterRevision,
        placementRevision: canon.placementRevision, assets: copies.map(row => row.asset) }, copies }
  })
  const copy = [...new Map(staged.flatMap(group => group.copies).map(row => [row.key, row])).values()]
  for (const world of worlds) {
    const base = staged.filter(({ data }) => data.world === world && data.category === 'base-art')
    if (new Set(base.flatMap(result => result.data.assets).map(asset => asset.actorId)).size !== 200) {
      throw new Error('The published Base Art indexes do not cover all 200 souls in ' + world + '.')
    }
  }
  console.log(JSON.stringify({ stage: 'planned', indexes: staged.length, approvedReferences: staged.reduce((n, item) => n + item.copies.length, 0), copiedObjects: copy.length, approvedBytes: copy.reduce((total, row) => total + row.asset.bytes, 0) }))
  if (!values.apply && !values['copy-only']) return
  let moved = 0
  await mapLimit(copy, 24, async row => {
    const [old, existing] = await Promise.all([metadata(row.oldKey), metadata(row.key)])
    if (!old || Number(old.size) !== row.asset.bytes || !old.md5Hash) throw new Error('An approved source object changed.')
    if (existing) {
      if (existing.size !== old.size || existing.md5Hash !== old.md5Hash) throw new Error('A canon art object differs from its approved source.')
      return
    }
    let result, rewriteToken
    do {
      result = await cloud(query(object(row.oldKey) + '/rewriteTo/b/' + bucket + '/o/' + encodeURIComponent(row.key),
        { ifSourceGenerationMatch: old.generation, ifGenerationMatch: '0', ...(rewriteToken ? { rewriteToken } : {}) }), { method: 'POST' })
      rewriteToken = result.rewriteToken
    } while (!result.done)
    if (result.resource.size !== old.size || result.resource.md5Hash !== old.md5Hash) throw new Error('A canon art copy changed its bytes.')
    if (++moved % 500 === 0) console.log(JSON.stringify({ stage: 'copies', moved }))
  })
  if (values['copy-only']) {
    console.log(JSON.stringify({ stage: 'verified-objects', assets: copy.length, uploaded: moved }))
    return
  }
  await mapLimit(inputs, 12, async input => {
    if ((await metadata(input.key))?.generation !== input.meta.generation) throw new Error('The pinned inputs changed during the art copy.')
  })
  await mapLimit(staged, 12, async ({ key, data }) => {
    const bytes = encode(data)
    const before = await read(key)
    if (!before?.bytes.equals(bytes)) {
      await cloud(query('https://storage.googleapis.com/upload/storage/v1/b/' + bucket + '/o',
        { uploadType: 'media', name: key, ifGenerationMatch: before?.meta.generation ?? '0' }),
      { method: 'POST', body: bytes, contentType: 'application/json' })
    }
    if (!(await read(key))?.bytes.equals(bytes)) throw new Error('A canon art board did not read back.')
  })
  console.log(JSON.stringify({ stage: 'verified', indexes: staged.length, assets: copy.length, uploaded: moved }))
}

await main().catch(error => {
  console.error(error.status ? 'Cloud art operation failed with HTTP ' + error.status + '.' : error.message)
  process.exitCode = 1
})
