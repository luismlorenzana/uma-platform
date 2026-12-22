import assert from 'node:assert/strict'
import { test } from 'node:test'
import { packProblems, PLACES, planOf, POINTER } from './packs.mjs'

const H = 'a'.repeat(64), bytes = (text) => new TextEncoder().encode(text), pack = new Map([[POINTER, bytes('{"pointer":1}')], [`packs/r1.${H}.json`, bytes('{}')], [`files/hold.${H}.json`, bytes('{}')]])
/** A library that answers like the engine's, for these Heroines and what each has. */
const engineOf = (roads, held, cleared = Object.keys(roads).filter((id) => !held?.includes(id))) => ({
  readPointer: async () => ({}), openLayer: async () => ({ find: async () => held && { data: { heroines: held, cleared } } }),
  openLibrary: () => ({ meet: async () => {}, heroines: () => Object.keys(roads), list: async (at) => roads[at.split('/')[1]].map((name) => ({ id: `${at}/${name}` })) }),
})

test('writes only under each game’s own next/ folder', () => { for (const { folder } of Object.values(PLACES)) assert.match(folder, /(^|\/)next\/$/) })
test('passes a pack where the friends stay friends', async () => {
  assert.deepEqual(await packProblems(engineOf({ mara: ['opening-1', 'date/1', 'true-love'], ines: ['opening-1', 'friend-1', 'trusted', 'ending', 'perk/trusted'] }, ['ines']), 'farm', pack, new Set(['ines'])), [])
})
test('refuses courtship for a friend, whatever it’s called', async () => {
  for (const name of ['courtship', 'date/3/night', 'perk/dating', 'perk/true-love', 'talk/dating/2', 'true-love']) {
    assert.match((await packProblems(engineOf({ mara: ['opening-1'], ines: ['opening-1', name] }, ['ines']), 'farm', pack, new Set(['ines'])))[0], /UC68/, name)
  }
})
test('refuses a pack whose list is missing, short or different', async () => {
  for (const held of [undefined, [], ['mara'], ['ines', 'mara']]) assert.match((await packProblems(engineOf({ mara: ['opening-1'], ines: ['opening-1'] }, held), 'farm', pack, new Set(['ines'])))[0], /UC68/)
})
test('refuses a pack from before anybody was cleared, and one with somebody on both lists or on neither', async () => {
  const roads = { mara: ['opening-1'], noa: ['opening-1'], ines: ['opening-1'] }, says = (cleared) => packProblems(engineOf(roads, ['ines'], cleared), 'farm', pack, new Set(['ines']))
  assert.match((await says([])).join(), /before the list/)
  assert.match((await says(['mara'])).join(), /1 are neither/)
  assert.match((await says(['mara', 'noa', 'ines'])).join(), /1 Heroines are both/)
  assert.deepEqual(await says(['mara', 'noa']), [])
})
test('refuses names left out, a missing opening, and files no game would serve', async () => {
  assert.match((await packProblems(engineOf({ anyone: ['opening-1'] }, ['ines']), 'farm', pack, new Set(['ines'])))[0], /--names/)
  assert.match((await packProblems(engineOf({ mara: ['met'], ines: ['opening-1'] }, ['ines']), 'farm', pack, new Set(['ines'])))[0], /no opening/)
  assert.match((await packProblems(engineOf({}, []), 'farm', new Map([...pack, ['notes.txt', bytes('x')]]), new Set()))[0], /never serve/)
})
test('uploads only what isn’t there, and knows when nothing changed', () => {
  assert.deepEqual(planOf(pack, new Set([`files/hold.${H}.json`]), undefined), { upload: [`packs/r1.${H}.json`], bytes: 2, same: false })
  assert.equal(planOf(pack, new Set([...pack.keys()]), pack.get(POINTER)).same, true)
})
