import { UMA_TIERS, batchOf, isUmaTier, type BoardState, type BoardStates, type TierCatalog, type UmaTier } from './model.js'
import { isMainRank, RANKER_BANDS, RANKER_MAIN_BANDS, RANKER_SLOT } from './ranker-bands.js'
import { identityByOutfit, type UmaProfiles } from './profiles.js'
import { pools, rankedIdentities } from './plan.js'
import { QUEST_MEMBER_IDS, QUEST_PEOPLES, emptyQuestParty, parseQuestCast, questAnchors, questCandidates, type QuestCast } from './quest-cast.js'
import { FRANCHISE_RANKINGS, franchiseAssignments, franchiseExcluded, franchiseSlots, franchiseSources, parseFranchiseRankings,
  validateFranchiseRankings, type FranchiseExclusions, type FranchiseRankingState } from './ranker-franchises.js'

export const CANON_LANES = [
  { id: 'uma', section: 'uma', label: 'Uma' },
  { id: 'human', section: 'human', label: 'Human' },
  { id: 'elf-a', section: 'elf', label: 'Elf' },
  { id: 'elf-b', section: 'tiefling', label: 'Devil' },
  { id: 'elf-c', section: 'aasimar', label: 'Angel' },
  { id: 'enemies', section: 'enemies', label: 'Enemies' },
] as const

export type CanonLane = typeof CANON_LANES[number]['id']
export type CanonSlot = `${UmaTier}:${number}`
export type CanonLaneValues<T> = Record<CanonLane, T>
export interface CanonLink { lane: CanonLane; from: string; to: string }
export interface RelationshipPick { from: string; to: string }
export interface CanonState {
  slots: CanonLaneValues<Partial<Record<CanonSlot, string | null>>>
  excluded: CanonLaneValues<string[]>
  links: CanonLink[]
  relationshipPicks?: RelationshipPick[]
  franchiseRankings?: FranchiseRankingState
  franchiseExcluded?: FranchiseExclusions
}
export interface CanonBatch { tier: UmaTier; batch: number; outfits: number[] }
export interface RankerCanon {
  schemaVersion: 1
  kind: 'ranker-canon'
  revision: number
  publishedAt: string
  source: string
  state: CanonState
  candidates: CanonLaneValues<string[]>
  batches: CanonBatch[]
}

export const CANON_PATH = 'canon.json'
export const CANON_SLOT = /^T(?:[1-9]|10):[1-9][0-9]{0,3}$/
export const RELATIONSHIP_LIMIT = 3
export const SAME_SLOT_RELATIONSHIPS = {
  uma: [], human: [], 'elf-a': ['uma', 'human', 'elf-b'], 'elf-b': ['uma', 'human', 'elf-c'],
  'elf-c': ['uma', 'human', 'elf-a'], enemies: [],
} as const satisfies Record<CanonLane, readonly CanonLane[]>
export const manualRelationshipLimit = (lane: CanonLane): number => lane === 'uma' || lane === 'human' ? 3 : 0
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const isId = (value: unknown): value is string =>
  typeof value === 'string' && /^[a-z0-9][a-z0-9-]{0,99}$/.test(value)
const isLane = (value: unknown): value is CanonLane => CANON_LANES.some(({ id }) => id === value)
const invalid = (message: string): never => { throw new Error(message) }

const linkKey = ({ lane, from, to }: CanonLink) => `${lane}/${from}/${to}`

export function canAddCanonRelationship(links: readonly CanonLink[], link: CanonLink): boolean {
  const { lane, from, to } = link
  return from !== to && links.filter((item) => item.lane === lane && item.from === from).length < manualRelationshipLimit(lane) &&
    !links.some((item) => item.lane === lane && ((item.from === from && item.to === to) || (item.from === to && item.to === from)))
}

/** Older excess picks and reverse links stay in storage. The first allowed direction in saved order is the current one. */
export function currentManualRelationships(links: readonly CanonLink[]): CanonLink[] {
  const current: CanonLink[] = []
  for (const link of links) {
    if (canAddCanonRelationship(current, link)) current.push(link)
  }
  return current
}

