import { CANON_SLOT, type CanonSlot, type CanonState } from './ranker-canon.js'
import { RANKER_SLOT } from './ranker-bands.js'
import type { Franchise } from './model.js'

export const FRANCHISE_RANKINGS = [
  { id: 'uma', source: 'uma', label: 'UMA' },
  { id: 'gen', source: 'genshin', label: 'GEN' },
  { id: 'hsr', source: 'hsr', label: 'HSR' },
  { id: 'wuwa', source: 'wuwa', label: 'WUWA' },
  { id: 'zzz', source: 'zzz', label: 'ZZZ' },
] as const

export const CROSSOVER_FRANCHISES = ['hi3', 'azurlane', 'granblue', 'arknights', 'priconne'] as const
export type CrossoverFranchise = typeof CROSSOVER_FRANCHISES[number]
export type FranchiseRanking = typeof FRANCHISE_RANKINGS[number]['id']
export type RankingSource = Franchise | 'uma'
type FranchiseSlots = Partial<Record<CanonSlot, string>>
export type FranchiseRankingState = Partial<Record<FranchiseRanking, FranchiseSlots>>
export type FranchiseExclusions = Partial<Record<FranchiseRanking | 'crossovers', string[]>>

export const isCrossoverFranchise = (source: RankingSource): boolean => CROSSOVER_FRANCHISES.some((id) => id === source)

export function franchiseSources(board: FranchiseRanking): readonly RankingSource[] {
  return [FRANCHISE_RANKINGS.find(({ id }) => id === board)!.source, ...CROSSOVER_FRANCHISES]
}

export function franchiseSlots(state: CanonState, board: FranchiseRanking): CanonState['slots']['uma'] {
  const slots = state.franchiseRankings?.[board] ?? {}
  return board === 'uma' ? { ...state.slots.uma, ...slots } : slots
}

export function franchiseAssignments(state: CanonState): Map<string, FranchiseRanking[]> {
  const assignments = new Map<string, FranchiseRanking[]>()
  for (const { id: board } of FRANCHISE_RANKINGS) {
    for (const pick of Object.values(franchiseSlots(state, board))) {
      if (!pick) continue
      const boards = assignments.get(pick)
      if (boards) boards.push(board)
      else assignments.set(pick, [board])
    }
  }
  return assignments
}

export function franchiseExcluded(state: CanonState, board: FranchiseRanking): string[] {
  const excluded = state.franchiseExcluded?.[board] ?? []
  return [...(board === 'uma' ? state.excluded.uma : excluded), ...(state.franchiseExcluded?.crossovers ?? [])]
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
      if (!RANKER_SLOT.test(slot)) continue
      slots[slot as CanonSlot] = id
      used.add(id)
    }
    result[ranking.id] = slots
  }
  return result
}

export function validateFranchiseRankings(state: CanonState, entries: ReadonlyMap<string, { franchise: RankingSource }>, previous?: CanonState): void {
  const sharedExcluded = new Set(state.franchiseExcluded?.crossovers)
  for (const id of sharedExcluded) {
    const entry = entries.get(id)
    if (!entry || !isCrossoverFranchise(entry.franchise)) throw new Error('Shared exclusions only accept crossover characters.')
  }
  for (const { id: board, source } of FRANCHISE_RANKINGS) {
    const sources = board === 'uma' ? CROSSOVER_FRANCHISES : franchiseSources(board)
    const slots = Object.entries(state.franchiseRankings?.[board] ?? {})
    for (const [slot, pick] of slots) {
      const entry = pick && entries.get(pick)
      if (!pick || !entry || !sources.some((source) => source === entry.franchise) || sharedExcluded.has(pick) ||
          (board === 'uma' && state.slots.uma[slot as CanonSlot])) {
        throw new Error(`A ${board.toUpperCase()} ranking pick has an ineligible franchise, is excluded or occupies a reserved spot.`)
      }
    }
    const ranked = new Set(slots.map(([, pick]) => pick))
    for (const id of state.franchiseExcluded?.[board] ?? []) {
      if (board === 'uma' || entries.get(id)?.franchise !== source || ranked.has(id)) {
        throw new Error(`A ${board.toUpperCase()} exclusion has an ineligible franchise or is already ranked.`)
      }
    }
  }
  const previousAssignments = previous && franchiseAssignments(previous)
  for (const [pick, boards] of franchiseAssignments(state)) {
    if (boards.length < 2) continue
    // Older snapshots can be repaired one slot at a time without adding any duplicate placements.
    const previousBoards = previousAssignments?.get(pick)
    if (boards.some((board) => !previousBoards?.includes(board))) {
      throw new Error('A crossover character can only rank on one franchise board at a time.')
    }
  }
}
