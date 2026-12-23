
import { describe, expect, it } from 'vitest'
import { CANON_LANES, FRANCHISE_RANKINGS, UMA_TIERS, canonPlan, currentManualRelationships, emptyProfiles, franchiseAssignments, franchiseExcluded, franchiseSlots,
  franchiseSources, relationshipPickCounts, relationshipPicksFor, relationshipRoster, validateCanonRelationshipChanges,
  type CanonLaneValues, type EnemyUnit, type RankerCanon, type TierCatalog } from '@uma-platform/tiers'
import { applyEdit, automaticDraft, bandLabel, reviewFranchiseMove, seedRoster, sortRelationshipCandidates, sourceLabel, sourceTag, type PreviewState } from './model'

const outfit = (id: number) => ({
  id, title: 'Base', original: true, way: 'front' as const, strategy: { front: 'A', pace: 'B', late: 'C', end: 'D' },
  face: null, portrait: null, before: null,
})
const unit = (id: string, franchise: EnemyUnit['franchise']): EnemyUnit => ({
  id, franchise, name: id, category: 'playable', studyAvailable: false, images: {}, details: [], before: null,
})
function fixture() {
  const catalog: TierCatalog = {
    release: 'synthetic',
    umas: [
      { id: '901', name: 'Fern Rider', face: null, portrait: null, before: null, outfits: [outfit(90101), outfit(90102)] },
      { id: '902', name: 'Lake Rider', face: null, portrait: null, before: null, outfits: [outfit(90201)] },
    ],
    enemies: [unit('foe-h', 'genshin'), unit('foe-a', 'azurlane'), unit('foe-b', 'azurlane'), unit('foe-c', 'wuwa'), unit('foe-i', 'hi3'), unit('unit-n', 'nikke'),
      unit('guest-g', 'granblue'), unit('guest-k', 'arknights'), unit('guest-p', 'priconne')],
  }
  const profiles = { ...emptyProfiles(), sisters: [{ outfitId: 90102, characterId: 901, name: 'Fern Sister', age: 'Later', relation: 'Twin', profile: '' }] }
  const lanes = <T,>(value: () => T) => Object.fromEntries(CANON_LANES.map(({ id }) => [id, value()])) as CanonLaneValues<T>
  const baseline: PreviewState = { slots: { ...lanes(() => ({})), uma: { 'T1:1': '90102', 'T1:2': '90101', 'T6:1': '90201' } }, excluded: lanes(() => []), links: [] }
  const canon: RankerCanon = { schemaVersion: 1, kind: 'ranker-canon', revision: 1, source: 'synthetic', publishedAt: '2026-01-01T00:00:00Z', state: baseline,
    candidates: { ...lanes(() => []), uma: ['90101', '90102', '90201'] }, batches: UMA_TIERS.map(({ id }, i) => ({ tier: id, batch: i + 1, outfits: [] })) }
  const data = { catalog, profiles }
  return { roster: { ...seedRoster(data, canon), baseline }, data, canon }
}

it('uses neutral display labels without changing source or board keys', () => {
  const { roster } = fixture()
  expect(FRANCHISE_RANKINGS.map(({ label }) => label)).toEqual(['Group 1', 'Group 2', 'Group 3', 'Group 4', 'Group 5'])
  expect(roster.entries.get('foe-h')).toMatchObject({ source: 'genshin', subtitle: 'Group 2' })
  expect(sourceLabel('hi3')).toBe('Crossover catalog 1')
  expect(sourceTag.azurlane).toBe('Crossover 2')
})

it('keeps the Endfield list portrait and uses the larger illustration for source art', () => {
  const { data, canon } = fixture()
  data.catalog.enemies.push({ ...unit('ak-endfield-synthetic', 'arknights'), details: ['Endfield Example'],
    rarity: '6★', images: { face: 'face.webp', art: 'portrait.webp', splash: 'illustration.webp' } })
  expect(seedRoster(data, canon).entries.get('ak-endfield-synthetic')).toMatchObject({
    face: 'face.webp', art: 'portrait.webp', render: 'illustration.webp', rarity: '6★',
  })
})