export function validateCanonRelationshipChanges(previous: readonly CanonLink[], next: readonly CanonLink[]): void {
  const known = new Set(previous.map(linkKey))
  const accepted = currentManualRelationships(next.filter((link) => known.has(linkKey(link))))
  for (const link of next) {
    if (known.has(linkKey(link))) continue
    if (!canAddCanonRelationship(accepted, link)) invalid('Uma and Human each allow three manual relationships per character, with one direction per pair.')
    accepted.push(link)
  }
}

export function sameSlotRelationships(state: CanonState, lane: CanonLane, slot: CanonSlot) {
  return SAME_SLOT_RELATIONSHIPS[lane].map((target) => ({ lane: target, id: state.slots[target][slot] ?? null }))
}

function ids(value: unknown): string[] {
  if (!Array.isArray(value) || value.length > 10000 || !value.every(isId) || new Set(value).size !== value.length) {
    return invalid('Each canon list needs unique catalog IDs.')
  }
  return value
}

function lanes<T>(value: unknown, read: (item: unknown) => T): CanonLaneValues<T> {
  if (!isRecord(value) || Object.keys(value).length !== CANON_LANES.length) return invalid('The canon needs all six ranking lanes.')
  return Object.fromEntries(CANON_LANES.map(({ id }) => [id, read(value[id])])) as CanonLaneValues<T>
}

function readFranchiseExclusions(value: unknown): FranchiseExclusions {
  if (!isRecord(value)) return invalid('Expected franchise exclusions keyed by board.')
  const result: FranchiseExclusions = {}
  for (const [board, excluded] of Object.entries(value)) {
    const ranking = board === 'crossovers' ? board : FRANCHISE_RANKINGS.find(({ id }) => id === board)?.id
    if (!ranking) return invalid('Invalid franchise exclusion board.')
    result[ranking] = ids(excluded)
  }
  return result
}

function readRelationshipPicks(value: unknown): RelationshipPick[] {
  if (!Array.isArray(value) || value.length > 10000) return invalid('Invalid relationship picks.')
  const picks: RelationshipPick[] = []
  for (const item of value as unknown[]) {
    if (!isRecord(item) || !isId(item.from) || !isId(item.to)) return invalid('Invalid directed relationship.')
    const pick = { from: item.from, to: item.to }
    if (!canPickRelationship(picks, pick)) return invalid('Each character can choose three relationships, with one direction per pair.')
    picks.push(pick)
  }
  return picks
}

export function parseRankerCanon(value: unknown): RankerCanon {
  if (!isRecord(value) || value.schemaVersion !== 1 || value.kind !== 'ranker-canon' ||
      typeof value.revision !== 'number' || !Number.isSafeInteger(value.revision) || value.revision < 1 ||
      typeof value.publishedAt !== 'string' || !Number.isFinite(Date.parse(value.publishedAt)) ||
      typeof value.source !== 'string' || !value.source || value.source.length > 200 ||
      !isRecord(value.state) || !Array.isArray(value.state.links) || !Array.isArray(value.batches) || value.batches.length !== UMA_TIERS.length) {
    return invalid('Expected a complete ranker-canon snapshot at schema version 1.')
  }
  const candidates = lanes(value.candidates, ids), excluded = lanes(value.state.excluded, ids)
  const slots = lanes(value.state.slots, (item) => {
    if (!isRecord(item) || Object.keys(item).length > 10000) return invalid('Invalid canon slots.')
    return Object.fromEntries(Object.entries(item).flatMap(([at, id]) => {
      if (!CANON_SLOT.test(at) || !(id === null || isId(id))) return invalid('Invalid canon slot or pick.')
      return RANKER_SLOT.test(at) ? [[at, id]] : []
    }))
  })
  const allies = new Set<string>()
  for (const { id: lane } of CANON_LANES) {
    const ranked = Object.values(slots[lane]).filter(isId)
    const used = [...ranked, ...excluded[lane]]
    const known = new Set(candidates[lane])
    if (new Set(used).size !== used.length || used.some((id) => !known.has(id))) return invalid('A rank or exclusion is duplicated or outside its candidate lane.')
    if (lane === 'uma' || lane === 'enemies') continue
    for (const id of ranked) {
      if (allies.has(id)) return invalid('An ally cannot occupy two canon slots.')
      allies.add(id)
    }
  }
  const links = value.state.links.map((entry: unknown): CanonLink => {
    if (!isRecord(entry) || !isLane(entry.lane) || entry.lane === 'enemies' || !isId(entry.from) || !isId(entry.to) || entry.from === entry.to) {
      return invalid('Invalid directed canon link.')
    }
    return { lane: entry.lane, from: entry.from, to: entry.to }
  })
  if (new Set(links.map((item) => JSON.stringify(item))).size !== links.length) return invalid('Duplicate directed canon link.')
  const batches = value.batches.map((entry: unknown, offset): CanonBatch => {
    if (!isRecord(entry) || !isUmaTier(entry.tier) || batchOf(entry.tier) !== offset + 1 || entry.batch !== offset + 1 ||
        !Array.isArray(entry.outfits) || !entry.outfits.every((id) => Number.isSafeInteger(id) && Number(id) > 0)) {
      return invalid('Invalid Ranker art batch.')
    }
    return { batch: offset + 1, tier: entry.tier, outfits: entry.outfits as number[] }
  })
  return { schemaVersion: 1, kind: 'ranker-canon', revision: value.revision, publishedAt: value.publishedAt, source: value.source,
    state: { slots, excluded, links,
      ...(value.state.relationshipPicks === undefined ? {} : { relationshipPicks: readRelationshipPicks(value.state.relationshipPicks) }),
      ...(value.state.franchiseRankings === undefined ? {} : { franchiseRankings: parseFranchiseRankings(value.state.franchiseRankings) }),
      ...(value.state.franchiseExcluded === undefined ? {} : { franchiseExcluded: readFranchiseExclusions(value.state.franchiseExcluded) }),
    }, candidates, batches }
}

