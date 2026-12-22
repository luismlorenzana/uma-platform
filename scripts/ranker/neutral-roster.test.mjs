import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { test } from 'vitest'
import { initialStorage } from './install-initial-roster.mjs'
import { GROUPS, neutralRosterExport, validateRoster } from './neutral-roster.mjs'
import { rosterCoverage } from './roster-coverage.mjs'

// Synthetic IDs have the same shape as the production IDs. No legacy mapping belongs in a fixture.
const id = index => `soul-10000000-0000-4000-8000-${String(index).padStart(12, '0')}`
function fixture() {
  const souls = Array.from({ length: 200 }, (_, index) => ({
    id: id(index), displayName: 'Meral Verd', keywords: ['practical', 'wry'],
  }))
  const slots = souls.map(({ id: soulId }, index) => ({
    soulId, group: GROUPS[Math.floor(index / 40)].id, tier: Math.floor(index % 40 / 10) + 1, slot: index % 10 + 1,
  }))
  return { roster: { schemaVersion: 1, revision: 1, souls }, placement: { schemaVersion: 1, revision: 1, rosterRevision: 1, slots } }
}

test('export contains original roster presentation and neutral placements in independent orders', () => {
  const { roster, placement } = fixture()
  roster.souls.reverse()
  const output = neutralRosterExport(roster, placement)
  assert.deepEqual(Object.keys(output.souls[0]), ['id', 'displayName', 'keywords'])
  assert.deepEqual(Object.keys(output.placements[0]), ['soulId', 'group', 'tier', 'slot'])
  assert.deepEqual(output.groups.map(group => group.label), ['Group 1', 'Group 2', 'Group 3', 'Group 4', 'Group 5'])
  assert.equal(output.souls.length, 200)
  assert.equal(output.souls[0].id, id(0))
  assert.deepEqual(output.placements[0], { soulId: id(0), group: 'group-1', tier: 1, slot: 1 })
})

test('the checked-in canon contains neutral soul rows only', () => {
  const canon = JSON.parse(readFileSync(new URL('../../docs/canon/heroines.json', import.meta.url), 'utf8'))
  const ids = [...validateRoster(canon)]
  assert.equal(ids.length, 200)
  assert.deepEqual(ids, [...ids].sort())
})

test('a rerank and a display-name edit retain the same IDs', () => {
  const { roster: previous, placement } = fixture()
  const roster = structuredClone(previous)
  roster.revision = placement.rosterRevision = 2
  roster.souls[0].displayName = 'Serel Verd'
  const first = placement.slots[0], next = placement.slots[10]
  first.soulId = id(10)
  next.soulId = id(0)
  const output = neutralRosterExport(roster, placement, previous)
  assert.equal(output.souls[0].id, id(0))
  assert.equal(output.souls[0].displayName, 'Serel Verd')
  assert.equal(output.placements.find(row => row.soulId === id(0)).tier, 2)
  roster.souls[0].id = id(200)
  assert.throws(() => neutralRosterExport(roster, placement, previous), /retain every/)
  roster.souls[0].id = id(0)
  roster.souls.push({ id: id(200), displayName: 'Edra Pell', keywords: ['brisk', 'generous'] })
  first.soulId = id(200)
  const afterReplacement = neutralRosterExport(roster, placement, previous)
  assert.ok(afterReplacement.souls.some(row => row.id === id(10)))
  assert.ok(!afterReplacement.placements.some(row => row.soulId === id(10)))
})

test('source fields, legacy identifiers, extra souls and invalid slot coverage fail closed', () => {
  for (const mutate of [
    ({ roster }) => { roster.crosswalk = [] },
    ({ roster }) => { roster.souls[0].franchise = 'synthetic-source' },
    ({ roster }) => { roster.souls[0].id = 'synthetic-original' },
    ({ roster }) => { roster.souls[0].keywords.push('https://example.test/reference') },
    ({ roster }) => { roster.souls.push({ ...roster.souls[0], id: id(200) }) },
    ({ placement }) => { placement.slots[0].sourceId = 'synthetic-origin' },
    ({ placement }) => { placement.slots[0].tier = 5 },
    ({ placement }) => { placement.slots[0].slot = placement.slots[1].slot },
    ({ placement }) => { placement.slots[0].soulId = placement.slots[1].soulId },
    ({ placement }) => { placement.slots.pop() },
    ({ placement }) => { placement.rosterRevision++ },
  ]) {
    const data = fixture()
    mutate(data)
    assert.throws(() => neutralRosterExport(data.roster, data.placement))
  }
})

test('legacy audit returns only counts and keeps non-active records separate', () => {
  const slot = (id, identity = id) => ({ spot: 1, pick: { id, identity } })
  const tiers = [{ tier: 'T1', kind: 'tier', slots: [slot('fictional-outfit-1', 'fictional-a')] },
    { tier: 'T5', kind: 'dlc', slots: [slot('fictional-b')] }]
  const officialRoster = [{ id: 'fictional-board', tiers: tiers.slice(0, 1) }]
  const plan = {
    rankerCanon: { revision: 1, officialRoster, franchiseRankings: [{ tiers, notUsing: [slot('fictional-c').pick] }] },
    partyCasts: { cyberpunk: { revision: 1, rankerRevision: 1, parties: [{ seats: { first: { identity: 'fictional-a' } } }] } },
    identities: [{ id: 'fictional-a', outfits: [{ outfitId: 'fictional-outfit-1' }, { outfitId: 'fictional-outfit-2' }] }],
    enemyAuthoring: { roster: { slots: [{ id: 'fictional-enemy' }] }, sharedPicks: {} },
  }
  const result = rosterCoverage(plan)
  assert.equal(result.official.identities, 1)
  assert.deepEqual(result.dlc, { placements: 1, identities: 1, outsideOfficial: 1 })
  assert.deepEqual(result.retired, { identities: 1, outsideOfficial: 1 })
  assert.deepEqual(result.enemies, { slots: 1, ranked: 0 })
  assert.equal(result.parties.covered, 1)
  assert.equal(result.additionalOutfitsOfOfficialIdentities, 1)
  assert.doesNotMatch(JSON.stringify(result), /fictional/)
})

test('registry installation uses a create-only upload and verifies metadata without downloading data', async () => {
  const calls = []
  let metadata
  const cloud = initialStorage('synthetic-token', (url, options) => {
    calls.push({ method: options.method, url })
    if (options.method === 'POST') {
      const md5Hash = createHash('md5').update(options.body).digest('base64')
      assert.equal(options.headers['X-Goog-Hash'], `md5=${md5Hash}`)
      metadata = { generation: '1', md5Hash, size: String(options.body.length) }
    }
    return new Response(JSON.stringify(metadata))
  })
  assert.equal(await cloud.installRegistry({ schemaVersion: 1, records: [] }), '1')
  assert.equal(calls.length, 2)
  assert.equal(calls[0].url.searchParams.get('ifGenerationMatch'), '0')
  assert.match(calls[0].url.searchParams.get('name'), /^ranker-private\//)
  assert.equal(calls[1].url.searchParams.has('alt'), false)
  assert.equal(calls[1].url.searchParams.get('fields'), 'generation,md5Hash,size')
})

test('a competing install stops at the precondition response without reading the registry', async () => {
  let requests = 0
  const cloud = initialStorage('synthetic-token', () => {
    requests++
    return new Response(null, { status: 412 })
  })
  await assert.rejects(cloud.installRegistry({ schemaVersion: 1, records: [] }), /already exists/)
  assert.equal(requests, 1)
})
