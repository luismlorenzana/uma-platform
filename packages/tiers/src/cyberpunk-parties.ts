import type { CanonState } from './ranker-canon.js'
import { isMainRank } from './ranker-bands.js'
import { FRANCHISE_RANKINGS, franchiseExcluded, franchiseSlots, type FranchiseRanking, type RankingSource } from './ranker-franchises.js'
import { isUmaTier, type UmaTier } from './model.js'

export const CYBERPUNK_PARTIES_PATH = 'parties/cyberpunk.json'
export const CYBERPUNK_SYSTEMS = [
  { id: 'arclight', label: 'Arclight' }, { id: 'nacre', label: 'Nacre' }, { id: 'cindervale', label: 'Cindervale' },
  { id: 'far-meridian', label: 'Far Meridian' }, { id: 'virelai', label: 'Virelai' },
] as const
export const CYBERPUNK_PARTY_TARGETS = { parties: 40, seats: 200, perBoard: 40, leaders: 40, perSystem: 8 } as const
export const CYBERPUNK_WAVE_SIZE = 10
const LEGACY_PARTY_COUNT = 50
export const isActiveCyberpunkParty = (number: number) => Number.isInteger(number) && number >= 1 && number <= CYBERPUNK_PARTY_TARGETS.parties
export type CyberpunkSystem = typeof CYBERPUNK_SYSTEMS[number]['id']
export type CyberpunkSeats<T = string | null> = Record<FranchiseRanking, T>
export interface CyberpunkParty {
  number: number
  system: CyberpunkSystem | null
  seats: CyberpunkSeats
}
export interface CyberpunkParties {
  schemaVersion: 1
  kind: 'parties'
  game: 'cyberpunk'
  revision: number
  updatedAt: string | null
  leaders: string[]
  parties: CyberpunkParty[]
}

export interface CyberpunkPartyEntry { identity: string; name: string; franchise: RankingSource }
export interface CyberpunkPartyRank { tier: UmaTier; spot: number; eligible: boolean }
export type CyberpunkPartyRanks = CyberpunkSeats<ReadonlyMap<string, CyberpunkPartyRank>>

export const cyberpunkWave = (party: number) => Math.ceil(party / CYBERPUNK_WAVE_SIZE)
export const cyberpunkBoardValues = <T>(value: (board: FranchiseRanking) => T): CyberpunkSeats<T> =>
  Object.fromEntries(FRANCHISE_RANKINGS.map(({ id }) => [id, value(id)])) as CyberpunkSeats<T>

export function emptyCyberpunkParties(): CyberpunkParties {
  return { schemaVersion: 1, kind: 'parties', game: 'cyberpunk', revision: 0, updatedAt: null, leaders: [],
    parties: Array.from({ length: CYBERPUNK_PARTY_TARGETS.parties }, (_, i) => ({
      number: i + 1, system: null, seats: cyberpunkBoardValues(() => null),
    })) }
}

const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
const isId = (value: unknown): value is string => typeof value === 'string' && /^[a-z0-9][a-z0-9-]{0,99}$/.test(value)
const isSystem = (value: unknown): value is CyberpunkSystem => CYBERPUNK_SYSTEMS.some(({ id }) => id === value)

export function parseCyberpunkParties(value: unknown): CyberpunkParties {
  if (!record(value) || value.schemaVersion !== 1 || value.kind !== 'parties' || value.game !== 'cyberpunk' ||
      typeof value.revision !== 'number' || !Number.isSafeInteger(value.revision) || value.revision < 0 ||
      value.updatedAt !== null && (typeof value.updatedAt !== 'string' || !Number.isFinite(Date.parse(value.updatedAt))) ||
      !Array.isArray(value.parties) || ![CYBERPUNK_PARTY_TARGETS.parties, LEGACY_PARTY_COUNT].includes(value.parties.length)) {
    throw new Error('Expected a revisioned Cyberpunk cast with 40 numbered parties or the legacy 50-row snapshot.')
  }
  if (!Array.isArray(value.leaders) || !Array.from(value.leaders).every(isId) || new Set(value.leaders).size !== value.leaders.length) {
    throw new Error('Expected unique leader IDs in the Cyberpunk cast.')
  }
  const seated = new Set<string>(), numbered = new Set<number>()
  const count = value.parties.length
  const parties = Array.from(value.parties, (party: unknown): CyberpunkParty => {
    if (!record(party) || typeof party.number !== 'number' || !Number.isInteger(party.number) ||
        party.number < 1 || party.number > count || numbered.has(party.number) ||
        party.system !== null && !isSystem(party.system) || !record(party.seats) ||
        Object.keys(party.seats).length !== FRANCHISE_RANKINGS.length) {
      throw new Error('Each party needs a consecutive unique number, a home system or null, and five franchise seats.')
    }
    numbered.add(party.number)
    const source = party.seats
    const seats = cyberpunkBoardValues((board) => {
      const id = source[board]
      if (id === null) return id
      if (!isId(id) || seated.has(id)) throw new Error('Each character can hold only one Cyberpunk party seat.')
      seated.add(id)
      return id
    })
    return { number: party.number, system: party.system, seats }
  }).sort((a, b) => a.number - b.number)
  return { schemaVersion: 1, kind: 'parties', game: 'cyberpunk', revision: value.revision,
    updatedAt: value.updatedAt, leaders: value.leaders, parties }
}