describe('franchise rankings', () => {
  it('carries every Uma placement forward and starts the other boards with ordered franchise pools and no picks', () => {
    const { roster: { baseline } } = fixture()
    expect(franchiseSlots(baseline, 'uma')).toEqual(baseline.slots.uma)
    for (const { id, source } of FRANCHISE_RANKINGS.slice(1)) {
      expect(franchiseSlots(baseline, id)).toEqual({})
      expect(franchiseSources(id)).toEqual([source, 'hi3', 'azurlane', 'granblue', 'arknights', 'priconne'])
    }
  })

  it('keeps crossover picks out of the Umas’ own slots and leaves neighboring slots in place after deranking', () => {
    const { roster } = fixture()
    const original = roster.baseline
    const ranked = applyEdit(roster, original, { kind: 'franchise-place', board: 'uma', id: 'foe-a', from: null, at: 'T1:3', replace: null })
    expect(ranked.slots).toEqual(original.slots)
    expect(franchiseSlots(ranked, 'uma')['T1:3']).toBe('foe-a')
    const gen = applyEdit(roster, ranked, { kind: 'franchise-place', board: 'gen', id: 'foe-b', from: null, at: 'T1:3', replace: null })
    const placed = applyEdit(roster, gen, { kind: 'franchise-place', board: 'gen', id: 'foe-h', from: null, at: 'T1:1', replace: null })
    const deranked = applyEdit(roster, placed, { kind: 'franchise-place', board: 'gen', id: 'foe-h', from: 'T1:1', at: 'shortlist', replace: null })
    expect(franchiseSlots(deranked, 'gen')).toEqual({ 'T1:3': 'foe-b' })
    expect(franchiseSlots(deranked, 'uma')).toEqual(franchiseSlots(ranked, 'uma'))
    expect(applyEdit(roster, deranked, { kind: 'franchise-place', board: 'gen', id: 'foe-c', from: null, at: 'T1:1', replace: null })).toBe(deranked)
  })

  it.each(['foe-a', 'foe-i', 'guest-g', 'guest-k', 'guest-p'])('holds a stale cross-board pick for review and frees it when deranked (%s)', (id) => {
    const { roster } = fixture()
    const pick = { kind: 'franchise-place', board: 'uma', id, from: null, at: 'T1:3', replace: null } as const
    const second = { ...pick, board: 'gen' } as const
    const ranked = applyEdit(roster, roster.baseline, pick)
    expect(franchiseAssignments(ranked).get(id)).toEqual(['uma'])
    expect(applyEdit(roster, ranked, second)).toBe(ranked)
    expect(automaticDraft(roster, ranked, [second])).toEqual({ state: ranked, edits: [], conflicts: [second] })
    expect(reviewFranchiseMove(roster, ranked, second)).toBeNull()
    const unranked = applyEdit(roster, ranked, { ...pick, from: pick.at, at: 'shortlist' })
    expect(franchiseAssignments(unranked).has(id)).toBe(false)
    const moved = automaticDraft(roster, unranked, [second])
    expect(moved.conflicts).toEqual([])
    expect(franchiseAssignments(moved.state).get(id)).toEqual(['gen'])
  })

  it('excludes an individual crossover on all five boards and restores it to Unranked without shifting other picks', () => {
    const { roster } = fixture()
    const uma = applyEdit(roster, roster.baseline, { kind: 'franchise-place', board: 'uma', id: 'foe-a', from: null, at: 'T1:3', replace: null })
    const neighbor = applyEdit(roster, uma, { kind: 'franchise-place', board: 'hsr', id: 'foe-b', from: null, at: 'T1:7', replace: null })
    const marked = applyEdit(roster, neighbor, { kind: 'franchise-place', board: 'gen', id: 'foe-a', from: null, at: 'out', replace: null })
    for (const { id } of FRANCHISE_RANKINGS) expect(franchiseExcluded(marked, id)).toContain('foe-a')
    expect(franchiseSlots(marked, 'uma')).toEqual(roster.baseline.slots.uma)
    expect(franchiseSlots(marked, 'hsr')).toEqual({ 'T1:7': 'foe-b' })
    expect(marked.slots).toEqual(roster.baseline.slots)
    expect(applyEdit(roster, marked, { kind: 'franchise-place', board: 'hsr', id: 'foe-a', from: null, at: 'T1:6', replace: null })).toBe(marked)
    const restored = applyEdit(roster, marked, { kind: 'franchise-place', board: 'zzz', id: 'foe-a', from: null, at: 'shortlist', replace: null })
    for (const { id } of FRANCHISE_RANKINGS) expect(franchiseExcluded(restored, id)).not.toContain('foe-a')
    expect(restored.franchiseRankings).toEqual(marked.franchiseRankings)
  })

  it('flags a primary-franchise character only on its home board', () => {
    const { roster } = fixture()
    const marked = applyEdit(roster, roster.baseline, { kind: 'franchise-place', board: 'gen', id: 'foe-h', from: null, at: 'out', replace: null })
    expect(franchiseExcluded(marked, 'gen')).toEqual(['foe-h'])
    expect(franchiseExcluded(marked, 'uma')).not.toContain('foe-h')
    expect(marked.slots).toEqual(roster.baseline.slots)
  })

  it('saves moves, flags and restores in the order they were made', () => {
    const { roster } = fixture()
    const base = applyEdit(roster, roster.baseline, {
      kind: 'franchise-place', board: 'uma', id: 'foe-a', from: null, at: 'T1:3', replace: null,
    })
    const move = { kind: 'franchise-place', board: 'uma', id: 'foe-a', from: 'T1:3', at: 'T1:4', replace: null } as const
    const unrelated = { kind: 'franchise-place', board: 'gen', id: 'foe-h', from: null, at: 'T1:6', replace: null } as const
    const flag = { ...move, from: 'T1:4', at: 'out' } as const
    const saved = automaticDraft(roster, base, [move, unrelated, flag])
    expect(saved.edits).toEqual([move, unrelated, flag])
    expect(saved.state.slots.uma).toEqual(roster.baseline.slots.uma)
    expect(franchiseSlots(saved.state, 'uma')['T1:4']).toBeUndefined()
    expect(franchiseSlots(saved.state, 'gen')).toEqual({ 'T1:6': 'foe-h' })
    expect(franchiseExcluded(saved.state, 'zzz')).toContain('foe-a')
    expect(automaticDraft(roster, saved.state, [flag])).toEqual({ state: saved.state, edits: [flag], conflicts: [] })

    const restore = { kind: 'franchise-place', board: 'zzz', id: 'foe-a', from: null, at: 'shortlist', replace: null } as const
    const restored = automaticDraft(roster, saved.state, [unrelated, restore])
    expect(restored.edits).toEqual([unrelated, restore])
    expect(franchiseExcluded(restored.state, 'uma')).not.toContain('foe-a')
    expect(restored.state.franchiseRankings).toEqual(saved.state.franchiseRankings)
  })

  it('auto-saves placements and deranking across all five boards', () => {
    const { roster } = fixture()
    const picks = { uma: 'foe-i', gen: 'foe-h', hsr: 'foe-a', wuwa: 'foe-c', zzz: 'foe-b' }
    const initial = FRANCHISE_RANKINGS.map(({ id: board }) => ({
      kind: 'franchise-place' as const, board, id: picks[board], from: null, at: 'T2:1' as const, replace: null,
    }))
    const drafted = automaticDraft(roster, roster.baseline, initial)
    expect(drafted.edits).toEqual(initial)
    for (const { id } of FRANCHISE_RANKINGS) expect(franchiseSlots(drafted.state, id)['T2:1']).toBe(picks[id])

    const next = initial.map((edit) => ({ ...edit, from: edit.at, at: 'shortlist' as const }))
    const deranked = automaticDraft(roster, drafted.state, next)
    expect(deranked.edits).toEqual(next)
    for (const { id } of FRANCHISE_RANKINGS) expect(franchiseSlots(deranked.state, id)['T2:1']).toBeUndefined()
  })

  it('keeps a conflicting move and later moves on its board until review, while saving independent boards', () => {
    const { roster } = fixture()
    const cloud = applyEdit(roster, roster.baseline, {
      kind: 'franchise-place', board: 'gen', id: 'foe-b', from: null, at: 'T2:1', replace: null,
    })
    const blocked = { kind: 'franchise-place', board: 'gen', id: 'foe-h', from: null, at: 'T2:1', replace: null } as const
    const follows = { ...blocked, id: 'foe-b', at: 'T2:2' } as const
    const independent = { ...blocked, board: 'wuwa', id: 'foe-c' } as const
    const draft = automaticDraft(roster, cloud, [blocked, follows, independent])
    expect(draft.conflicts).toEqual([blocked])
    expect(draft.edits).toEqual([independent])
    expect(franchiseSlots(draft.state, 'gen')).toEqual({ 'T2:1': 'foe-b' })
    expect(franchiseSlots(draft.state, 'wuwa')).toEqual({ 'T2:1': 'foe-c' })

    const revised = reviewFranchiseMove(roster, draft.state, blocked)
    expect(revised).toEqual({ ...blocked, replace: 'foe-b' })
    const saved = automaticDraft(roster, draft.state, [revised!, follows])
    expect(saved.conflicts).toEqual([])
    expect(franchiseSlots(saved.state, 'gen')).toEqual({ 'T2:1': 'foe-h', 'T2:2': 'foe-b' })
    expect(automaticDraft(roster, saved.state, [follows]).edits).toEqual([follows])
  })
})

