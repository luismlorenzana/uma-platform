import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { parseArtRetirements } from './art-move-inventory.mjs'
import { ART_GROUP_IDS, boardArtActors, ownerByName, publishedArt, regroupArt, repinApprovals } from './art-groups.mjs'

const slot = (identity, name) => ({ pick: { identity, name } })
const board = (id, ...slots) => ({ id, tiers: [{ tier: 'T1', slots: [...slots, { pick: null }] }] })
const ranker = { rankerCanon: { franchiseRankings: [
  board('uma', slot('test-1', 'Fern Guide')), board('gen', slot('test-2', 'Moss Keeper'), slot('test-3', 'Willa')),
  board('hsr', slot('test-4', "Reed d'Or")), board('wuwa', slot('test-5', 'Willa')),
  { id: 'zzz', franchise: 'late', tiers: [{ tier: 'T5', slots: [slot('test-6', 'Later Lane')] }], shortlist: [{ candidates: [
    { identity: 'test-7', name: 'Fern Guide', franchise: 'late' }, { identity: 'test-8', name: 'Old Rival', franchise: 'elsewhere' }] }] },
] } }
const actors = boardArtActors(ranker)
const digest = letter => letter.repeat(64), root = 'character-art/uma-cyberpunk/'
const file = (name, letter) => `${name}.${letter.repeat(16)}.png`
const asset = (folder, name, letter, actorId, more = {}) => ({ actorId, name: 'Someone', title: 'A look', bytes: 10, width: 2, height: 3,
  sha256: digest(letter), path: `uma-cyberpunk/${folder}/base-art/images/${file(name, letter)}`, ...more })
const album = (...assets) => ({ schemaVersion: 1, kind: 'uma-art-catalog', assets })
const stored = (...paths) => new Map(paths.map((path, i) => [path, { generation: String(i + 1), size: '10', md5Hash: 'md5-' + path.split('.')[1] }]))

test('uses the groups of the Ranker, and knows who is official and who is parked', () => {
  const shared = readFileSync(new URL('../packages/tiers/src/art-franchise-boards.ts', import.meta.url), 'utf8').split('] as const')[0]
  assert.deepEqual(ART_GROUP_IDS, [...shared.matchAll(/id: '([a-z]+)'/g)].map(([, id]) => id))
  assert.deepEqual([...actors.values()].map(({ official }) => official), [true, true, true, true, true, false, false])
  assert.equal(actors.get('test-6').group, 'zzz')
  assert.equal(actors.get('test-2').group, 'gen')
})

test('finds the owner of an unlisted file by her whole name', () => {
  const owner = ownerByName(actors)
  assert.equal(owner(file('fern-guide-spring', 'a')).id, 'test-1')
  assert.equal(owner(file('character-sprites-fern-guide-farm-work', 'a')).id, 'test-1')
  assert.equal(owner(file('reed-dor-winter', 'a')).id, 'test-4')
  assert.equal(owner(file('later-lane-armor', 'a')).id, 'test-6')
  assert.equal(owner(file('willa-armor', 'a')), null)
  assert.equal(owner(file('fernando-armor', 'a')), undefined)
})

