import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { CANON_PATH, CYBERPUNK_PARTIES_PATH, ENEMY_AUTHORING_PATH, UMA_TIERS, enemyRosterFromStory, emptyCyberpunkParties, emptyBoard, emptyCast, emptyEnemyRankBoard, emptyProfiles, emptyQuest, emptyQuestParty, type TierCatalog, type UmaCharacter } from '@uma-platform/tiers'
import { afterAll, describe, expect, it } from 'vitest'
import { ABSENT, DirectoryBlobStore } from '../../store/blob-store'
import { RankerConflict, RankerInvalid, RankerStore } from './ranker.store'

// Invented records only.
const look = (id: number) => ({ id, title: `Look ${id}`, original: id % 100 === 1, way: 'front' as const, strategy: { front: 'A', pace: 'B', late: 'B', end: 'C' }, face: null, portrait: null, before: null })
const runner = (id: string, outfits: number[]): UmaCharacter => ({ id, name: `Runner ${id}`, face: null, portrait: null, before: null, outfits: outfits.map(look) })
const catalog: TierCatalog = {
  release: 'synthetic', umas: [runner('701', [70101, 70102]), runner('702', [70201])],
  enemies: [{ id: 'al-a', name: 'Foe al-a', franchise: 'azurlane', category: 'boss', studyAvailable: false, images: {}, details: [], before: null },
    { id: 'gi-1', name: 'Foe gi-1', franchise: 'genshin', category: 'playable', studyAvailable: false, images: {}, details: [], before: null }],
}
const dirs: string[] = []
afterAll(async () => { for (const d of dirs) await rm(d, { recursive: true, force: true }) })
const fresh = async () => { const dir = await mkdtemp(join(tmpdir(), 'ranker-')); dirs.push(dir); return { dir, blobs: new DirectoryBlobStore(dir) } }
const at = new Date('2026-11-11T12:00:00.000Z')

describe('the blob store', () => {
  it('writes only over the generation it read, and refuses unsafe paths', async () => {
    const { blobs } = await fresh()
    expect(await blobs.read('boards/umas.json')).toBeNull()
    const first = await blobs.write('boards/umas.json', new TextEncoder().encode('{}'), ABSENT)
    expect(first).toEqual(expect.any(String))
    expect(await blobs.write('boards/umas.json', new TextEncoder().encode('{"a":1}'), ABSENT)).toBeNull()
    expect(await blobs.write('boards/umas.json', new TextEncoder().encode('{"a":1}'), first!)).not.toBeNull()
    expect(await blobs.list('boards')).toEqual(['boards/umas.json'])
    await expect(blobs.read('../outside.json')).rejects.toThrow(/Unsafe/)
    await expect(blobs.read('boards/UMAS.json')).rejects.toThrow(/Unsafe/)
  })
})

