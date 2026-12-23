import { describe, expect, it } from 'vitest'
import { cyberpunkPartyPlan, cyberpunkPartyRanks, emptyCyberpunkParties, parseCyberpunkParties, pruneCyberpunkParties, validateCyberpunkParties,
  type CyberpunkPartyEntry } from './cyberpunk-parties.js'
import type { CanonState } from './ranker-canon.js'

const state: CanonState = {
  slots: { uma: { 'T1:1': '70101', 'T4:1': '70102' }, human: {}, 'elf-a': {}, 'elf-b': {}, 'elf-c': {}, enemies: {} },
  excluded: { uma: [], human: [], 'elf-a': [], 'elf-b': [], 'elf-c': [], enemies: [] },
  links: [],
  franchiseRankings: { uma: { 'T4:7': 'az-demo' }, gen: { 'T2:1': 'gen-demo', 'T5:1': 'dlc-demo' }, zzz: { 'T1:3': 'hi-demo' } },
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
  it('starts with forty empty ordered parties, and checks keys, systems and uniqueness', () => {
    const cast = emptyCyberpunkParties()
    expect(parseCyberpunkParties({ ...cast, parties: [...cast.parties].reverse() })).toEqual(cast)
    expect(cast.parties[39]).toEqual({ number: 40, system: null, seats: { uma: null, gen: null, hsr: null, wuwa: null, zzz: null } })
    expect(() => parseCyberpunkParties({ ...cast, parties: cast.parties.slice(1) })).toThrow(/40/)
    expect(() => parseCyberpunkParties({ ...cast, leaders: ['demo', 'demo'] })).toThrow(/unique leader/)
    expect(() => parseCyberpunkParties({ ...cast, parties: [{ ...cast.parties[0], system: 'unknown' }, ...cast.parties.slice(1)] }))
      .toThrow(/home system/)
    cast.parties[0]!.seats.gen = 'demo'
    cast.parties[1]!.seats.hsr = 'demo'
    expect(() => parseCyberpunkParties(cast)).toThrow(/only one/)
  })

  it('validates exact board IDs and ingroup crossovers while excluding DLC and Not Using', () => {
    const next = emptyCyberpunkParties()
    next.parties[0]!.seats.uma = 'az-demo'
    next.parties[0]!.seats.gen = 'gen-demo'
    next.leaders = ['70101']
    expect(() => validateCyberpunkParties(next, ranks, entries)).not.toThrow()
    next.parties[0]!.seats.gen = 'dlc-demo'
    expect(() => validateCyberpunkParties(next, ranks, entries)).toThrow(/Group 2 seats/)
    next.parties[0]!.seats.gen = null
    next.parties[0]!.seats.zzz = 'hi-demo'
    expect(() => validateCyberpunkParties(next, ranks, entries)).toThrow(/Group 5 seats/)
    next.parties[0]!.seats.zzz = '701'
    expect(() => validateCyberpunkParties(next, ranks, entries)).toThrow(/Group 5 seats/)
    next.parties[0]!.seats.zzz = null
    next.leaders = ['dlc-demo']
    expect(() => validateCyberpunkParties(next, ranks, entries)).toThrow(/Leaders must be/)
    next.leaders = []
    next.parties[0]!.seats.uma = '70101'
    next.parties[1]!.seats.uma = '70102'
    expect(() => validateCyberpunkParties(next, ranks, entries)).toThrow(/only one/)
  })

  it('reads a legacy 50-row snapshot and exports only its forty active parties', () => {
    const cast = emptyCyberpunkParties()
    const extra = Array.from({ length: 10 }, (_, index) => ({ ...emptyCyberpunkParties().parties[0]!,
      number: 41 + index, system: 'arclight' as const }))
    const legacy = parseCyberpunkParties({ ...cast, parties: [...cast.parties, ...extra] })
    legacy.parties[0]!.seats.uma = '70101'
    legacy.parties[0]!.seats.gen = 'gen-demo'
    const plan = cyberpunkPartyPlan(legacy, ranks, entries, [{ from: '701', to: 'gen-demo' }, { from: '701', to: 'az-demo' }])
    expect(legacy.parties).toHaveLength(50)
    expect(plan.parties).toHaveLength(40)
    expect(plan.counts.bySystem.arclight.parties).toBe(0)
    expect(plan.parties[0]).toMatchObject({ seats: { uma: { identity: '701', spot: 1 } },
      relationships: [{ from: '701', to: 'gen-demo' }] })
    legacy.parties[40]!.seats.uma = 'az-demo'
    expect(() => validateCyberpunkParties(legacy, ranks, entries)).toThrow(/Only parties 1–40/)
  })

  it('clears DLC seats and leader flags while preserving the party number, system, and eligible members', () => {
    const cast = emptyCyberpunkParties()
    cast.leaders = ['70101', 'az-demo', 'dlc-demo']
    cast.parties[10]!.seats.gen = 'dlc-demo'
    cast.parties[10]!.seats.uma = '70101'
    cast.parties[10]!.system = 'nacre'
    const edited = { ...cast, parties: cast.parties.map((party) => party.number === 11 ? { ...party, system: 'arclight' as const } : party) }
    const cleaned = pruneCyberpunkParties(edited, ranks, entries)
    expect(() => validateCyberpunkParties(cleaned, ranks, entries)).not.toThrow()
    expect(cleaned.leaders).toEqual(['70101', 'az-demo'])
    expect(pruneCyberpunkParties(cleaned, ranks, entries)).toBe(cleaned)
    const exportPlan = cyberpunkPartyPlan(cleaned, ranks, entries)
    expect(exportPlan.parties[10]).toMatchObject({ number: 11, wave: 2, system: 'arclight',
      seats: { uma: { id: '70101', board: 'uma', tier: 'T1', leader: true, stale: false },
        gen: null, hsr: null } })
    expect(exportPlan.counts).toMatchObject({ placed: 1, open: 199, leaders: 2, stale: 0, eligible: 4, exactlyOneLeader: 1,
      withoutSystem: 39, byBoard: { uma: { placed: 1, leaders: 2 }, gen: { placed: 0, stale: 0, eligible: 1 } },
      bySystem: { arclight: { parties: 1, leaders: 1 } } })
  })
})