export function canonEntries(catalog: TierCatalog, profiles: UmaProfiles) {
  const owners = identityByOutfit(catalog, profiles)
  const outfits = catalog.umas.flatMap((uma) => uma.outfits.flatMap((outfit) => {
    const owner = owners.get(outfit.id)
    return owner ? [{
      id: String(outfit.id), identity: owner.id, name: owner.name, franchise: 'uma' as const, characterId: Number(uma.id),
      outfitId: outfit.id, title: outfit.title, face: outfit.face ?? uma.face, art: outfit.portrait ?? uma.portrait,
    }] : []
  }))
  const enemies = catalog.enemies.map((unit) => ({ id: unit.id, identity: unit.id, name: unit.name, franchise: unit.franchise,
    characterId: null, outfitId: null, title: null, face: unit.images.face ?? unit.images.art ?? null, art: unit.images.art ?? unit.images.splash ?? null }))
  return new Map([...outfits, ...enemies].map((entry) => [entry.id, entry]))
}

export function validateCanonCatalog(canon: RankerCanon, catalog: TierCatalog, profiles: UmaProfiles, previous?: CanonState): void {
  const entries = canonEntries(catalog, profiles)
  validateFranchiseRankings(canon.state, entries, previous)
  for (const { id: lane } of CANON_LANES) {
    const unknown = canon.candidates[lane].filter((id) => !entries.has(id) || (entries.get(id)?.franchise === 'uma') !== (lane === 'uma'))
    if (unknown.length) invalid(`${lane} contains ${unknown.length} unknown catalog candidates, starting with ${unknown[0]}.`)
  }
  if (canon.batches.some((batch) => batch.outfits.some((id) => entries.get(String(id))?.franchise !== 'uma'))) {
    invalid('An art batch contains an unknown outfit.')
  }
  const identities = new Map([...entries.values()].map((entry) => [entry.identity, entry.franchise]))
  for (const link of canon.state.links) {
    const franchise = identities.get(link.from)
    const target = identities.get(link.to)
    if (!franchise || !target || (franchise === 'uma') !== (link.lane === 'uma') || (target === 'uma') !== (link.lane === 'uma') ||
        (link.lane !== 'human' && franchise !== target)) {
      invalid('A canon link names an unknown identity or uses an incompatible lane.')
    }
  }
  if (canon.state.relationshipPicks) {
    const eligible = relationshipIdentities(canon.state, entries)
    const previousPicks = new Set(previous && (previous.relationshipPicks ?? relationshipPicksFor(previous, entries)).map(relationshipKey))
    for (const pick of canon.state.relationshipPicks) {
      if (!identities.has(pick.from) || !identities.has(pick.to)) invalid('A relationship names an unknown identity.')
      if (previous && !previousPicks.has(relationshipKey(pick)) && (!eligible.has(pick.from) || !eligible.has(pick.to))) {
        invalid('New relationships need both characters ranked in Tiers 1–4.')
      }
    }
  }
}