test('refiles every Heroine by her group, and sets apart whoever is in no group', () => {
  const inRole = `${root}human/base-art/images/`, oldPilot = inRole + file('moss-keeper-pilot-v001', 'c'), cast = inRole + file('old-rival-armor', 'd')
  const shared = inRole + file('willa-armor', 'e'), named = inRole + file('keeper-badge', 'f')
  const catalogs = new Map([
    [root + 'uma/base-art/index.json', album(asset('uma', 'fern-guide-spring', 'a', 'test-1'), asset('uma', 'reed-dor-spring', 'b', 'test-4'))],
    [root + 'human/base-art/index.json', album(asset('human', 'moss-keeper-pilot', '1', 'test-2', { directApproval: { generation: '7', md5Hash: 'md5-' + '1'.repeat(16) } }))],
  ])
  const move = (path, letter) => ({ from: 'art/universes/cyberpunk/images/' + path.split('/').at(-1), to: path, sha256: digest(letter), bytes: 10 })
  const layouts = new Map([[root + 'source-layout.json', { schemaVersion: 1, kind: 'uma-art-source-layout', world: 'uma-cyberpunk', moves: [move(oldPilot, 'c'), move(cast, 'd')] }]])
  const objects = stored(...[...catalogs.values()].flatMap(({ assets }) => assets.map(({ path }) => 'character-art/' + path)),
    oldPilot, cast, shared, named, ...catalogs.keys(), root + 'source-layout.json')
  const plan = regroupArt({ actors, catalogs, layouts, objects, owners: { [named]: 'test-2' } })
  assert.deepEqual(plan.copies.map(({ from, to }) => [from, to].map(path => path.split('/').slice(2).join('/').replace(/\..*/, ''))), [
    ['uma/base-art/images/reed-dor-spring', 'hsr/base-art/images/reed-dor-spring'],
    ['human/base-art/images/moss-keeper-pilot', 'gen/base-art/images/moss-keeper-pilot'],
    ['human/base-art/images/moss-keeper-pilot-v001', 'gen/base-art/images/moss-keeper-pilot-v001'],
    ['human/base-art/images/keeper-badge', 'gen/base-art/images/keeper-badge'],
  ])
  assert.deepEqual(plan.ungrouped, [cast])
  assert.deepEqual(plan.unclear, [shared])
  assert.deepEqual(plan.retiredFiles, [root + 'human/base-art/index.json'])
  assert.deepEqual([...plan.catalogs].map(([key, { assets }]) => [key.split('/')[2], assets.length]), [['uma', 1], ['human', 0], ['hsr', 1], ['gen', 1]])
  assert.deepEqual(plan.layouts.get(root + 'source-layout.json').moves.map(({ to }) => to.split('/')[2]), ['gen', 'human'])

  // Once copied, the same plan finds nothing left to copy, and an approval follows her picture to its copy.
  for (const { from, to } of plan.copies) objects.set(to, { ...objects.get(from), generation: '900' })
  const again = regroupArt({ actors, catalogs, layouts, objects, owners: { [named]: 'test-2' } })
  assert.ok(again.copies.every(({ done }) => done))
  assert.equal(repinApprovals(again.catalogs, objects), 1)
  assert.equal(again.catalogs.get(root + 'gen/base-art/index.json').assets[0].directApproval.generation, '900')
  // And from the switched indexes it is a plan that changes nothing.
  const settled = regroupArt({ actors, catalogs: again.catalogs, layouts: again.layouts, objects, owners: { [named]: 'test-2' } })
  assert.deepEqual(Object.fromEntries(settled.catalogs), Object.fromEntries(again.catalogs))
  assert.deepEqual([...settled.layouts], [...again.layouts])
})

test('stops instead of losing or replacing a picture', () => {
  const key = root + 'human/base-art/index.json', art = asset('human', 'moss-keeper-pilot', '1', 'test-2'), at = 'character-art/' + art.path
  const plan = (catalog, objects) => regroupArt({ actors, catalogs: new Map([[key, catalog]]), layouts: new Map(), objects })
  assert.throws(() => plan(album(art), stored(key)), /missing/)
  assert.throws(() => plan(album({ ...art, actorId: 'test-9' }), stored(at)), /in no group/)
  assert.throws(() => plan(album(art), new Map([...stored(at), [at.replace('/human/', '/gen/'), { generation: '9', size: '10', md5Hash: 'other' }]])), /Another picture/)
  assert.throws(() => repinApprovals(new Map([[key, album({ ...art, directApproval: { generation: '1', md5Hash: 'other' } })]]), stored(at)), /approved bytes/)
})

test('reads what the live albums settle: owners, and the pictures a later one replaced', () => {
  const listed = asset('gen', 'moss-keeper-pilot', '1', 'test-2'), at = name => ({ from: 'art/' + name, to: 'character-art/uma-cyberpunk/gen/base-art/images/' + name })
  const file1 = listed.path.split('/').at(-1)
  assert.deepEqual(publishedArt('uma-cyberpunk', { moves: [at(file1), at('earlier.png'), at('new.png')], pending: ['art/new.png'] }, [album(listed)]),
    { owners: { ['uma-cyberpunk/' + file1]: 'test-2' }, replaced: ['art/earlier.png'] })
})

test('reads the retirement list as the bucket returns it, in plain bytes', () => {
  const text = JSON.stringify({ schemaVersion: 1, kind: 'derived-art-retirement', universe: 'cyberpunk', baseArt: [digest('a')] })
  assert.deepEqual([...parseArtRetirements(new TextEncoder().encode(text), 'uma-cyberpunk').baseArt], [digest('a')])
  assert.deepEqual([...parseArtRetirements(Buffer.from(text), 'uma-cyberpunk').baseArt], [digest('a')])
})
