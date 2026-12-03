import { CANON_SLOT, type CanonSlot, type CanonState } from './ranker-canon.js'
import type { Franchise } from './model.js'

export const FRANCHISE_RANKINGS = [
  { id: 'uma', source: 'uma', label: 'UMA' },
  { id: 'gen', source: 'genshin', label: 'GEN' },
  { id: 'hsr', source: 'hsr', label: 'HSR' },
  { id: 'wuwa', source: 'wuwa', label: 'WUWA' },
  { id: 'zzz', source: 'zzz', label: 'ZZZ' },
] as const

export const CROSSOVER_FRANCHISES = ['hi3', 'azurlane'] as const
export type FranchiseRanking = typeof FRANCHISE_RANKINGS[number]['id']
export type RankingSource = Franchise | 'uma'
type FranchiseSlots = Partial<Record<CanonSlot, string>>
export type FranchiseRankingState = Partial<Record<FranchiseRanking, FranchiseSlots>>

export function franchiseSources(board: FranchiseRanking): readonly RankingSource[] {
  return [FRANCHISE_RANKINGS.find(({ id }) => id === board)!.source, ...CROSSOVER_FRANCHISES]
}

export function franchiseSlots(state: CanonState, board: FranchiseRanking): CanonState['slots']['uma'] {
  const slots = state.franchiseRankings?.[board] ?? {}
  return board === 'uma' ? { ...state.slots.uma, ...slots } : slots
}

export function parseFranchiseRankings(value: unknown): FranchiseRankingState {
  const record = (item: unknown): item is Record<string, unknown> =>
    item !== null && typeof item === 'object' && !Array.isArray(item)
  if (!record(value)) throw new Error('Expected franchise rankings keyed by board.')
  const result: FranchiseRankingState = {}
  for (const [board, ranks] of Object.entries(value)) {
    const ranking = FRANCHISE_RANKINGS.find(({ id }) => id === board)
    if (!ranking || !record(ranks) || Object.keys(ranks).length > 10000) throw new Error('Invalid franchise ranking board.')
    const slots: FranchiseSlots = {}
    const used = new Set<string>()
    for (const [slot, id] of Object.entries(ranks)) {
      if (!CANON_SLOT.test(slot) || typeof id !== 'string' || !/^[a-z0-9][a-z0-9-]{0,99}$/.test(id) || used.has(id)) {
        throw new Error('Invalid or duplicate franchise ranking pick.')
      }
      slots[slot as CanonSlot] = id
      used.add(id)
    }
    result[ranking.id] = slots
  }
  return result
}

export function validateFranchiseRankings(state: CanonState, entries: ReadonlyMap<string, { franchise: RankingSource }>): void {
  for (const { id: board } of FRANCHISE_RANKINGS) {
    const sources = board === 'uma' ? CROSSOVER_FRANCHISES : franchiseSources(board)
    for (const [slot, pick] of Object.entries(state.franchiseRankings?.[board] ?? {})) {
      const entry = pick && entries.get(pick)
      if (!entry || !sources.some((source) => source === entry.franchise) || (board === 'uma' && state.slots.uma[slot as CanonSlot])) {
        throw new Error(`A ${board.toUpperCase()} ranking pick has an ineligible franchise or occupies a reserved spot.`)
      }
    }
  }
}