const sortedSlots = (slots: CanonState['slots'][CanonLane], tier: UmaTier) =>
  Object.entries(slots).filter(([at]) => at.startsWith(`${tier}:`)).sort(([a], [b]) => Number(a.split(':')[1]) - Number(b.split(':')[1]))

export const RELATIONSHIP_BOARDS = FRANCHISE_RANKINGS
export const relationshipKey = ({ from, to }: RelationshipPick) => `${from}/${to}`

export function canPickRelationship(picks: readonly RelationshipPick[], { from, to }: RelationshipPick): boolean {
  return from !== to && picks.filter((pick) => pick.from === from).length < RELATIONSHIP_LIMIT &&
    !picks.some((pick) => (pick.from === from && pick.to === to) || (pick.from === to && pick.to === from))
}

/** Relationships use only Tier 1–4 on the five franchise boards. */
export function relationshipRoster<T extends { identity: string }>(state: CanonState, entries: ReadonlyMap<string, T>) {
  const excluded = new Set(state.franchiseExcluded?.crossovers)
  const seen = new Set<string>()
  return RELATIONSHIP_BOARDS.flatMap((board) => {
    const slots = franchiseSlots(state, board.id)
    return RANKER_MAIN_BANDS.flatMap(({ id: tier }, order) => sortedSlots(slots, tier).flatMap(([at, id]) => {
      if (!id || excluded.has(id)) return []
      const entry = entries.get(id)
      if (!entry || seen.has(entry.identity)) return []
      seen.add(entry.identity)
      return [{ board: board.id, entry, order, spot: Number(at.split(':')[1]) }]
    }))
  })
}

const relationshipIdentities = (state: CanonState, entries: ReadonlyMap<string, { identity: string }>) =>
  new Set(relationshipRoster(state, entries).map(({ entry }) => entry.identity))

function legacySameSlotLinks(state: CanonState, identity: (id: string) => string | undefined) {
  const sections = new Map(CANON_LANES.map(({ id, section }) => [id, section]))
  return CANON_LANES.flatMap(({ id: lane, section }) =>
    RANKER_MAIN_BANDS.flatMap(({ id: tier }) => sortedSlots(state.slots[lane], tier).flatMap(([at, source]) => {
      const slot = at as CanonSlot
      const from = source ? identity(source) : undefined
      if (!from || !state.slots.uma[slot]) return []
      return sameSlotRelationships(state, lane, slot).flatMap(({ lane: targetLane, id }) => {
        const to = id ? identity(id) : undefined
        return to ? [{ kind: 'same-slot' as const, fromSection: section, toSection: sections.get(targetLane)!, from, to, slot }] : []
      })
    })))
}

/** A saved empty list is deliberate. Legacy picks are seeded only for snapshots without the new field. */
export function relationshipPicksFor(state: CanonState, entries: ReadonlyMap<string, { identity: string }>,
  eligible = relationshipIdentities(state, entries)): RelationshipPick[] {
  if (state.relationshipPicks) return activeRelationshipPicks(state.relationshipPicks, eligible)
  const picks: RelationshipPick[] = []
  const manual = currentManualRelationships(state.links)
  for (const { from, to } of [...manual, ...legacySameSlotLinks(state, (id) => entries.get(id)?.identity)]) {
    const pick = { from, to }
    if (canPickRelationship(picks, pick)) picks.push(pick)
  }
  return activeRelationshipPicks(picks, eligible)
}

export function activeRelationshipPicks<T extends RelationshipPick>(picks: readonly T[], eligible: ReadonlySet<string>) {
  return picks.filter(({ from, to }) => eligible.has(from) && eligible.has(to))
}

export function pruneRelationshipState(state: CanonState, entries: ReadonlyMap<string, { identity: string }>): CanonState {
  const eligible = relationshipIdentities(state, entries)
  return { ...state, links: activeRelationshipPicks(state.links, eligible), relationshipPicks: relationshipPicksFor(state, entries, eligible) }
}