export function cyberpunkPartyRanks(state?: CanonState | null): CyberpunkPartyRanks {
  return cyberpunkBoardValues((board) => {
    const ranks = new Map<string, CyberpunkPartyRank>()
    if (!state) return ranks
    const excluded = new Set(franchiseExcluded(state, board))
    for (const [at, id] of Object.entries(franchiseSlots(state, board))) {
      const [tier, spot] = at.split(':')
      if (id && isUmaTier(tier)) ranks.set(id, { tier, spot: Number(spot), eligible: isMainRank(at) && !excluded.has(id) })
    }
    return ranks
  })
}

function partyEligible(board: FranchiseRanking, id: string, ranks: CyberpunkPartyRanks,
  entries: ReadonlyMap<string, CyberpunkPartyEntry>) {
  return entries.has(id) && ranks[board].get(id)?.eligible === true
}

const canLead = (id: string, ranks: CyberpunkPartyRanks, entries: ReadonlyMap<string, CyberpunkPartyEntry>) =>
  FRANCHISE_RANKINGS.some(({ id: board }) => partyEligible(board, id, ranks, entries))

export function pruneCyberpunkParties(cast: CyberpunkParties, ranks: CyberpunkPartyRanks,
  entries: ReadonlyMap<string, CyberpunkPartyEntry>): CyberpunkParties {
  const leaders = cast.leaders.filter((id) => canLead(id, ranks, entries))
  let changed = leaders.length !== cast.leaders.length
  const parties = cast.parties.map((party) => {
    const seats = cyberpunkBoardValues((board) => {
      const id = party.seats[board]
      return id && partyEligible(board, id, ranks, entries) ? id : null
    })
    if (FRANCHISE_RANKINGS.every(({ id }) => party.seats[id] === seats[id])) return party
    changed = true
    return { ...party, seats }
  })
  return changed ? { ...cast, parties, leaders } : cast
}

export function validateCyberpunkParties(next: CyberpunkParties,
  ranks: CyberpunkPartyRanks, entries: ReadonlyMap<string, CyberpunkPartyEntry>): void {
  if (next.leaders.some((id) => !canLead(id, ranks, entries))) {
    throw new Error('Leaders must be in Tiers 1–4 on a franchise board.')
  }
  const identities = new Set<string>()
  for (const { number, seats } of next.parties) {
    for (const { id: board, label } of FRANCHISE_RANKINGS) {
      const id = seats[board]
      if (!id) continue
      if (!isActiveCyberpunkParty(number)) throw new Error('Only parties 1–40 accept seats.')
      const entry = entries.get(id), identity = entry?.identity ?? id
      if (identities.has(identity)) throw new Error('Each character can hold only one Cyberpunk party seat.')
      identities.add(identity)
      if (!partyEligible(board, id, ranks, entries)) {
        throw new Error(label + ' seats only accept characters in Tiers 1–4 on that board.')
      }
    }
  }
}

export function cyberpunkPartyPlan(cast: CyberpunkParties, ranks: CyberpunkPartyRanks,
  entries: ReadonlyMap<string, CyberpunkPartyEntry>, links: readonly { from: string; to: string }[] = []) {
  const leaders = new Set(cast.leaders)
  const byBoard = cyberpunkBoardValues((board) => ({ placed: 0, leaders: 0, stale: 0,
    eligible: [...ranks[board]].filter(([id, rank]) => rank.eligible && entries.has(id)).length }))
  const bySystem = Object.fromEntries(CYBERPUNK_SYSTEMS.map(({ id }) => [id, { parties: 0, leaders: 0 }])) as
    Record<CyberpunkSystem, { parties: number; leaders: number }>
  const seatedLeaders = new Set<string>()
  let placed = 0, stale = 0, exactlyOneLeader = 0, withoutSystem = 0
  const parties = cast.parties.filter(({ number }) => isActiveCyberpunkParty(number)).map(({ number, system, seats }) => {
    let leaderCount = 0
    const picks = cyberpunkBoardValues((board) => {
      const id = seats[board]
      if (!id) return null
      const entry = entries.get(id), rank = ranks[board].get(id)
      const leader = leaders.has(id), isStale = !entry || !rank?.eligible
      byBoard[board].placed++
      placed++
      if (isStale) { byBoard[board].stale++; stale++ }
      if (leader) { byBoard[board].leaders++; leaderCount++; seatedLeaders.add(id) }
      return { id, identity: entry?.identity ?? id, name: entry?.name ?? id, board, franchise: entry?.franchise ?? null,
        tier: rank?.tier ?? null, spot: rank?.spot ?? null, leader, stale: isStale }
    })
    if (leaderCount === 1) exactlyOneLeader++
    if (system) { bySystem[system].parties++; bySystem[system].leaders += leaderCount }
    else withoutSystem++
    const members = new Set(Object.values(picks).flatMap(pick => pick ? [pick.identity] : []))
    const relationships = links.filter(({ from, to }) => members.has(from) && members.has(to)).map(({ from, to }) => ({ from, to }))
    return { number, wave: cyberpunkWave(number), system, seats: picks, relationships }
  })
  for (const id of leaders) {
    if (seatedLeaders.has(id)) continue
    const board = FRANCHISE_RANKINGS.find(({ id: key }) => ranks[key].get(id)?.eligible)
    if (board && entries.has(id)) byBoard[board.id].leaders++
  }
  return { schemaVersion: cast.schemaVersion, revision: cast.revision, updatedAt: cast.updatedAt, parties,
    counts: { placed, open: CYBERPUNK_PARTY_TARGETS.seats - placed, leaders: leaders.size,
      eligible: Object.values(byBoard).reduce((total, board) => total + board.eligible, 0),
      exactlyOneLeader, withoutSystem, stale, byBoard, bySystem, targets: CYBERPUNK_PARTY_TARGETS } }
}
