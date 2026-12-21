import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { it as test, onTestFinished } from 'vitest'
import { characterAlbums } from './authoring-handoff.mjs'

const heroine = { id: 'gi-one', identity: 'gi-one', board: 'gen', tier: 'T1', spot: 1 }
const data = { source: { rankerRevision: 7 }, actors: new Map([[heroine.identity, heroine]]) }

function roster(folder) {
  const root = mkdtempSync(join(tmpdir(), 'ranker-handoff-'))
  onTestFinished(() => rmSync(root, { recursive: true, force: true }))
  for (const path of ['ranker', folder]) mkdirSync(join(root, path), { recursive: true })
  writeFileSync(join(root, 'ranker/character-index.json'), JSON.stringify({
    kind: 'ranker-albums', actorLayout: 'stable-id', franchiseRevision: 7,
    officialBoards: [{ id: 'gen', members: [{ identity: heroine.identity, tier: 'T1', spot: 1, folder }] }],
  }))
  return root
}

test('hands over every heroine by who she is', () => {
  assert.deepEqual([...characterAlbums(roster('actors/gi-one'), data)], [['gi-one', 'actors/gi-one']])
})

test('refuses a heroine filed under a role (UC60)', () => {
  for (const folder of ['enemies/bosses/gi-one', 'guest-cast/lieutenants/gi-one', 'franchise-cast/gi-one']) {
    assert.throws(() => characterAlbums(roster(folder), data), /placements differ/)
  }
})

test('refuses an index behind the Ranker or missing a heroine', () => {
  const root = roster('actors/gi-one')
  assert.throws(() => characterAlbums(root, { ...data, source: { rankerRevision: 8 } }), /Refresh/)
  assert.throws(() => characterAlbums(root, { ...data, actors: new Map([...data.actors, ['gi-two', { ...heroine, identity: 'gi-two' }]]) }), /missing/)
})