export function pruneCanonRelationships(canon: RankerCanon, catalog: TierCatalog, profiles: UmaProfiles): RankerCanon {
  return { ...canon, state: pruneRelationshipState(canon.state, canonEntries(catalog, profiles)) }
}

export function relationshipPickCounts(picks: readonly RelationshipPick[], eligible: ReadonlySet<string>) {
  const counts = new Map<string, number>()
  for (const { to } of activeRelationshipPicks(picks, eligible)) counts.set(to, (counts.get(to) ?? 0) + 1)
  return counts
}

/** Project only relationship data so maintenance can leave rankings and casts intact. */
export function canonRelationshipPlan(state: CanonState, entries: ReadonlyMap<string, { identity: string }>) {
  const groups = new Map(relationshipRoster(state, entries).map(({ entry, board }) => [entry.identity, board]))
  const eligible = new Set(groups.keys())
  const identity = (id: string) => entries.get(id)?.identity
  const legacyLanes = new Map(CANON_LANES.map(({ id, section }) => [id, {
    section, aligned: new Set(Object.entries(state.slots[id]).flatMap(([slot, outfit]) => {
      const actor = outfit && isMainRank(slot) && state.slots.uma[slot as CanonSlot] ? identity(outfit) : undefined
      return actor ? [actor] : []
    })),
  }]))
  const relationships = activeRelationshipPicks(state.links, eligible).map(({ lane, from, to }) => {
    const { section, aligned } = legacyLanes.get(lane)!
    return { section, from, to, active: aligned.has(from) && aligned.has(to) }
  })
  const seeded = new Map((state.relationshipPicks ? [] : legacySameSlotLinks(state, identity)).map((link) => [relationshipKey(link), link]))
  const links = relationshipPicksFor(state, entries, eligible).map(({ from, to }) => {
    const fromSection = groups.get(from)!, toSection = groups.get(to)!
    const previous = seeded.get(relationshipKey({ from, to }))
    return previous
      ? { kind: 'same-slot' as const, fromSection, toSection, from, to, slot: previous.slot }
      : { kind: 'manual' as const, fromSection, toSection, from, to }
  })
  return { relationships, relationshipMap: { schemaVersion: 1 as const, links } }
}

/** Existing plan readers see the authored Uma order through the original Playable Umas fields. */
export function umaBoardWithCanon(board: BoardState, canon: RankerCanon): BoardState {
  const notes = new Map(board.entries.map(({ id, note }) => [id, note]))
  const ranked = UMA_TIERS.flatMap(({ id: tier }) => sortedSlots(canon.state.slots.uma, tier).flatMap(([, id]) =>
    id ? [{ id, tier, note: notes.get(id) ?? '' }] : []))
  const excluded = canon.state.excluded.uma.map((id) => ({ id, tier: 'F' as const, note: notes.get(id) ?? '' }))
  const used = new Set([...ranked, ...excluded].map(({ id }) => id))
  const unranked = board.entries.filter(({ id, note }) => !used.has(id) && note).map((item) => ({ ...item, tier: null }))
  return { ...board, entries: [...ranked, ...excluded, ...unranked] }
}

export const boardsWithCanon = (states: BoardStates, canon: RankerCanon | null | undefined): BoardStates =>
  canon ? { ...states, umas: umaBoardWithCanon(states.umas, canon) } : states