describe('the Ranker store', () => {
  it('publishes one Nikke enemy ranking for all worlds and saves restorable Won’t Rank flags', async () => {
    const { blobs } = await fresh(), store = new RankerStore(blobs, () => at)
    const worlds = { farm: 'Sample Farm', quest: 'Sample Quest', cyber: 'Sample Cyberpunk' }
    const systems = ['sample-a', 'sample-b', 'sample-c', 'sample-d', 'sample-e']
    const groups = { queen: 1, herald: 3, lieutenant: 5 }
    const roster = enemyRosterFromStory({
      built: '2026-01-01', courts: systems.map(system => ({ system, home: worlds })),
      slots: systems.flatMap(system => ['outer', 'inner'].flatMap(position =>
        Object.entries(groups).flatMap(([rank, count]) => Array.from({ length: count }, (_, index) => {
          const n = index + 1, dlc = rank === 'lieutenant' && n === 5 || position === 'inner' && rank === 'herald' && n === 3
          return { id: [system, position, rank === 'queen' ? rank : rank + '-' + n].join('.'), system, position, rank, n,
            act: dlc ? null : 'IV', ...(dlc && { reserved: 'dlc' }), flesh: worlds }
        })))),
    })
    const slot = roster.slots[0]!.id
    const sources: TierCatalog = { ...catalog, enemies: [...catalog.enemies, ...['test-a', 'test-b'].map(id => ({
      id, name: id, franchise: 'nikke' as const, category: 'boss' as const, studyAvailable: false, images: {}, details: [], before: null,
    }))] }
    await blobs.write(ENEMY_AUTHORING_PATH, new TextEncoder().encode(JSON.stringify({ schemaVersion: 1,
      kind: 'enemy-authoring', revision: 1, roster, picks: { farm: {}, quest: {}, cyberpunk: { [slot]: 'test-a' } },
    })), ABSENT)
    expect((await store.enemyAuthoringData(sources))?.candidates.map(candidate => candidate.id)).toEqual(['test-a', 'test-b'])
    const saved = { revision: 1, sharedPicks: { [slot]: 'test-a' }, wontRank: ['test-b'] }
    await expect(store.saveEnemyAuthoring({ ...saved, sharedPicks: { [slot]: 'al-a' } }, sources)).rejects.toBeInstanceOf(RankerInvalid)
    await expect(store.saveEnemyAuthoring({ ...saved, wontRank: ['test-a'] }, sources)).rejects.toBeInstanceOf(RankerInvalid)
    const board = await store.saveEnemyAuthoring(saved, sources)
    expect(board.picks).toEqual({ farm: saved.sharedPicks, quest: saved.sharedPicks, cyberpunk: saved.sharedPicks })
    await expect(store.saveEnemyAuthoring(saved, sources)).rejects.toBeInstanceOf(RankerConflict)
    expect((await store.writePlan(sources)).enemyAuthoring).toMatchObject({ ...saved, revision: 2, candidates: [{ id: 'test-a' }] })
    await expect(store.saveEnemyAuthoring({ ...saved, revision: 2, wontRank: [] }, sources)).resolves.toMatchObject({ wontRank: [] })
  })

  it('saves the independent Cyberpunk party cast, rejects stale revisions and clears ineligible seats after a rerank', async () => {
    const { blobs } = await fresh(), store = new RankerStore(blobs, () => at)
    const lanes = { uma: {}, human: {}, 'elf-a': {}, 'elf-b': {}, 'elf-c': {}, enemies: {} }
    const lists = { uma: ['70101', '70201'], human: [], 'elf-a': [], 'elf-b': [], 'elf-c': [], enemies: [] }
    const state = { slots: { ...lanes, uma: { 'T1:1': '70101', 'T6:1': '70201' } },
      excluded: { ...lists, uma: [] }, links: [], franchiseRankings: { gen: { 'T4:1': 'gi-1' } } }
    const canon = { schemaVersion: 1, kind: 'ranker-canon', revision: 1, publishedAt: at.toISOString(), source: 'synthetic',
      state, candidates: lists, batches: UMA_TIERS.map(({ id }, i) => ({ tier: id, batch: i + 1, outfits: [] })) }
    await blobs.write(CANON_PATH, new TextEncoder().encode(JSON.stringify(canon)), ABSENT)
    const initial = (await store.cyberpunkParties()).cast
    expect(initial).toEqual(emptyCyberpunkParties())
    initial.parties[0]!.seats.uma = '70201'
    await expect(store.saveCyberpunkParties(initial, catalog)).rejects.toBeInstanceOf(RankerInvalid)
    initial.parties[0]!.seats.uma = '70101'
    initial.parties[0]!.seats.gen = 'gi-1'
    const saved = await store.saveCyberpunkParties(initial, catalog)
    expect(saved).toMatchObject({ revision: 1, updatedAt: at.toISOString() })
    expect(await blobs.read(CYBERPUNK_PARTIES_PATH)).not.toBeNull()
    await expect(store.saveCyberpunkParties(initial, catalog)).rejects.toBeInstanceOf(RankerConflict)
    const before = await store.writePlan(catalog)
    expect(before.partyCasts.cyberpunk.parties[0]?.seats.gen).toMatchObject({ id: 'gi-1', tier: 'T4', stale: false })
    await store.saveCanon({ revision: 1, state: { ...state, franchiseRankings: { gen: { 'T5:1': 'gi-1' } } } }, catalog)
    await expect(store.saveCyberpunkParties(saved, catalog)).rejects.toBeInstanceOf(RankerConflict)
    const cleaned = (await store.cyberpunkParties()).cast
    expect(cleaned).toMatchObject({ revision: 2 })
    expect(cleaned.parties[0]?.seats).toMatchObject({ uma: '70101', gen: null })
    cleaned.parties[0]!.system = 'arclight'
    await expect(store.saveCyberpunkParties(cleaned, catalog)).resolves.toMatchObject({ revision: 3 })
    const after = await store.writePlan(catalog)
    expect(after.partyCasts.cyberpunk.parties[0]?.seats.gen).toBeNull()
    expect(after.partyCasts.quest).toEqual(before.partyCasts.quest)
    expect(after.enemyCasts).toEqual(before.enemyCasts)
    expect(after.enemyRanks).toEqual(before.enemyRanks)
  })

  it('reads the mirrored canon for the local party preview and only writes to its preview directory', async () => {
    const { blobs } = await fresh()
    const { blobs: quest } = await fresh(), { blobs: preview } = await fresh()
    const production = new RankerStore(blobs, () => at), local = new RankerStore(blobs, () => at, quest, preview)
    const lanes = { uma: {}, human: {}, 'elf-a': {}, 'elf-b': {}, 'elf-c': {}, enemies: {} }
    const lists = { uma: ['70101'], human: [], 'elf-a': [], 'elf-b': [], 'elf-c': [], enemies: [] }
    const canon = { schemaVersion: 1, kind: 'ranker-canon', revision: 1, publishedAt: at.toISOString(), source: 'synthetic',
      state: { slots: { ...lanes, uma: { 'T1:1': '70101' } }, excluded: { ...lists, uma: [] }, links: [] },
      candidates: lists, batches: UMA_TIERS.map(({ id }, i) => ({ tier: id, batch: i + 1, outfits: [] })) }
    await blobs.write(CANON_PATH, new TextEncoder().encode(JSON.stringify(canon)), ABSENT)
    const cast = emptyCyberpunkParties()
    cast.parties[0]!.seats.uma = '70101'
    await local.saveCyberpunkParties(cast, catalog)
    expect((await local.cyberpunkParties()).cast.parties[0]?.seats.uma).toBe('70101')
    expect((await production.cyberpunkParties()).cast).toEqual(emptyCyberpunkParties())
    expect(await blobs.read('plan.json')).toBeNull()
  })
  it('persists cross-board relationships, rejects a stale edit and preserves the graph in subsequent saves', async () => {
    const { blobs } = await fresh(), store = new RankerStore(blobs, () => at)
    const empty = { uma: {}, human: {}, 'elf-a': {}, 'elf-b': {}, 'elf-c': {}, enemies: {} }
    const lists = { uma: ['70101', '70102', '70201'], human: [], 'elf-a': [], 'elf-b': [], 'elf-c': [], enemies: [] }
    const state = {
      slots: { ...empty, uma: { 'T1:1': '70101', 'T6:1': '70201' } },
      excluded: { ...lists, uma: [] }, links: [],
      franchiseRankings: { gen: { 'T1:1': 'gi-1' } },
    }
    const canon = { schemaVersion: 1, kind: 'ranker-canon', revision: 1, publishedAt: at.toISOString(), source: 'synthetic',
      state, candidates: lists, batches: UMA_TIERS.map(({ id }, i) => ({ tier: id, batch: i + 1, outfits: [] })) }
    await blobs.write(CANON_PATH, new TextEncoder().encode(JSON.stringify(canon)), ABSENT)
    const relationshipPicks = [{ from: 'gi-1', to: '701' }]
    await expect(store.saveCanon({ revision: 1, state: { ...state, relationshipPicks: [{ from: 'gi-1', to: '702' }] } }, catalog))
      .rejects.toThrow(/Tiers 1–4/)
    await store.saveCanon({ revision: 1, state: { ...state, relationshipPicks } }, catalog)
    await expect(store.saveCanon({ revision: 1, state }, catalog)).rejects.toBeInstanceOf(RankerConflict)
    await expect(store.saveCanon({ revision: 2, state }, catalog)).resolves.toMatchObject({ state: { relationshipPicks } })
    const plan = await store.writePlan(catalog)
    expect(plan.rankerCanon?.relationshipMap.links).toEqual([
      { kind: 'manual', fromSection: 'gen', toSection: 'uma', from: 'gi-1', to: '701' },
    ])
    const moved = await store.saveCanon({ revision: 3, state: {
      ...state, franchiseRankings: { gen: { 'T6:1': 'gi-1' } },
    } }, catalog)
    expect(moved.state.relationshipPicks).toEqual([])
    expect((await store.writePlan(catalog)).rankerCanon?.relationshipMap.links).toEqual([])
    const restored = await store.saveCanon({ revision: 4, state }, catalog)
    expect(restored.state.relationshipPicks).toEqual([])
  })

  it('checks canon revisions and exports authored slots alongside the original art batches', async () => {
    const { blobs } = await fresh(), store = new RankerStore(blobs, () => at)
    await store.saveBoard('umas', { ...emptyBoard('umas'), entries: [{ id: '70101', tier: 'T1', note: '' }] }, catalog)
    const baseLanes = { uma: {}, human: {}, 'elf-a': {}, 'elf-b': {}, 'elf-c': {}, enemies: {} }
    const state = {
      slots: { ...baseLanes, uma: { 'T1:1': '70201', 'T1:2': null, 'T6:1': '70101' }, 'elf-a': { 'T1:1': 'al-a' } },
      excluded: { uma: [], human: [], 'elf-a': [], 'elf-b': [], 'elf-c': [], enemies: [] }, links: [],
    }
    const canon = { schemaVersion: 1, kind: 'ranker-canon', revision: 1, publishedAt: at.toISOString(), source: 'synthetic',
      state: { ...state, slots: { ...state.slots, uma: { ...state.slots.uma, 'T9:1': '70102' } } },
      candidates: { ...state.excluded, uma: ['70101', '70102', '70201'], 'elf-a': ['al-a'] },
      batches: UMA_TIERS.map(({ id }, i) => ({ tier: id, batch: i + 1, outfits: i ? [] : [70101] })) }
    await blobs.write(CANON_PATH, new TextEncoder().encode(JSON.stringify(canon)), ABSENT)
    expect((await store.canon()).canon?.state.slots.uma).not.toHaveProperty('T9:1')
    await expect(store.saveCanon({ revision: 0, state }, catalog)).rejects.toBeInstanceOf(RankerConflict)
    await expect(store.saveCanon({ revision: 1, state: { ...state, slots: { ...state.slots, uma: { 'T1:1': '99901' } } } }, catalog)).rejects.toBeInstanceOf(RankerInvalid)
    await expect(store.saveCanon({ revision: 1, state }, catalog)).resolves.toMatchObject({ revision: 2, state })
    const plan = await store.writePlan(catalog)
    expect(plan.batches[0]?.outfits).toEqual([70101])
    expect(plan.boards[0]?.order.map(({ id, tier }) => [id, tier])).toEqual([['70201', 'T1'], ['70101', 'T6']])
    expect(plan.rankerCanon?.lanes.find(({ id }) => id === 'uma')).toMatchObject({
      tiers: expect.arrayContaining([{ tier: 'T1', label: 'Tier 1', kind: 'tier', slots: [{ spot: 1, pick: expect.objectContaining({ id: '70201' }) }, { spot: 2, pick: null }] }]),
      shortlist: [expect.objectContaining({ id: '70102' })],
    })
    expect(plan.rankerCanon?.rankBands.map(({ label }) => label)).toEqual([
      'Tier 1', 'Tier 2', 'Tier 3', 'Tier 4', 'DLC 1', 'DLC 2', 'DLC 3', 'DLC 4',
    ])
    expect(plan.rankerCanon?.franchiseRankings.map(({ id }) => id)).toEqual(['uma', 'gen', 'hsr', 'wuwa', 'zzz'])
    expect(plan.rankerCanon?.franchiseRankings[1]?.tiers.every(({ slots }) => slots.length === 0)).toBe(true)
    await expect(store.saveCanon({ revision: 2, state: { ...state, franchiseRankings: { uma: { 'T1:1': 'al-a' } } } }, catalog))
      .rejects.toBeInstanceOf(RankerInvalid)
    await expect(store.saveCanon({ revision: 2, state: { ...state, franchiseRankings: { hsr: { 'T1:1': 'gi-1' } } } }, catalog))
      .rejects.toBeInstanceOf(RankerInvalid)
    const franchiseRankings = { uma: { 'T1:2': 'al-a' }, gen: { 'T1:5': 'gi-1' } }
    await expect(store.saveCanon({ revision: 2, state: { ...state, franchiseRankings: { ...franchiseRankings, hsr: { 'T1:3': 'al-a' } } } }, catalog))
      .rejects.toThrow('A crossover character can only rank on one franchise board at a time.')
    await store.saveCanon({ revision: 2, state: { ...state, franchiseRankings } }, catalog)
    await expect(store.saveCanon({ revision: 3, state }, catalog)).resolves.toMatchObject({ state: { franchiseRankings } })
    const updated = await store.writePlan(catalog)
    expect(updated.rankerCanon?.lanes).toEqual(plan.rankerCanon?.lanes)
    expect(updated.rankerCanon?.franchiseRankings[1]?.tiers[0]?.slots.map(({ spot, pick }) => [spot, pick.id])).toEqual([[5, 'gi-1']])
    for (const ranking of updated.rankerCanon?.franchiseRankings ?? []) {
      expect(ranking.shortlist.flatMap(({ candidates }) => candidates.map(({ id }) => id))).not.toContain('al-a')
    }
    const franchiseExcluded = { crossovers: ['al-a'] }
    await expect(store.saveCanon({ revision: 4, state: { ...state, franchiseExcluded } }, catalog)).rejects.toBeInstanceOf(RankerInvalid)
    await expect(store.saveCanon({ revision: 4, state: { ...state, franchiseRankings: {}, franchiseExcluded: { crossovers: ['gi-1'] } } }, catalog))
      .rejects.toBeInstanceOf(RankerInvalid)
    await store.saveCanon({ revision: 4, state: { ...state, franchiseRankings: { gen: { 'T1:5': 'gi-1' } }, franchiseExcluded } }, catalog)
    await expect(store.saveCanon({ revision: 5, state }, catalog)).resolves.toMatchObject({ state: { franchiseExcluded } })
    const excluded = await store.writePlan(catalog)
    expect(excluded.rankerCanon?.lanes).toEqual(plan.rankerCanon?.lanes)
    for (const ranking of excluded.rankerCanon?.franchiseRankings ?? []) {
      expect(ranking.notUsing.map(({ id }) => id)).toContain('al-a')
      expect(ranking.shortlist.flatMap(({ candidates }) => candidates.map(({ id }) => id))).not.toContain('al-a')
    }

    const saved = await store.canon()
    const legacyState = { ...state, franchiseRankings: { uma: { 'T1:2': 'al-a' }, gen: { 'T1:3': 'al-a', 'T1:5': 'gi-1' } } }
    await blobs.write(CANON_PATH, new TextEncoder().encode(JSON.stringify({ ...saved.canon, state: legacyState })), saved.generation)
    await expect(store.saveCanon({ revision: 6, state: legacyState }, catalog)).resolves.toMatchObject({ revision: 7 })
    await store.saveCanon({ revision: 7, state: { ...legacyState, franchiseRankings } }, catalog)
    await expect(store.saveCanon({ revision: 8, state: legacyState }, catalog)).rejects.toBeInstanceOf(RankerInvalid)
    await store.saveCanon({ revision: 8, state: { ...state, franchiseRankings: { gen: { 'T1:5': 'gi-1' } } } }, catalog)
    for (const ranking of (await store.writePlan(catalog)).rankerCanon?.franchiseRankings ?? []) {
      expect(ranking.shortlist.flatMap(({ candidates }) => candidates.map(({ id }) => id))).toContain('al-a')
    }
  })
  it('keeps Quest revisions and the exported plan independent of Cyberpunk and rejects unknown picks', async () => {
    const { blobs } = await fresh(), store = new RankerStore(blobs, () => at)
    const cyber = await store.saveCast('cyberpunk', { ...emptyCast('cyberpunk'),
      umas: [{ uma: '701', faction: 'f1', boss: 'al-a', subBosses: [null, null, null] }] }, catalog)
    await store.saveBoard('umas', { ...emptyBoard('umas'), entries: [{ id: '70101', tier: 'T1', note: '' }] }, catalog)
    const party = emptyQuestParty('701')
    party.members.human = { id: 'al-a', board: 'azurlane-bosses', tier: null }
    party.antagonists.uma = { id: 'gi-1', board: 'genshin-bosses', tier: null }
    const draft = { ...emptyQuest(), categories: { 'al-a': 'human', 'gi-1': 'vampires' }, parties: [party] }
    await expect(store.saveQuest({ ...draft, categories: { ...draft.categories, 'unknown-unit': 'elf' } }, catalog)).rejects.toBeInstanceOf(RankerInvalid)
    const [first, second] = await Promise.allSettled([store.saveQuest(draft, catalog), store.saveQuest(draft, catalog)])
    const outcomes = [first, second]
    expect(outcomes.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
    expect(outcomes).toContainEqual({ status: 'rejected', reason: expect.any(RankerConflict) })
    expect((await store.quest()).cast).toMatchObject({ kind: 'party-cast', revision: 1 })
    expect((await store.cast('cyberpunk')).cast).toEqual(cyber)
    expect((await store.writePlan(catalog)).partyCasts.quest.tiers[0]?.parties[0]).toMatchObject({
      id: '701', antagonist: { id: 'gi-1', outsideKingdom: true },
      members: { human: { pick: { id: 'al-a', category: 'human' } } },
    })
  })
  it('publishes independent enemy ranks with the existing casts and protects authored revisions', async () => {
    const { blobs } = await fresh(), store = new RankerStore(blobs, () => at)
    const cyber = await store.saveCast('cyberpunk', { ...emptyCast('cyberpunk'),
      umas: [{ uma: '701', faction: 'f1', boss: 'al-a', subBosses: [null, null, null] }] }, catalog)
    const quest = await store.saveQuest({ ...emptyQuest(), categories: { 'al-a': 'human', 'gi-1': 'vampires' } }, catalog)
    const before = await store.writePlan(catalog)
    const draft = emptyEnemyRankBoard('quest')
    expect((await store.enemyRankData('quest', catalog)).board).toEqual(draft)
    draft.slots['orc-amazons/01'] = { id: 'al-a' }
    await expect(store.saveEnemyRanks('quest', draft, catalog)).rejects.toBeInstanceOf(RankerInvalid)
    draft.slots['orc-amazons/01'] = { id: 'unknown-foe' }
    await expect(store.saveEnemyRanks('quest', draft, catalog)).rejects.toBeInstanceOf(RankerInvalid)
    draft.slots['orc-amazons/01'] = { id: 'gi-1' }
    const attempts = await Promise.allSettled([store.saveEnemyRanks('quest', draft, catalog), store.saveEnemyRanks('quest', draft, catalog)])
    expect(attempts.filter(({ status }) => status === 'fulfilled')).toHaveLength(1)
    expect(attempts).toContainEqual({ status: 'rejected', reason: expect.any(RankerConflict) })
    expect((await store.enemyRankData('quest', catalog)).board).toEqual({ ...draft, revision: 1 })
    expect((await store.enemyRankData('cyberpunk', catalog)).board).toEqual(emptyEnemyRankBoard('cyberpunk'))

    const after = await store.writePlan(catalog)
    expect(after.enemyRanks.quest).toMatchObject({ target: 130, revision: 1 })
    expect(after.enemyRanks.quest.kingdoms[0]?.powers[0]?.ranks[0]).toMatchObject({
      filled: 1, open: 0, slots: [{ key: 'orc-amazons/01', pick: { id: 'gi-1', name: 'Foe gi-1', franchise: 'genshin' } }],
    })
    expect(after.partyCasts).toEqual(before.partyCasts)
    expect(after.enemyCasts).toEqual(before.enemyCasts)
    expect((await store.quest()).cast).toEqual(quest)
    expect((await store.cast('cyberpunk')).cast).toEqual(cyber)
  })

  it('starts every board empty, saves from a revision, and refuses a stale one', async () => {
    const { blobs } = await fresh(), store = new RankerStore(blobs, () => at)
    const empty = (await store.board('umas')).state
    expect(empty).toEqual(emptyBoard('umas'))
    const saved = await store.saveBoard('umas', { ...empty, entries: [{ id: '70102', tier: 'T1', note: 'first' }] }, catalog)
    expect(saved).toMatchObject({ revision: 1, updatedAt: at.toISOString(), entries: [{ id: '70102', tier: 'T1', note: 'first' }] })
    await expect(store.saveBoard('umas', { ...empty, entries: [] }, catalog)).rejects.toBeInstanceOf(RankerConflict)
    await expect(store.saveBoard('umas', { ...empty, entries: [] }, catalog)).rejects.toMatchObject({ current: { revision: 1 } })
    expect((await store.saveBoard('umas', { ...saved, entries: [] }, catalog)).revision).toBe(2)
  })
  it('refuses what a board doesn’t rank, and a malformed board', async () => {
    const { blobs } = await fresh(), store = new RankerStore(blobs, () => at)
    await expect(store.saveBoard('umas', { ...emptyBoard('umas'), entries: [{ id: '99901', tier: 'T1', note: '' }] }, catalog)).rejects.toBeInstanceOf(RankerInvalid)
    await expect(store.saveBoard('npcs', { ...emptyBoard('npcs'), entries: [{ id: '70101', tier: 'S', note: '' }] }, catalog)).rejects.toBeInstanceOf(RankerInvalid)
    await expect(store.saveBoard('umas', { ...emptyBoard('umas'), entries: [{ id: '70101', tier: 'SS', note: '' }] }, catalog)).rejects.toThrow(/T1 to T10/)
    await expect(store.saveBoard('azurlane-bosses', { ...emptyBoard('azurlane-bosses'), out: ['gi-1'] }, catalog)).rejects.toThrow(/own units/)
    await expect(store.saveBoard('genshin-bosses', { ...emptyBoard('genshin-bosses'), out: ['al-a'] }, catalog)).rejects.toThrow(/own units/)
    expect((await store.saveBoard('genshin-bosses', { ...emptyBoard('genshin-bosses'), out: ['gi-1'] }, catalog)).out).toEqual(['gi-1'])
  })
  it('saves profiles from a revision, checks them against the catalog, and writes the plan', async () => {
    const { dir, blobs } = await fresh(), store = new RankerStore(blobs, () => at)
    const sisters = [{ outfitId: 70102, characterId: 701, name: 'Sister 701', relation: 'twin', age: 'an invented age', profile: 'Invented.' }]
    await expect(store.saveProfiles({ ...emptyProfiles(), sisters: [{ ...sisters[0], characterId: 702 }] }, catalog)).rejects.toThrow(/not one of/)
    const profiles = await store.saveProfiles({ ...emptyProfiles(), sisters }, catalog)
    expect(profiles.revision).toBe(1)
    await expect(store.saveProfiles({ ...emptyProfiles(), sisters }, catalog)).rejects.toBeInstanceOf(RankerConflict)
    await store.saveBoard('umas', { ...emptyBoard('umas'), entries: [{ id: '70102', tier: 'T2', note: '' }] }, catalog)
    const plan = await store.writePlan(catalog)
    expect(plan.identities[0]).toMatchObject({ id: 's70102', name: 'Sister 701', batch: 2 })
    const written = JSON.parse(await readFile(join(dir, 'plan.json'), 'utf8')) as { schemaVersion: number; batches: { outfits: number[] }[] }
    expect(written).toMatchObject({ schemaVersion: 2 })
    expect(written.batches[1]!.outfits).toEqual([70102])
    // A second plan overwrites the first.
    expect((await store.writePlan(catalog)).generatedAt).toBe(at.toISOString())
  })
  it('reads an enemy board saved before P192 on SS, S and F, its A and B unranked', async () => {
    const { blobs } = await fresh(), store = new RankerStore(blobs, () => at)
    const old = { ...emptyBoard('azurlane-bosses'), revision: 4, members: ['al-a'], entries: [{ id: 'al-a', tier: 'A', note: 'kept' }, { id: 'gi-1', tier: 'B', note: '' }] }
    await blobs.write('boards/azurlane-bosses.json', new TextEncoder().encode(JSON.stringify(old)), ABSENT)
    expect((await store.board('azurlane-bosses')).state).toEqual({ ...emptyBoard('azurlane-bosses'), revision: 4, entries: [{ id: 'al-a', tier: null, note: 'kept' }] })
  })
  it('saves Uma Cyberpunk’s casting from a revision, refuses an unknown enemy or one cast twice, and puts it in the plan (P193)', async () => {
    const { blobs } = await fresh(), store = new RankerStore(blobs, () => at)
    const empty = (await store.cast('cyberpunk')).cast
    expect(empty).toEqual(emptyCast('cyberpunk'))
    const entry = { uma: '701', faction: 'f1', boss: 'al-a', subBosses: ['gi-1', null, null] }
    await expect(store.saveCast('cyberpunk', { ...empty, umas: [{ ...entry, boss: 'zz-9' }] }, catalog)).rejects.toThrow(/catalog/)
    await expect(store.saveCast('cyberpunk', { ...empty, umas: [{ ...entry, boss: 'gi-1' }] }, catalog)).rejects.toThrow(/cast once/)
    const saved = await store.saveCast('cyberpunk', { ...empty, umas: [entry] }, catalog)
    expect(saved).toMatchObject({ revision: 1, updatedAt: at.toISOString(), umas: [entry] })
    await expect(store.saveCast('cyberpunk', { ...empty, umas: [] }, catalog)).rejects.toBeInstanceOf(RankerConflict)
    await store.saveBoard('umas', { ...emptyBoard('umas'), entries: [{ id: '70101', tier: 'T1', note: '' }] }, catalog)
    const plan = await store.writePlan(catalog)
    expect(plan.enemyCasts.cyberpunk.tiers[0]).toMatchObject({ tier: 'T1', umas: [{ uma: '701', faction: 'f1', boss: { id: 'al-a', fits: false }, subBosses: [{ id: 'gi-1' }, null, null] }] })
  })
})
