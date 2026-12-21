import { describe, expect, it } from 'vitest'
import {
  BOARDS, bestStyles, boardStats, buildCatalog, defaultOutfit, emptyBoard, emptyLegacy, emptyProfiles, identities, leadOutfit, outfitPick, parseBoard, parseEnemyImport,
  parseLegacy, parseProfiles, playstyleCounts, playstyleOf, pools, profileProblems, rankedIdentities, setDefaultOutfit, sisterId, tierPlan, tiersOf, wayOf,
  type BoardId, type BoardStates, type EnemyUnit, type TierCatalog, type UmaCharacter, type UmaProfiles, type Way,
} from './index.js'

// Invented records only: no master data, no franchise names, no images.
const grades = { front: 'A', pace: 'B', late: 'C', end: 'G' }
const uma = (id: string, outfits: number[], ways: Way[] = []): UmaCharacter => ({
  id, name: `Runner ${id}`, face: null, portrait: null, before: null,
  outfits: outfits.map((o, i) => ({ id: o, title: `Look ${o}`, original: o % 100 === 1, way: ways[i] ?? 'front', strategy: grades, face: null, portrait: null, before: null })),
})
const unit = (id: string, franchise: EnemyUnit['franchise'], category: EnemyUnit['category'] = 'regular'): EnemyUnit => ({
  id, name: `Foe ${id}`, franchise, category, studyAvailable: false, images: {}, details: [], before: null,
})
const catalog: TierCatalog = {
  release: 'synthetic',
  umas: [uma('701', [70101, 70102, 70103], ['front', 'late', 'pace']), uma('702', [70201], ['pace']), uma('703', [70301], ['late-end']), uma('704', [70401, 70402])],
  enemies: [
    unit('al-a', 'azurlane', 'boss'), unit('al-b', 'azurlane', 'boss'), unit('al-c', 'azurlane', 'key'), unit('al-d', 'azurlane'),
    unit('gi-1', 'genshin', 'playable'), unit('gi-2', 'genshin', 'playable'), unit('ww-1', 'wuwa', 'playable'), unit('hsr-1', 'hsr', 'playable'), unit('zzz-1', 'zzz', 'playable'),
    unit('hi3-1', 'hi3', 'playable'), unit('hi3-2', 'hi3', 'playable'), unit('nk-1', 'nikke'),
  ],
}
/** Runner 701's third look is her sister. */
const profiles: UmaProfiles = { ...emptyProfiles(), sisters: [{ outfitId: 70103, characterId: 701, name: 'Sister 701', relation: 'younger sister', age: 'an invented age', profile: 'Invented.' }] }
const empty = (): BoardStates => Object.fromEntries(BOARDS.map((b) => [b.id, emptyBoard(b.id)])) as BoardStates
const ids = (states: BoardStates, board: BoardId, p = profiles) => pools(catalog, states, p)[board].map((m) => m.id)