/** Seed the Quest cast at cutover from the four authored allies at each Uma slot. */
export function questAtCanonCutover(canon: RankerCanon, catalog: TierCatalog, raw: BoardStates, profiles: UmaProfiles, previous: QuestCast): QuestCast {
  const states = boardsWithCanon(raw, canon)
  const ranked = rankedIdentities(catalog, states, profiles)
  const candidates = new Map(questCandidates(catalog, states, profiles, pools(catalog, states, profiles)).map((candidate) => [candidate.id, candidate]))
  const owners = identityByOutfit(catalog, profiles)
  const prior = new Map(previous.parties.map((party) => [party.uma, party]))
  const categories = { ...previous.categories }
  for (const party of prior.values()) {
    for (const pick of Object.values(party.members)) if (pick) delete categories[pick.id]
  }
  const parties = questAnchors(ranked).map(({ uma, tier }) => {
    const slot = sortedSlots(canon.state.slots.uma, tier).find(([, id]) => owners.get(Number(id))?.id === uma.id)?.[0] as CanonSlot | undefined
    if (!slot) return invalid('A Quest party has no canon Uma slot.')
    const party = emptyQuestParty(uma.id), former = prior.get(uma.id)
    party.antagonists.uma = former?.antagonists.uma ?? null
    for (const { id: people } of QUEST_PEOPLES) {
      const lane = CANON_LANES.find(({ section }) => section === people)!.id
      const id = canon.state.slots[lane][slot]
      if (!id) continue
      const candidate = candidates.get(id)
      if (!candidate) return invalid(`Quest ally ${id} is missing from the source catalog.`)
      party.members[people] = { id, board: candidate.board, tier: candidate.tier }
      const oldRole = QUEST_PEOPLES.find(({ id: role }) => former?.members[role]?.id === id)?.id
      party.antagonists[people] = oldRole && former ? former.antagonists[oldRole] : null
      categories[id] = people
    }
    return party
  })
  const rivals = (list: QuestCast['parties']) => list.flatMap((party) => QUEST_MEMBER_IDS.flatMap((id) =>
    party.antagonists[id] ? [party.antagonists[id]!.id] : [])).sort()
  if (JSON.stringify(rivals(parties)) !== JSON.stringify(rivals(previous.parties))) {
    return invalid('The canon changes a Quest party with a personal antagonist. Preserve that pairing before cutover.')
  }
  return parseQuestCast({ ...previous, revision: previous.revision + 1, updatedAt: canon.publishedAt, categories, parties })
}

export function canonPlan(canon: RankerCanon, catalog: TierCatalog, profiles: UmaProfiles) {
  const entries = canonEntries(catalog, profiles)
  const allyPicks = new Set(CANON_LANES.slice(1, 5).flatMap(({ id }) => Object.values(canon.state.slots[id]).filter(isId)))
  const resolve = (id: string) => entries.get(id) ?? invalid(`Unknown canon pick ${id}`)
  const lanes = CANON_LANES.map(({ id, section, label }) => {
    const assigned = new Set(Object.values(canon.state.slots[id]).filter(isId))
    const excluded = new Set(canon.state.excluded[id])
    const tiers = RANKER_BANDS.map(({ id: tier, label, kind }) => ({
      tier, label, kind,
      slots: sortedSlots(canon.state.slots[id], tier).map(([at, pick]) => ({ spot: Number(at.split(':')[1]), pick: pick ? resolve(pick) : null })),
    }))
    const shortlist = canon.candidates[id].filter((pick) => !assigned.has(pick) && !excluded.has(pick) &&
      (id === 'uma' || id === 'enemies' || !allyPicks.has(pick))).map(resolve)
    return { id: section, label, tiers, shortlist, notUsing: [...excluded].map(resolve) }
  })
  const assigned = franchiseAssignments(canon.state)
  const franchiseRankings = FRANCHISE_RANKINGS.map(({ id, label, source }) => {
    const slots = franchiseSlots(canon.state, id)
    const excluded = new Set(franchiseExcluded(canon.state, id))
    return { id, label, franchise: source, tiers: RANKER_BANDS.map(({ id: tier, label, kind }) => ({ tier, label, kind,
      slots: sortedSlots(slots, tier).flatMap(([at, pick]) => pick ? [{ spot: Number(at.split(':')[1]), pick: resolve(pick) }] : []),
    })), shortlist: franchiseSources(id).map((franchise) => ({ franchise,
      candidates: [...entries.values()].filter((pick) => pick.franchise === franchise && !assigned.has(pick.id) && !excluded.has(pick.id)),
    })), notUsing: [...excluded].map(resolve) }
  })
  const officialRoster = franchiseRankings.map(({ id, label, franchise, tiers }) => ({
    id, label, franchise, tiers: tiers.filter(({ kind }) => kind === 'tier'),
  }))
  return { schemaVersion: 1 as const, revision: canon.revision, publishedAt: canon.publishedAt, rankBands: RANKER_BANDS, lanes, franchiseRankings,
    officialRoster,
    ...canonRelationshipPlan(canon.state, entries),
    artBatches: canon.batches }
}