describe('the roster', () => {
  it('names a sister as herself and the tiers as Tier 1–4 and DLC 1–4', () => {
    const { roster } = fixture()
    expect(roster.entries.get('90102')?.identity).toBe('s90102')
    expect(['T1', 'T4', 'T5', 'T8'].map((tier) => bandLabel(tier as 'T1'))).toEqual(['Tier 1', 'Tier 4', 'DLC 1', 'DLC 4'])
  })
  it('knows a character by her source, never by a role from an old board (UC60)', () => {
    for (const entry of fixture().roster.entries.values()) expect(`${entry.name} ${entry.subtitle}`).not.toMatch(/boss|lieutenant|\bkey\b/i)
  })
})

describe('relationships', () => {
  it('lists relationship characters in numeric tier and spot order from shuffled placements', () => {
    const { roster } = fixture()
    roster.entries.set('foe-z', { ...roster.entries.get('foe-h')!, id: 'foe-z', identity: 'foe-z', name: 'Foe z' })
    const state = { ...roster.baseline, franchiseRankings: { gen: { 'T1:10': 'foe-a', 'T2:1': 'foe-h', 'T1:2': 'foe-z' } }, slots: {
      ...roster.baseline.slots,
      uma: { 'T2:1': '90201', 'T1:10': '90102', 'T1:2': '90101' },
      human: { 'T1:10': 'foe-c', 'T2:1': 'foe-h', 'T1:2': 'foe-z' },
    } }
    const ranked = relationshipRoster(state, roster.entries)
    expect(ranked.filter(({ board }) => board === 'gen').map(({ entry }) => entry.id)).toEqual(['foe-z', 'foe-a', 'foe-h'])
    expect(ranked.filter(({ board }) => board === 'uma').map(({ entry }) => entry.id)).toEqual(['90101', '90102', '90201'])
    expect(ranked.some(({ entry }) => entry.id === 'foe-c')).toBe(false)
  })

  it('keeps the selected board first, then sorts both sections by how often each character is picked', () => {
    const { roster } = fixture()
    const state = { ...roster.baseline, franchiseRankings: {
      gen: { 'T1:1': 'foe-h', 'T2:1': 'foe-a' }, hsr: { 'T1:4': 'foe-b' }, wuwa: { 'T2:1': 'foe-c' },
    } } as const
    const candidates = relationshipRoster(state, roster.entries)
    const counts = new Map([['foe-h', 1], ['foe-a', 2], ['foe-b', 6], ['foe-c', 9], ['901', 6]])
    expect(sortRelationshipCandidates(candidates, 'gen', counts).map(({ entry }) => entry.identity))
      .toEqual(['foe-a', 'foe-h', 'foe-c', '901', 'foe-b', 's90102'])
  })

  it('allows a cross-board pick and removes it from the editor when an endpoint leaves the main tiers', () => {
    const { roster } = fixture()
    const link = { from: 's90102', to: 'foe-h' } as const
    const initial: PreviewState = { ...roster.baseline, relationshipPicks: [], franchiseRankings: { gen: { 'T1:1': 'foe-h' } } }
    expect(applyEdit(roster, initial, { kind: 'link', from: 's90102', to: '902' })).toBe(initial)
    const start = applyEdit(roster, initial, { kind: 'link', ...link })
    expect(start.relationshipPicks).toEqual([link])
    expect(applyEdit(roster, start, { kind: 'link', ...link })).toBe(start)
    const next = applyEdit(roster, start, { kind: 'franchise-place', board: 'uma', id: '90102', from: 'T1:1', at: 'out', replace: null })
    const active = new Set(relationshipRoster(next, roster.entries).map(({ entry }) => entry.identity))
    expect(next.relationshipPicks).toEqual([link])
    expect(relationshipPicksFor(next, roster.entries)).toEqual([])
    expect(relationshipPickCounts(next.relationshipPicks!, active).get('foe-h')).toBeUndefined()
  })

  it('caps new manual picks at three, allows a shared target and rejects reverse picks and edits on mapped lanes', () => {
    const first = ['a', 'b', 'c'].map((to) => ({ lane: 'uma' as const, from: 'first', to }))
    const other = { lane: 'uma', from: 'second', to: 'a' } as const
    const fourth = { lane: 'uma', from: 'first', to: 'd' } as const
    const reverse = { lane: 'uma', from: 'a', to: 'first' } as const
    const legacy = { lane: 'elf-a', from: 'one', to: 'two' } as const
    expect(() => validateCanonRelationshipChanges([], [...first, other])).not.toThrow()
    for (const link of [fourth, reverse, legacy]) {
      expect(() => validateCanonRelationshipChanges(first, [...first, link])).toThrow(/three manual relationships/)
    }
    const previous = [...first, fourth, reverse, legacy]
    expect(() => validateCanonRelationshipChanges(previous, [...previous, other])).not.toThrow()
    expect(currentManualRelationships(previous)).toEqual(first)
  })

  it('auto-saves confirmed links after a retry', () => {
    const { roster } = fixture()
    const base = roster.baseline
    const link = { kind: 'link', from: 's90102', to: '901' } as const
    const first = automaticDraft(roster, base, [link])
    expect(first.edits).toEqual([link])
    expect(first.state.slots.uma).toBe(base.slots.uma)
    expect(first.state.relationshipPicks?.find(({ from }) => from === 's90102')).toEqual({ from: 's90102', to: '901' })
    expect(automaticDraft(roster, first.state, [link])).toEqual({ edits: [link], state: first.state, conflicts: [] })
    const reverse = { kind: 'link', from: '901', to: 's90102' } as const
    expect(automaticDraft(roster, first.state, [reverse]).edits).toEqual([])
    const flag = { kind: 'franchise-place', board: 'gen', id: 'foe-a', from: null, at: 'out', replace: null } as const
    expect(automaticDraft(roster, base, [{ ...link, to: 'missing' }, flag]).edits).toEqual([flag])
  })

  it('allows franchise-to-franchise picks between ranked characters only', () => {
    const { roster } = fixture()
    const state: PreviewState = { ...roster.baseline, relationshipPicks: [], franchiseRankings: {
      gen: { 'T1:1': 'foe-h' }, wuwa: { 'T1:1': 'foe-c' },
    } }
    const link = { from: 'foe-h', to: 'foe-c' } as const
    expect(applyEdit(roster, state, { kind: 'link', ...link }).relationshipPicks).toContainEqual(link)
    expect(applyEdit(roster, state, { kind: 'link', ...link, to: 'foe-a' })).toBe(state)
    expect(applyEdit(roster, state, { kind: 'link', ...link, to: 'unit-n' })).toBe(state)
  })

  it('counts repeated targets once per relationship and exports the saved picks', () => {
    const { roster, data, canon } = fixture()
    const state: PreviewState = { ...roster.baseline, relationshipPicks: [{ from: 'foe-a', to: 's90102' }], franchiseRankings: { gen: { 'T1:5': 'foe-a', 'T1:1': 'foe-h' } } }
    const cleared = applyEdit(roster, state, { kind: 'unlink', from: 'foe-a', to: 's90102' })
    const replaced = applyEdit(roster, cleared, { kind: 'link', from: 'foe-a', to: '901' })
    const shared = applyEdit(roster, replaced, { kind: 'link', from: 'foe-h', to: '901' })
    const eligible = new Set(relationshipRoster(shared, roster.entries).map(({ entry }) => entry.identity))
    expect(relationshipPickCounts(shared.relationshipPicks!, eligible).get('901')).toBe(2)
    expect(applyEdit(roster, shared, { kind: 'link', from: '901', to: 'foe-a' })).toBe(shared)
    expect(applyEdit(roster, shared, { kind: 'link', from: 'foe-a', to: 'foe-c' })).toBe(shared)
    const exportLinks = canonPlan({ ...canon, state: shared }, data.catalog, data.profiles).relationshipMap.links
    expect(exportLinks.filter(({ to }) => to === '901')).toHaveLength(2)
    expect(exportLinks).not.toContainEqual(expect.objectContaining({ from: 'foe-a', to: 's90102' }))
  })

})
