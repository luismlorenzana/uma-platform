import { createHash } from 'node:crypto'
import { realpathSync } from 'node:fs'
import { readFile, mkdir, rename, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { reviewInitialRoster } from './initial-roster.mjs'
import { GROUPS, neutralRosterExport } from './neutral-roster.mjs'
import { bucketURL, cloudClient, query } from '../storage/cloud.mjs'

export const neutralCutoverObject = 'ranker/neutral-roster/editions-v2.json'
const bucket = 'uma-platform-content'
const sourceRevisions = { ranker: 1664, parties: 575, roster: 2, placement: 1 }
const worlds = ['uma-farm', 'uma-quest', 'uma-cyberpunk']
const equalSet = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort())
const place = ({ group, tier, slot }) => `${group}/${tier}/${slot}`
const fail = message => { throw new Error(message) }
const json = value => Buffer.from(JSON.stringify(value, null, 2) + '\n')

/** Join at the installed editorial positions. This process never opens the stored identity registry. */
export function buildCutover(legacy, feed, books) {
  if (legacy?.rankerCanon?.revision !== sourceRevisions.ranker || legacy?.partyCasts?.cyberpunk?.revision !== sourceRevisions.parties ||
      feed?.rosterRevision !== sourceRevisions.roster || feed?.placementRevision !== sourceRevisions.placement) {
    fail('The positional cutover needs the exact original Ranker and canon revisions.')
  }
  const neutral = neutralRosterExport({ schemaVersion: 1, revision: feed.rosterRevision, souls: feed.souls },
    { schemaVersion: 1, revision: feed.placementRevision, rosterRevision: feed.rosterRevision, slots: feed.placements })
  const { actors, boards, references, partyCast, links } = reviewInitialRoster(legacy, books)
  const placementBySoul = new Map(neutral.placements.map(row => [row.soulId, row]))
  const neutralParties = new Map(feed.parties.map(party => [party.number, party]))
  // The canon party seats are in neutral group order. Test all group orderings
  // against every published party and every member's existing tier and slot.
  function orderings(items) {
    if (items.length === 0) return [[]]
    return items.flatMap((item, index) => orderings(items.filter((_, i) => i !== index)).map(rest => [item, ...rest]))
  }
  const consistent = orderings(boards.map(board => board.id)).filter(order => partyCast.every(party => {
    const published = neutralParties.get(party.number)
    return published?.members.length === order.length && published.members.every((id, index) => {
      const slot = placementBySoul.get(id)
      const seat = Object.values(party.seats).find(seat => seat?.board === order[index])
      const actor = seat && actors.get(seat.identity)
      return slot?.group === GROUPS[index].id && actor && Number(actor.tier.slice(1)) === slot.tier && actor.spot === slot.slot
    })
  }))
  if (consistent.length !== 1) fail('The approved parties do not identify a unique positional group order.')
  const group = new Map(consistent[0].map((board, index) => [board, GROUPS[index].id]))
  const idsByPlace = new Map(neutral.placements.map(row => [place(row), row.soulId]))
  const byIdentity = new Map([...actors].map(([identity, row]) => [identity, idsByPlace.get(place({
    group: group.get(row.board), tier: Number(row.tier.slice(1)), slot: row.spot,
  }))]))
  if (byIdentity.size !== 200 || !equalSet(new Set(byIdentity.values()), new Set(neutral.souls.map(row => row.id)))) {
    fail('The official positions are not a complete one-to-one join.')
  }

  const resolve = reference => byIdentity.get(references.get(String(reference))) ?? fail('A book seat failed its positional identity check.')
  const checked = (raw, projected, readSeat) => {
    if (raw.length !== 40 || projected?.length !== 40) fail('A cast has the wrong party count.')
    const byNumber = new Map(projected.map(row => [row.number, row]))
    for (const party of raw) {
      const { ids, leader } = readSeat(party)
      const expected = byNumber.get(party.number)
      if (!expected || !equalSet(ids, expected.members) || leader !== expected.leader) {
        fail('An authored party or leader disagrees with the original placement snapshot.')
      }
    }
  }
  checked(partyCast, feed.parties, party => {
    const seats = Object.values(party.seats)
    return { ids: seats.map(seat => resolve(seat.identity)),
      leader: seats.find(seat => seat.leader) ? resolve(seats.find(seat => seat.leader).identity) : null }
  })
  const fromRefs = (members, leader) => ({ ids: members.map(resolve), leader: leader == null || leader === '' ? null : resolve(leader) })
  checked(books.farmTeams.teams, feed.gameCasts[worlds[0]], party => fromRefs(party.members, party.leader))
  checked(books.questParties.parties, feed.gameCasts[worlds[1]], party => fromRefs(Object.values(party.seats), party.leader))
  checked(books.cyberpunk.parties, feed.gameCasts[worlds[2]], party => fromRefs(party.members.map(row => row.id), party.leader))
  if (!equalSet(links.map(edge => resolve(edge.from) + '/' + resolve(edge.to)), feed.relationships.map(edge => edge.from + '/' + edge.to))) {
    fail('A directed relationship failed its positional check.')
  }

  return { neutral: { ...neutral, parties: feed.parties, gameCasts: feed.gameCasts, relationships: feed.relationships },
    resolve, actors, references, sourceBoards: legacy.rankerCanon.officialRoster,
    albums: { sourceRevision: sourceRevisions.ranker, groups: boards.map(board => group.get(board.id)) } }
}

