import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { preview } from './build.mjs'
import { GROUPS, neutralRosterExport, validateRoster } from './neutral-roster.mjs'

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

// The canon's Heroines register (uma-canon/registers/heroines.json): in the folder UMA_CANON names, else beside this
// checkout. CI has no canon, so this runs where it is.
const heroinesFile = join(process.env.UMA_CANON ?? fileURLToPath(new URL('../../../uma-canon', import.meta.url)), 'registers', 'heroines.json')

test('the canon’s Heroines register holds neutral soul rows only', { skip: !existsSync(heroinesFile) && 'no canon beside this checkout' }, () => {
  const canon = JSON.parse(readFileSync(heroinesFile, 'utf8'))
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

test('a preview keeps both editions and all placements, matching by ID instead of position', () => {
  const { roster, placement } = fixture()
  const first = { ...neutralRosterExport(roster, placement), parties: [{ number: 1 }], relationships: [], gameCasts: {} }
  const second = { ...first, albums: [1], editions: [2] }
  const canon = structuredClone(roster)
  canon.souls.reverse()
  canon.souls[0].displayName = 'Test Example'
  canon.souls[1].keywords = ['steady', 'bright']
  const result = preview([first, second], canon)
  assert.deepEqual(result.changed, [id(199)])
  assert.equal(result.retagged, 1)
  for (const [i, feed] of result.feeds.entries()) {
    assert.deepEqual(feed, { ...[first, second][i], rosterRevision: 2, souls: [...canon.souls].reverse() })
  }
  assert.equal(first.rosterRevision, 1)
  assert.throws(() => preview([first, { ...second, placementRevision: 2 }], canon), /disagree/)
  assert.throws(() => preview([first, { ...second, rosterRevision: 2 }], canon), /disagree/)
  canon.souls[0].id = id(201)
  assert.throws(() => preview([first, second], canon), /Missing: soul-.*Extra: soul-/)
  canon.souls[0].id = id(198)
  assert.throws(() => preview([first, second], canon), /Repeated/)
})
