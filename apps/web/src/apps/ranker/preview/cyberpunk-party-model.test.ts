import { cyberpunkBoardValues, emptyCyberpunkParties, type CyberpunkPartyEntry, type CyberpunkPartyRank } from '@uma-platform/tiers'
import { describe, expect, it } from 'vitest'
import { editCyberpunkParties, partyChoices, partyHasRelationship, partyRelationshipLinks, type PartySeat } from './cyberpunk-party-model'

const entries = new Map<string, CyberpunkPartyEntry>([
  ['70101', { identity: '701', name: 'Runner A', franchise: 'uma' }],
  ['70102', { identity: '701', name: 'Runner A', franchise: 'uma' }],
  ['gen-a', { identity: 'gen-a', name: 'Candidate A', franchise: 'genshin' }],
  ['gen-b', { identity: 'gen-b', name: 'Candidate B', franchise: 'azurlane' }],
  ['gen-c', { identity: 'gen-c', name: 'Candidate C', franchise: 'genshin' }],
])
const ranks = cyberpunkBoardValues(() => new Map<string, CyberpunkPartyRank>())
ranks.uma.set('70101', { tier: 'T1', spot: 1, eligible: true })
ranks.uma.set('70102', { tier: 'T2', spot: 1, eligible: true })
ranks.gen.set('gen-a', { tier: 'T3', spot: 2, eligible: true })
ranks.gen.set('gen-b', { tier: 'T1', spot: 1, eligible: true })
ranks.gen.set('gen-c', { tier: 'T6', spot: 1, eligible: false })
const apply = (before: ReturnType<typeof emptyCyberpunkParties>, edit: Parameters<typeof editCyberpunkParties>[1]) =>
  editCyberpunkParties(before, edit, ranks, entries)

describe('Cyberpunk Parties picker', () => {
  it('filters unplaced, eligible board members and stars favourites before placement', () => {
    const empty = emptyCyberpunkParties()
    const starred = apply(empty, { kind: 'leader', id: 'gen-a' })
    const seated = apply(starred, { kind: 'place', seat: { board: 'uma', number: 1 }, id: '70101' })
    expect(partyChoices(seated, 'uma', ranks, entries)).toEqual([])
    expect(partyChoices(seated, 'gen', ranks, entries).map(([id]) => id)).toEqual(['gen-b', 'gen-a'])
    expect(partyChoices(seated, 'gen', ranks, entries, 'T3', true).map(([id]) => id)).toEqual(['gen-a'])
    expect(partyChoices(seated, 'gen', ranks, entries, 'T1', true)).toEqual([])
    expect(apply(seated, { kind: 'place', seat: { board: 'hsr', number: 1 }, id: 'gen-a' })).toBe(seated)
  })

  it('swaps, clears and reorders without changing the other seats or leaders', () => {
    const first: PartySeat = { board: 'gen', number: 10 }, second: PartySeat = { board: 'gen', number: 11 }
    let cast = apply(emptyCyberpunkParties(), { kind: 'place', seat: first, id: 'gen-b' })
    cast = apply(cast, { kind: 'place', seat: second, id: 'gen-a' })
    expect(apply(cast, { kind: 'place', seat: second, id: 'gen-b' })).toBe(cast)
    cast = apply(cast, { kind: 'swap', seat: first, destination: 11 })
    expect(cast.parties[9]?.seats.gen).toBe('gen-a')
    expect(cast.parties[10]?.seats.gen).toBe('gen-b')
    cast = apply(cast, { kind: 'system', number: 10, system: 'nacre' })
    cast = apply(cast, { kind: 'reorder', number: 10, direction: 1 })
    expect(cast.parties[10]).toMatchObject({ number: 11, system: 'nacre', seats: { gen: 'gen-a' } })
    const cleared = apply(cast, { kind: 'place', seat: second, id: null })
    expect(cleared.parties[10]?.seats.gen).toBeNull()
    expect(cleared.parties[9]?.seats.gen).toBe('gen-b')
  })

  it('matches arrows in either direction using the stable Uma identity, and ignores a replaced seat', () => {
    const empty = emptyCyberpunkParties()
    const cast = apply(empty, { kind: 'place', seat: { board: 'uma', number: 1 }, id: '70101' })
    const joined = apply(cast, { kind: 'place', seat: { board: 'gen', number: 1 }, id: 'gen-a' })
    const party = joined.parties[0]!
    const links = [{ from: 'gen-a', to: '701' }, { from: '701', to: 'gen-b' }, { from: 'gen-a', to: 'gen-c' }]
    expect(partyRelationshipLinks(party, links, entries)).toEqual([{ from: 'gen-a', to: '70101' }])
    expect(partyHasRelationship('gen-b', party, 'gen', links, entries)).toBe(true)
    expect(partyHasRelationship('gen-c', party, 'gen', links, entries)).toBe(false)
  })
})

it('preserves hidden legacy party rows when editing party 40', () => {
  const cast = emptyCyberpunkParties()
  const last = cast.parties[39]!
  const legacy = { ...cast, parties: [...cast.parties, { ...last, number: 41, system: 'nacre' as const }] }
  expect(editCyberpunkParties(legacy, { kind: 'reorder', number: 40, direction: 1 }, ranks, entries)).toBe(legacy)
  expect(editCyberpunkParties(legacy, { kind: 'system', number: 41, system: 'arclight' }, ranks, entries)).toBe(legacy)
})