const normalized = value => String(value ?? '').normalize('NFKD').replace(/\p{M}+/gu, '').toLowerCase()
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const gcsObject = (bucketName, key) => bucketURL(bucketName) + '/o/' + encodeURIComponent(key)

async function editions(cloud, cutover, books) {
  const { neutral, resolve, references, sourceBoards } = cutover
  const get = (name, key) => cloud(query(gcsObject(name, key), { alt: 'media' }))
  const raw = async (name, key) => Buffer.from(await cloud(query(gcsObject(name, key), { alt: 'media' }), { binary: true }))
  const parse = bytes => JSON.parse(bytes.toString('utf8'))
  const verified = async (name, file) => {
    const bytes = await raw(name, file.path)
    if (bytes.length !== file.bytes || sha(bytes) !== file.sha256) fail('An installed release changed during verification.')
    return parse(bytes)
  }
  const aliases = new Map()
  function remember(label, id) {
    const key = normalized(label)
    if (!key) return
    const previous = aliases.get(key)
    aliases.set(key, previous === undefined || previous === id ? id : null)
  }
  for (const board of sourceBoards) for (const tier of board.tiers) for (const { pick } of tier.slots) {
    remember(pick.name, resolve(pick.identity))
  }
  for (const row of [...books.farm.heroines, ...books.quest.heroines]) {
    const id = resolve(row.key)
    remember(row.name, id)
    remember(row.rankerName, id)
  }
  for (const party of books.cyberpunk.parties) for (const row of party.members) {
    const id = resolve(row.id)
    remember(row.storyName, id)
    remember(row.rankerName, id)
  }
  const identify = (key, label) => {
    if (references.has(String(key))) return resolve(key)
    const first = aliases.get(normalized(key)), second = aliases.get(normalized(label))
    if (first && second && first !== second) fail('An installed actor disagrees with its pinned positional identity.')
    return first ?? second ?? null
  }
  const [farm, quest, cyberpunk] = await Promise.all([
    (async () => {
      const name = 'uma-farm-content'
      const selected = await get(name, 'lanternwell/release.json')
      const bytes = await raw(name, 'lanternwell/book.' + selected.release + '.json')
      if (selected.kind !== 'accepted' || bytes.length !== selected.bytes || sha(bytes) !== selected.release) fail('Farm has an unverified accepted release.')
      const slots = parse(bytes).people.map(person => resolve(person.id))
      if (slots.length !== 200 || new Set(slots).size !== 200) fail('The installed Farm roster is not the 200-soul cast.')
      return { release: selected.release, slots }
    })(),
    (async () => {
      const name = 'uma-quest-content'
      const { selected } = await get(name, 'elarion/canon/index.json')
      let manifest = await verified(name, selected.manifest)
      if (!manifest.campaign) manifest = await verified(name, manifest.story.manifest)
      const active = await verified(name, manifest.campaign)
      const slots = Object.entries(active.actors).map(([id, actor]) => identify(id, actor.name))
      if (!slots.some(Boolean) || new Set(slots.filter(Boolean)).size !== slots.filter(Boolean).length) fail('The installed Quest roster could not be connected uniquely.')
      return { release: selected.manifest.sha256, slots }
    })(),
    (async () => {
      const prefix = 'campaign/cyberpunk/'
      const bytes = await raw(bucket, prefix + 'edition/selected.json')
      const selected = parse(bytes)
      if (selected.frame) fail('Cyberpunk has no selected authored edition.')
      let catalog
      for (const file of [...selected.pages].reverse()) {
        const page = await verified(bucket, { ...file, path: prefix + file.path })
        if (page['edition-catalog.json']) { catalog = page['edition-catalog.json']; break }
      }
      if (!catalog || catalog.parties.length !== 40) fail('The Cyberpunk 40-party catalog is unavailable.')
      const parties = catalog.parties.map(party => {
        const slots = party.seats.map(seat => identify(seat.id, seat.name))
        const expected = neutral.gameCasts['uma-cyberpunk'].find(row => row.number === party.number)
        if (!expected || !equalSet(expected.members, slots)) fail('An installed Cyberpunk party disagrees with the pinned canon cast.')
        return { number: party.number, slots }
      })
      return { release: sha(bytes), parties }
    })(),
  ])
  return { 'uma-farm': farm, 'uma-quest': quest, 'uma-cyberpunk': cyberpunk }

}

