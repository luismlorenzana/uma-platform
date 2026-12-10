import { describe, expect, it } from 'vitest'
import { cyberpunkPartyPlan, cyberpunkPartyRanks, emptyCyberpunkParties, parseCyberpunkParties, validateCyberpunkParties,
  type CyberpunkPartyEntry } from './cyberpunk-parties.js'
import type { CanonState } from './ranker-canon.js'

const state: CanonState = {
  slots: { uma: { 'T1:1': '70101', 'T4:1': '70102' }, human: {}, 'elf-a': {}, 'elf-b': {}, 'aasimar': {}, enemies: {} },
  excluded: { uma: [], human: [], 'elf-a': [], 'elf-b': [], 'aasimar': [], enemies: [] },
  links: [],
  franchiseRankings: { uma: { 'T5:7': 'az-demo' }, gen: { 'T2:1': 'gen-demo', 'T6:1': 'dlc-demo' }, zzz: { 'T1:3': 'hi-demo' } },
  franchiseExcluded: { crossovers: ['hi-demo'] },
}
const entries = new Map<string, CyberpunkPartyEntry>([
  ['70101', { identity: '701', name: 'Runner One', franchise: 'uma' }],
  ['70102', { identity: '701', name: 'Runner One', franchise: 'uma' }],
  ['az-demo', { identity: 'az-demo', name: 'Crossover A', franchise: 'azurlane' }],
  ['gen-demo', { identity: 'gen-demo', name: 'Candidate G', franchise: 'genshin' }],
  ['dlc-demo', { identity: 'dlc-demo', name: 'Parked G', franchise: 'genshin' }],
  ['hi-demo', { identity: 'hi-demo', name: 'Crossover B', franchise: 'hi3' }],
])
const ranks = cyberpunkPartyRanks(state)

describe('Cyberpunk party casts', () => {
  it('starts with exactly fifty empty ordered parties, and checks keys, systems and uniqueness', () => {
    const cast = emptyCyberpunkParties()
    expect(parseCyberpunkParties({ ...cast, parties: [...cast.parties].reverse() })).toEqual(cast)
    expect(cast.parties[49]).toEqual({ number: 50, system: null, seats: { uma: null, gen: null, hsr: null, wuwa: null, zzz: null } })
    expect(() => parseCyberpunkParties({ ...cast, parties: cast.parties.slice(1) })).toThrow(/50/)
    expect(() => parseCyberpunkParties({ ...cast, leaders: ['demo', 'demo'] })).toThrow(/unique leader/)
    expect(() => parseCyberpunkParties({ ...cast, parties: [{ ...cast.parties[0], system: 'unknown' }, ...cast.parties.slice(1)] }))
      .toThrow(/home system/)
    cast.parties[0]!.seats.gen = 'demo'
    cast.parties[1]!.seats.hsr = 'demo'
    expect(() => parseCyberpunkParties(cast)).toThrow(/only one/)
  })

  it('validates exact board IDs and ingroup crossovers while excluding DLC and Not Using', () => {
    const empty = emptyCyberpunkParties(), next = emptyCyberpunkParties()
    next.parties[0]!.seats.uma = 'az-demo'
    next.parties[0]!.seats.gen = 'gen-demo'
    next.leaders = ['70101']
    expect(() => validateCyberpunkParties(next, empty, ranks, entries)).not.toThrow()
    next.parties[0]!.seats.gen = 'dlc-demo'
    expect(() => validateCyberpunkParties(next, empty, ranks, entries)).toThrow(/GEN seats/)
    next.parties[0]!.seats.gen = null
    next.parties[0]!.seats.zzz = 'hi-demo'
    expect(() => validateCyberpunkParties(next, empty, ranks, entries)).toThrow(/ZZZ seats/)
    next.parties[0]!.seats.zzz = '701'
    expect(() => validateCyberpunkParties(next, empty, ranks, entries)).toThrow(/ZZZ seats/)
    next.parties[0]!.seats.zzz = null
    next.leaders = ['dlc-demo']
    expect(() => validateCyberpunkParties(next, empty, ranks, entries)).toThrow(/New leaders/)
    next.leaders = []
    next.parties[0]!.seats.uma = '70101'
    next.parties[1]!.seats.uma = '70102'
    expect(() => validateCyberpunkParties(next, empty, ranks, entries)).toThrow(/only one/)
  })

  it('preserves old seats after rankings change and reports live balance by board and system', () => {
    const cast = emptyCyberpunkParties()
    cast.leaders = ['70101', 'az-demo']
    cast.parties[10]!.seats.gen = 'dlc-demo'
    cast.parties[10]!.seats.uma = '70101'
    cast.parties[10]!.system = 'nacre'
    const edited = { ...cast, parties: cast.parties.map((party) => party.number === 11 ? { ...party, system: 'arclight' as const } : party) }
    expect(() => validateCyberpunkParties(edited, cast, ranks, entries)).not.toThrow()
    const exportPlan = cyberpunkPartyPlan(edited, ranks, entries)
    expect(exportPlan.parties[10]).toMatchObject({ number: 11, wave: 2, system: 'arclight',
      seats: { uma: { id: '70101', board: 'uma', tier: 'T1', leader: true, stale: false },
        gen: { id: 'dlc-demo', board: 'gen', tier: 'T6', leader: false, stale: true }, hsr: null } })
    expect(exportPlan.counts).toMatchObject({ placed: 2, open: 248, leaders: 2, stale: 1, exactlyOneLeader: 1,
      withoutSystem: 49, byBoard: { uma: { placed: 1, leaders: 2 }, gen: { placed: 1, stale: 1 } },
      bySystem: { arclight: { parties: 1, leaders: 1 } } })
  })
})
