import { FRANCHISE_RANKINGS, isActiveCyberpunkParty, type CyberpunkParties, type CyberpunkParty, type CyberpunkPartyEntry, type CyberpunkPartyRanks,
  type CyberpunkSystem, type FranchiseRanking, type RelationshipPick, type UmaTier } from '@uma-platform/tiers'

export interface PartySeat { number: number; board: FranchiseRanking }
export type PartyEdit =
  | { kind: 'place'; seat: PartySeat; id: string | null }
  | { kind: 'swap'; seat: PartySeat; destination: number }
  | { kind: 'reorder'; number: number; direction: -1 | 1 }
  | { kind: 'system'; number: number; system: CyberpunkSystem | null }
  | { kind: 'leader'; id: string }

export const samePartyEdits = (a: CyberpunkParties, b: CyberpunkParties) =>
  JSON.stringify([a.parties, a.leaders]) === JSON.stringify([b.parties, b.leaders])

const identityOf = (entries: ReadonlyMap<string, CyberpunkPartyEntry>, id: string) => entries.get(id)?.identity ?? id
const usedIdentities = (cast: CyberpunkParties, entries: ReadonlyMap<string, CyberpunkPartyEntry>) =>
  new Set(cast.parties.filter(({ number }) => isActiveCyberpunkParty(number)).flatMap(({ seats }) => Object.values(seats).flatMap((id) => id ? [identityOf(entries, id)] : [])))

export function partyChoices(cast: CyberpunkParties, board: FranchiseRanking, ranks: CyberpunkPartyRanks,
  entries: ReadonlyMap<string, CyberpunkPartyEntry>, tier: UmaTier | '' = '', leadersOnly = false) {
  const used = usedIdentities(cast, entries)
  const leaders = new Set(cast.leaders)
  return [...ranks[board]].filter(([id, rank]) => rank.eligible && entries.has(id) && !used.has(identityOf(entries, id)) &&
    (!tier || rank.tier === tier) && (!leadersOnly || leaders.has(id)))
    .sort(([, a], [, b]) => a.tier.localeCompare(b.tier) || a.spot - b.spot)
}

export function partyRelationshipLinks(party: CyberpunkParty, picks: readonly RelationshipPick[],
  entries: ReadonlyMap<string, CyberpunkPartyEntry>) {
  const members = new Map(FRANCHISE_RANKINGS.flatMap(({ id: board }) => {
    const id = party.seats[board]
    return id ? [[identityOf(entries, id), id] as const] : []
  }))
  return picks.flatMap(({ from, to }) => {
    const source = members.get(from), target = members.get(to)
    return source && target ? [{ from: source, to: target }] : []
  })
}

export function partyHasRelationship(id: string, party: CyberpunkParty, board: FranchiseRanking,
  picks: readonly RelationshipPick[], entries: ReadonlyMap<string, CyberpunkPartyEntry>) {
  const subject = identityOf(entries, id)
  const members = new Set(FRANCHISE_RANKINGS.flatMap(({ id: key }) => {
    const pick = party.seats[key]
    return pick && key !== board ? [identityOf(entries, pick)] : []
  }))
  return picks.some(({ from, to }) => from === subject && members.has(to) || to === subject && members.has(from))
}

export function canSwapPartySeat(cast: CyberpunkParties, seat: PartySeat, destination: number, ranks: CyberpunkPartyRanks) {
  if (!isActiveCyberpunkParty(seat.number) || !isActiveCyberpunkParty(destination)) return false
  const id = cast.parties[seat.number - 1]?.seats[seat.board]
  const target = cast.parties[destination - 1]?.seats[seat.board]
  return Boolean(seat.number !== destination && id && ranks[seat.board].get(id)?.eligible &&
    (target === null || target && ranks[seat.board].get(target)?.eligible))
}

export function editCyberpunkParties(cast: CyberpunkParties, edit: PartyEdit, ranks: CyberpunkPartyRanks,
  entries: ReadonlyMap<string, CyberpunkPartyEntry>): CyberpunkParties {
  if (edit.kind === 'leader') {
    const { id } = edit
    if (cast.leaders.includes(id)) return { ...cast, leaders: cast.leaders.filter((leader) => leader !== id) }
    if (!entries.has(id) || !FRANCHISE_RANKINGS.some(({ id: board }) => ranks[board].get(id)?.eligible)) return cast
    return { ...cast, leaders: [...cast.leaders, id] }
  }
  const number = 'seat' in edit ? edit.seat.number : edit.number
  if (!isActiveCyberpunkParty(number)) return cast
  const party = cast.parties[number - 1]
  if (!party) return cast
  const parties = [...cast.parties]
  if (edit.kind === 'system') {
    if (party.system === edit.system) return cast
    parties[number - 1] = { ...party, system: edit.system }
  } else if (edit.kind === 'reorder') {
    const otherNumber = number + edit.direction
    if (!isActiveCyberpunkParty(otherNumber)) return cast
    const other = parties[otherNumber - 1]
    if (!other) return cast
    parties[number - 1] = { ...other, number }
    parties[otherNumber - 1] = { ...party, number: otherNumber }
  } else {
    const { board } = edit.seat
    if (edit.kind === 'place') {
      const { id } = edit
      if (party.seats[board] === id || id && (!ranks[board].get(id)?.eligible || !entries.has(id) ||
          usedIdentities(cast, entries).has(identityOf(entries, id)))) return cast
      parties[number - 1] = { ...party, seats: { ...party.seats, [board]: id } }
    } else {
      if (!canSwapPartySeat(cast, edit.seat, edit.destination, ranks)) return cast
      const other = parties[edit.destination - 1]!
      parties[number - 1] = { ...party, seats: { ...party.seats, [board]: other.seats[board] } }
      parties[edit.destination - 1] = { ...other, seats: { ...other.seats, [board]: party.seats[board] } }
    }
  }
  return { ...cast, parties }
}