describe('the scales (P131)', () => {
  it('gives Playable Umas ten straight tiers and F, and Uma NPCs SSS to F', () => {
    expect(tiersOf('umas').map((t) => t.id)).toEqual(['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'F'])
    expect(tiersOf('npcs').map((t) => t.id)).toEqual(['SSS', 'SS', 'S', 'A', 'B', 'F'])
  })
  it('has no board for bosses or enemies (UC60)', () => {
    expect(BOARDS.map((b) => b.id)).toEqual(['umas', 'npcs'])
    expect(() => parseBoard({ ...emptyBoard('npcs'), board: 'genshin-bosses' })).toThrow(/tier board/)
  })
})

describe('pools', () => {
  it('puts every outfit on Playable Umas, and brings a character down to NPCs when none of her own outfits is ranked', () => {
    const states = empty()
    expect(ids(states, 'umas')).toEqual(['70101', '70102', '70103', '70201', '70301', '70401', '70402'])
    states.umas.entries = [{ id: '70102', tier: 'T3', note: '' }, { id: '70201', tier: 'T10', note: '' }]
    expect(ids(states, 'npcs')).toEqual(['703', '704'])
    // A sister's outfit ranks for the sister: her sister still comes down to NPCs.
    states.umas.entries = [{ id: '70103', tier: 'T1', note: '' }]
    expect(ids(states, 'npcs')).toEqual(['701', '702', '703', '704'])
    expect(pools(catalog, states, profiles).npcs[0]).toEqual({ id: '701', via: 'umas', viaTier: null })
  })
  it('counts every Playable tier as cast, SSS to A on Uma NPCs', () => {
    const states = empty()
    states.umas.entries = [{ id: '70101', tier: 'T1', note: '' }, { id: '70201', tier: 'T10', note: '' }]
    expect(boardStats(pools(catalog, states, profiles).umas, states.umas)).toMatchObject({ pool: 7, ranked: 2, cast: 2, tiers: { T1: 1, T10: 1, T5: 0 } })
    states.npcs.entries = [{ id: '703', tier: 'SSS', note: '' }, { id: '704', tier: 'B', note: '' }]
    expect(boardStats(pools(catalog, states, profiles).npcs, states.npcs)).toMatchObject({ ranked: 2, cast: 1 })
  })
})

describe('tier F on Playable Umas (P133)', () => {
  it('is not a batch or the cast: her character still comes down to NPCs, and she sorts after the unranked', () => {
    const states = empty()
    states.umas.entries = [{ id: '70101', tier: 'F', note: '' }, { id: '70102', tier: 'F', note: '' }, { id: '70201', tier: 'T2', note: '' }]
    expect(boardStats(pools(catalog, states, profiles).umas, states.umas)).toMatchObject({ ranked: 3, cast: 1, tiers: { F: 2, T2: 1 } })
    expect(ids(states, 'npcs')).toEqual(['701', '703', '704'])
    expect(rankedIdentities(catalog, states, profiles).map((i) => `${i.id}:${i.tier ?? '-'}`)).toEqual(['702:T2', '703:-', '704:-', 's70103:-', '701:F'])
    const plan = tierPlan(catalog, states, profiles, 'x')
    expect(plan.identities.find((i) => i.id === '701')).toMatchObject({ tier: 'F', batch: null, notUsed: true })
    expect(plan.batches.flatMap((b) => b.outfits)).toEqual([70201])
    expect(plan.playableTiers.at(-1)).toBe('F')
  })
})

describe('files', () => {
  it('round-trips a board and rejects malformed ones', () => {
    const board = { ...emptyBoard('npcs'), entries: [{ id: '703', tier: 'S', note: '' }] }
    expect(parseBoard(JSON.parse(JSON.stringify(board)) as unknown, 'npcs')).toEqual(board)
    for (const bad of [
      { ...board, schemaVersion: 2 }, { ...board, board: 'elsewhere' }, { ...board, revision: -1 },
      { ...board, entries: [{ id: '703', tier: 'T1', note: '' }] }, { ...board, entries: [{ id: '../x', tier: 'S', note: '' }] },
      { ...board, entries: [{ id: '703', tier: 'S', note: '' }, { id: '703', tier: 'F', note: '' }] },
    ]) expect(() => parseBoard(bad, 'npcs')).toThrow()
  })
  it('takes Playable Umas as schema 2, outfit ids and T1 to T10 only', () => {
    const board = { ...emptyBoard('umas'), entries: [{ id: '70101', tier: 'T4', note: 'x' }] }
    expect(parseBoard(JSON.parse(JSON.stringify(board)) as unknown, 'umas')).toEqual(board)
    expect(() => parseBoard({ ...board, schemaVersion: 1 }, 'umas')).toThrow(/schemaVersion 2/)
    expect(() => parseBoard({ ...board, entries: [{ id: '70101', tier: 'SS', note: '' }] }, 'umas')).toThrow(/T1 to T10/)
    expect(() => parseBoard({ ...board, entries: [{ id: 'gi-1', tier: 'T1', note: '' }] }, 'umas')).toThrow()
    expect(() => parseBoard({ ...board, entries: [{ id: '70101', tier: 'T1', note: '', outfit: 70101 }] }, 'umas')).toThrow()
  })
  it('round-trips profiles and rejects malformed ones', () => {
    const p = { ...profiles, characters: { '704': { defaultOutfit: 70402, way: 'late' as const } } }
    expect(parseProfiles(JSON.parse(JSON.stringify(p)) as unknown)).toEqual(p)
    expect(() => parseProfiles({ ...p, sisters: [...p.sisters, p.sisters[0]] })).toThrow(/unique/)
    expect(() => parseProfiles({ ...p, characters: { x: {} } })).toThrow()
    expect(profileProblems(p, catalog)).toEqual([])
    expect(profileProblems({ ...p, characters: { '701': { defaultOutfit: 70103 } } }, catalog)).toEqual(['Character 701: default outfit 70103 belongs to a sister.'])
    expect(profileProblems({ ...p, sisters: [{ ...p.sisters[0]!, characterId: 702 }] }, catalog)).toHaveLength(1)
  })
  it('reads the franchise imports’ own image paths only', () => {
    const imported = { schemaVersion: 1, kind: 'enemy-import', franchise: 'genshin', source: 's', filter: 'f', importedAt: '2026-01-01', units: [{ id: 'gi-1', name: 'A', category: 'playable', details: [], images: { face: 'assets/enemies/gi-1-face.0a1b2c3d.webp' } }] }
    // A file written before UC60 names the folder's old path; the catalog never hands it on.
    expect(parseEnemyImport(imported).units[0]?.images.face).toBe('assets/cast/gi-1-face.0a1b2c3d.webp')
    const current = { ...imported, units: [{ ...imported.units[0], images: { face: 'assets/cast/gi-1-face.0a1b2c3d.webp' } }] }
    expect(parseEnemyImport(current).units[0]?.images.face).toBe('assets/cast/gi-1-face.0a1b2c3d.webp')
    expect(() => parseEnemyImport({ ...imported, units: [{ ...imported.units[0], images: { face: 'assets/cast/gi-2-face.0a1b2c3d.webp' } }] })).toThrow()
    expect(() => parseEnemyImport({ ...imported, units: [{ ...imported.units[0], images: { face: '../secret.webp' } }] })).toThrow()
  })
})

describe('identities and profiles (P131)', () => {
  it('makes a sister her own identity, with her outfit off her sister’s list', () => {
    const list = identities(catalog, profiles)
    expect(list.map((i) => i.id)).toEqual(['701', '702', '703', '704', sisterId(70103)])
    expect(list[0]!.outfits.map((o) => o.id)).toEqual([70101, 70102])
    expect(list[4]).toMatchObject({ name: 'Sister 701', characterId: '701', defaultOutfit: 70103, outfits: [{ id: 70103 }] })
  })
  it('locks in a default outfit of her own, never a sister’s, and her playstyle follows it', () => {
    const runner = catalog.umas[0]!
    expect(defaultOutfit(runner, profiles)?.id).toBe(70101)
    expect(setDefaultOutfit(profiles, runner, 70103)).toBe(profiles)
    const picked = setDefaultOutfit(profiles, runner, 70102)
    expect(picked.characters['701']).toEqual({ defaultOutfit: 70102 })
    expect([defaultOutfit(runner, picked)?.id, outfitPick(runner, picked), playstyleOf(runner, picked)]).toEqual([70102, 70102, 'late'])
    expect(playstyleOf(runner, { ...picked, characters: { '701': { defaultOutfit: 70102, way: 'front' } } })).toBe('front')
    // A playstyle only a sister's outfit has isn't hers to pick.
    expect(playstyleOf(runner, { ...picked, characters: { '701': { defaultOutfit: 70102, way: 'pace' } } })).toBe('late')
  })
  it('orders identities by their best-ranked outfit, then the unranked by name', () => {
    const states = empty()
    states.umas.entries = [{ id: '70301', tier: 'T1', note: '' }, { id: '70103', tier: 'T1', note: '' }, { id: '70102', tier: 'T2', note: '' }, { id: '70101', tier: 'T5', note: '' }]
    const ranked = rankedIdentities(catalog, states, profiles)
    expect(ranked.map((i) => `${i.id}:${i.tier ?? '-'}`)).toEqual(['703:T1', 's70103:T1', '701:T2', '702:-', '704:-'])
    expect(ranked[2]!.ranked).toEqual([{ outfitId: 70102, tier: 'T2', order: 3 }, { outfitId: 70101, tier: 'T5', order: 4 }])
  })
})

describe('the plan', () => {
  it('writes each outfit with its identity and batch, the identities in ranking order, and the ten batches', () => {
    const states = empty()
    states.umas.entries = [{ id: '70103', tier: 'T1', note: '' }, { id: '70101', tier: 'T1', note: 'x' }, { id: '70201', tier: 'T3', note: '' }]
    const plan = tierPlan(catalog, states, profiles, '2026-01-01T00:00:00.000Z')
    expect(plan).toMatchObject({ schemaVersion: 2, umaTiers: ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10'] })
    const playable = plan.boards.find((b) => b.id === 'umas')!
    expect(playable.order[0]).toMatchObject({ order: 1, id: '70103', tier: 'T1', batch: 1, name: 'Sister 701', identity: 's70103', sister: true, characterId: 701, playstyle: 'pace' })
    expect(playable.order[2]).toMatchObject({ id: '70201', batch: 3, name: 'Runner 702', sister: false })
    expect(plan.identities.slice(0, 3).map((i) => `${i.id}:${i.batch}`)).toEqual(['s70103:1', '701:1', '702:3'])
    expect(plan.identities[0]).toMatchObject({ sister: { relation: 'younger sister', age: 'an invented age' } })
    expect(plan.batches.slice(0, 3)).toEqual([{ batch: 1, tier: 'T1', outfits: [70103, 70101] }, { batch: 2, tier: 'T2', outfits: [] }, { batch: 3, tier: 'T3', outfits: [70201] }])
    expect(plan.boards.find((b) => b.id === 'npcs')!.unranked.map((e) => e.id)).toEqual(['703', '704'])
    expect(playstyleCounts(catalog, states, profiles).umas.T1).toMatchObject({ front: 1, pace: 1 })
    // The plan casts nobody as a boss, a sub-boss or a lieutenant (UC60).
    expect(plan).not.toHaveProperty('enemyCasts')
    expect(Object.keys(plan.partyCasts)).toEqual(['cyberpunk'])
    expect(plan.boards.map((b) => b.id)).toEqual(['umas', 'npcs'])
  })
})

describe('the catalog', () => {
  it('builds characters from the release with their outfits original first, and enemies from the catalog and imports', () => {
    const legacy = { ...emptyLegacy(), outfits: [{ outfitId: 90102, characterId: 901, tier: 'A1' }], characters: [{ characterId: 901, tier: 'SS' as const }] }
    const built = buildCatalog({
      release: 'r1',
      characters: [{ id: 901, name: { ja: 'J', en: 'Runner 901', global: null } }],
      outfits: [
        { id: 90102, characterId: 901, title: { ja: 'j', en: 'Second', global: null }, variant: 'summer', aptitudes: { strategy: { front: 'G', pace: 'A', late: 'A', end: 'B' } } as never },
        { id: 90101, characterId: 901, title: { ja: 'j', en: 'First', global: null }, variant: null, aptitudes: { strategy: { front: 'A', pace: 'B', late: 'C', end: 'D' } } as never },
      ],
      art: { atlases: {}, images: {
        'outfit-faces': { '90101': { path: 'art/outfit-faces/90101.0a1b2c3d.webp', width: 192, height: 192 } },
        'outfit-renders': { '90101': { path: 'art/outfit-renders/90101.0a1b2c3d.webp', width: 768, height: 1024 } },
      } } as never,
      enemies: null, imports: [], legacy: parseLegacy(JSON.parse(JSON.stringify(legacy)) as unknown),
    })
    expect(built.umas).toEqual([expect.objectContaining({ id: '901', name: 'Runner 901', before: 'SS', face: 'art/outfit-faces/90101.0a1b2c3d.webp' })])
    expect(built.umas[0]!.outfits.map((o) => [o.id, o.way, o.before])).toEqual([[90101, 'front', null], [90102, 'pace-late', 'S']])
    expect(built.umas[0]!.outfits[0]).toMatchObject({ portrait: 'art/outfit-faces/90101.0a1b2c3d.webp', render: 'art/outfit-renders/90101.0a1b2c3d.webp' })
    expect(leadOutfit(built.umas[0]!.outfits)?.id).toBe(90102)
  })
  it('reads a playstyle from the best running-style grades, ties included', () => {
    expect(bestStyles({ front: 'A', pace: 'S', late: 'S', end: 'B' })).toEqual(['pace', 'late'])
    expect(wayOf({ front: 'B', pace: 'B', late: 'A', end: 'A' })).toBe('late-end')
  })
})