async function stage(destination, bytes) {
  await mkdir(dirname(destination), { recursive: true })
  const temp = destination + '.' + process.pid + '.tmp'
  await writeFile(temp, bytes, { flag: 'wx' })
  await rename(temp, destination)
}

async function main() {
  const { values } = parseArgs({ options: { 'story-content': { type: 'string' }, out: { type: 'string' }, publish: { type: 'boolean' } } })
  if (!values['story-content']) fail('Provide the current book registers directory.')
  const cloud = cloudClient()
  const object = key => bucketURL(bucket) + '/o/' + encodeURIComponent(key)
  const data = (key, generation) => cloud(query(object(key), { alt: 'media', ...(generation ? { generation } : {}) }))
  const metadata = key => cloud(query(object(key), { fields: 'generation,md5Hash,size' }))
  const source = 'ranker/plan.json'
  const generation = (await metadata(source)).generation
  const books = { farm: 'farm/book/registers/heroines.json', farmTeams: 'farm/book/registers/teams.json',
    quest: 'quest/book/registers/heroines.json', questParties: 'quest/book/registers/parties.json', cyberpunk: 'cyberpunk/book/registers/parties.json' }
  const [old, feed, ...bookData] = await Promise.all([data(source, generation), data('ranker/neutral-roster/v2.json'),
    ...Object.values(books).map(async path => JSON.parse((await readFile(join(values['story-content'], path), 'utf8')).replace(/^\uFEFF/, '')))])
  const bookInputs = Object.fromEntries(Object.keys(books).map((key, i) => [key, bookData[i]]))
  const cutover = buildCutover(old, feed, bookInputs)
  const result = { ...cutover.neutral, albums: cutover.albums, editions: await editions(cloud, cutover, bookInputs) }
  const bytes = json(result)
  if (values.publish) {
    const destinations = [
      [bucket, neutralCutoverObject, bytes],
      ['uma-farm-content', 'lanternwell/canon-roster-v2.json', 'uma-farm'],
      ['uma-quest-content', 'elarion/canon-roster-v2.json', 'uma-quest'],
      [bucket, 'campaign/cyberpunk/edition/canon-roster-v2.json', 'uma-cyberpunk'],
    ]
    for (const [name, key, data] of destinations) {
      const body = typeof data === 'string' ? Buffer.from(JSON.stringify({
        schemaVersion: result.schemaVersion, rosterRevision: result.rosterRevision, souls: result.souls,
        editions: { [data]: result.editions[data] },
      }) + '\n') : data
      const upload = query('https://storage.googleapis.com/upload/storage/v1/b/' + name + '/o', {
        uploadType: 'media', name: key, ifGenerationMatch: '0',
      })
      await cloud(upload, { method: 'POST', body }).catch(error => { if (error.status !== 412) throw error })
      const current = await cloud(query(gcsObject(name, key), { fields: 'md5Hash,size' }))
      if (current.md5Hash !== createHash('md5').update(body).digest('base64') || Number(current.size) !== body.length) {
        fail('An existing neutral binding pack differs. No object was overwritten.')
      }
    }
  }
  if (values.out) await stage(resolve(values.out), bytes)
  console.log(JSON.stringify({ rosterRevision: result.rosterRevision, placementRevision: result.placementRevision,
    characters: result.souls.length, parties: result.parties.length, casts: Object.keys(result.gameCasts).length,
    relationships: result.relationships.length, installed: { farm: result.editions['uma-farm'].slots.length, quest: result.editions['uma-quest'].slots.filter(Boolean).length, cyberpunk: result.editions['uma-cyberpunk'].parties.length * 5 }, published: !!values.publish }))
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  await main().catch(error => { console.error(error.message); process.exitCode = 1 })
}
