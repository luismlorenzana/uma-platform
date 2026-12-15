
import { CANON_LANES, CANON_SLOT, FRANCHISES, QUEST_PEOPLES, UMA_TIERS, franchiseAssignments, franchiseExcluded, franchiseSlots, franchiseSources, identityByOutfit, isCrossoverFranchise,
  canPickRelationship, pruneRelationshipState, relationshipKey, relationshipPicksFor, relationshipRoster,
  type CanonLane, type CanonLaneValues, type CanonSlot, type CanonState, type Franchise, type RelationshipPick,
  type FranchiseRanking, type RankerCanon, type SourceRarity, type TierPlan, type UmaTier } from '@uma-platform/tiers'
import type { RankerData } from '../data'

// Browser edits use the original lane IDs. Each lane takes its role from Quest.
export const LANES = CANON_LANES
const QUEST_LANES = QUEST_PEOPLES.map(({ id }) => LANES.find((lane) => lane.section === id)!)
const TRANSFER_LANES = QUEST_LANES.filter((lane) => lane.id !== 'human')
type TransferLane = (typeof TRANSFER_LANES)[number]['id']
export const isTransferLane = (id: unknown): id is TransferLane => TRANSFER_LANES.some((lane) => lane.id === id)

export const SHARED_LANES = LANES.filter((lane) => lane.id !== 'enemies')
export const BANDS = UMA_TIERS.map(({ id }, index) => ({ id, label: index < 5 ? `Tier ${index + 1}` : `DLC ${index - 4}` }))
export type Lane = CanonLane
export type Placement = CanonSlot
type BoardValues<T> = CanonLaneValues<T>
type Source = Franchise | 'uma'

export interface Entry {
  id: string
  identity: string
  name: string
  subtitle: string
  source: Source
  face: string | null
  art: string | null
  render?: string
  rarity?: SourceRarity
  characterId?: number
  sisterOutfit?: number
}
export type PreviewState = CanonState
type PlaceEdit = { kind: 'place'; lane: Lane; id: string; at: Placement | 'shortlist' | 'out'; replace?: string; restore?: true }
type TransferEdit = { kind: 'transfer'; lane: TransferLane; id: string; to: TransferLane; at: Placement; replace: string | null }
export type FranchiseEdit = { kind: 'franchise-place'; board: FranchiseRanking; id: string; from: Placement | null;
  at: Placement | 'shortlist' | 'out'; replace: string | null }
type RelationshipEdit = RelationshipPick & { kind: 'link' | 'unlink'; lane?: Lane }
export type Edit =
  | PlaceEdit
  | TransferEdit
  | FranchiseEdit
  | RelationshipEdit
export const isRelationshipEdit = (edit: Edit): edit is RelationshipEdit => edit.kind === 'link' || edit.kind === 'unlink'
export const isExclusionEdit = (edit: Edit): edit is (PlaceEdit | FranchiseEdit) & { at: 'out' | 'shortlist' } =>
  (edit.kind === 'place' && (edit.at === 'out' || edit.at === 'shortlist' && edit.restore === true)) ||
  (edit.kind === 'franchise-place' && (edit.at === 'out' || edit.at === 'shortlist' && edit.from === null))
export const isAutomaticEdit = (edit: Edit): boolean => edit.kind === 'franchise-place' || isRelationshipEdit(edit) || isExclusionEdit(edit)

export interface Roster {
  entries: Map<string, Entry>
  candidates: BoardValues<string[]>
  baseline: PreviewState
  batches: TierPlan['batches']
  factions: Map<string, string>
  legacyRank: Map<string, string>
  legacyOrder: Map<string, number>
  seedKey: string
  seededPicks: number
  rankedOutfits: number
}

export const bandLabel = (band: UmaTier): string => BANDS.find((item) => item.id === band)?.label ?? band
export const laneLabel = (id: Lane): string => LANES.find((lane) => lane.id === id)!.label
export const sourceLabel = (id: Source): string => FRANCHISES.find((source) => source.id === id)?.label ?? 'Uma Musume'
export const sourceTag: Record<Source, string> = {
  uma: 'UMA', genshin: 'GEN', hsr: 'HSR', wuwa: 'WUWA', zzz: 'ZZZ', hi3: 'HI3', azurlane: 'AZL', nikke: 'NIKKE',
  granblue: 'GBF', arknights: 'AK', priconne: 'PCR',
}

const byLane = <T,>(create: () => T): BoardValues<T> => Object.fromEntries(LANES.map(({ id }) => [id, create()])) as BoardValues<T>

export function seedRoster(data: RankerData, plan: TierPlan, seedRelease = data.release, canon?: RankerCanon): Roster {
  if (plan.schemaVersion !== 2 || plan.kind !== 'tier-plan' || plan.profilesRevision !== data.profiles.revision ||
      plan.enemyCasts.cyberpunk.revision !== data.casts.cyberpunk.revision ||
      plan.boards.some((board) => data.states[board.id].revision !== board.revision)) {
    throw new Error('The local Ranker board, profiles, cast and plan must come from the same snapshot.')
  }
  const identities = identityByOutfit(data.catalog, data.profiles)
  const entries = new Map<string, Entry>()
  for (const uma of data.catalog.umas) {
    for (const outfit of uma.outfits) {
      const who = identities.get(outfit.id)
      if (!who) continue
      entries.set(String(outfit.id), {
        id: String(outfit.id), identity: who.id, name: who.name, subtitle: outfit.title, source: 'uma',
        face: outfit.face ?? uma.face, art: outfit.portrait ?? uma.portrait, render: outfit.render,
        characterId: Number(uma.id), sisterOutfit: who.sister?.outfitId,
      })
    }
  }
  for (const unit of data.catalog.enemies) {
    const endfield = unit.franchise === 'arknights' && unit.id.startsWith('ak-endfield-')
    entries.set(unit.id, {
      id: unit.id, identity: unit.id, name: unit.name,
      subtitle: endfield ? unit.details[0] ?? sourceLabel(unit.franchise) : sourceLabel(unit.franchise),
      source: unit.franchise, rarity: unit.rarity,
      face: unit.images.face ?? unit.images.art ?? null, art: unit.images.art ?? unit.images.splash ?? null,
      // Endfield imports carry a portrait crop as art and the larger operator illustration as splash.
      render: endfield ? unit.images.splash : undefined,
    })
  }
  const baseline: PreviewState = { slots: byLane(() => ({})), excluded: byLane(() => []), links: [] }
  const candidates = byLane<string[]>(() => [])
  const legacyRank = new Map<string, string>()
  const legacyOrder = new Map<string, number>()
  const effectiveFranchise = new Map<string, string | null>()
  const legacyEnemies = new Set<string>()
  for (const board of plan.boards) {
    for (const row of board.order) {
      if (!legacyRank.has(row.id)) {
        legacyRank.set(row.id, `${board.title} · ${row.tier}`)
        legacyOrder.set(row.id, legacyOrder.size)
      }
      if (board.id.endsWith('-bosses')) effectiveFranchise.set(row.id, row.tier)
      if (board.id === 'key-enemies' || board.id === 'regular-enemies') legacyEnemies.add(row.id)
    }
    if (board.id === 'key-enemies' || board.id === 'regular-enemies') {
      for (const row of board.unranked) legacyEnemies.add(row.id)
    }
  }

  for (const entry of entries.values()) {
    if (entry.source === 'uma') {
      candidates.uma.push(entry.id)
    } else if (entry.source === 'nikke') {
      candidates.enemies.push(entry.id)
    } else {
      for (const { id } of QUEST_LANES) {
        if (id !== 'human' || entry.source !== 'azurlane') candidates[id].push(entry.id)
      }
      if (legacyEnemies.has(entry.id)) candidates.enemies.push(entry.id)
    }
  }

  const factions = new Map<string, string>()
  const cast = plan.enemyCasts.cyberpunk
  const factionLabels = new Map(cast.factions.map((faction) => [faction.id, faction.title]))
  const castRows = new Map([...cast.tiers.flatMap((tier) => tier.umas), ...cast.outside].map((row) => [row.uma, row]))
  for (const row of castRows.values()) {
    const faction = factionLabels.get(row.faction)
    if (faction) factions.set(row.uma, faction)
  }
  if (canon) {
    const rankedOutfits = Object.values(canon.state.slots.uma).filter(Boolean).length
    const seededPicks = QUEST_LANES.reduce((count, { id }) => count + Object.values(canon.state.slots[id]).filter(Boolean).length, 0)
    return { entries, candidates: canon.candidates, baseline: canon.state, batches: canon.batches, factions, legacyRank, legacyOrder,
      seedKey: canon.source, rankedOutfits, seededPicks }
  }
  const castIds = new Set<string>()
  const seenOutfits = new Set<number>()
  for (const batch of plan.batches) {
    for (const [index, outfit] of batch.outfits.entries()) {
      const at: Placement = `${batch.tier}:${index + 1}`
      const entry = entries.get(String(outfit))
      if (!entry || seenOutfits.has(outfit)) throw new Error(`Missing or duplicate Uma outfit in art batch ${batch.batch}.`)
      seenOutfits.add(outfit)
      baseline.slots.uma[at] = entry.id
      const row = castRows.get(entry.identity)
      if (!row) continue
      const picks = [row.boss, ...row.subBosses]
      for (const [pickIndex, { id: lane, label }] of QUEST_LANES.entries()) {
        const pick = picks[pickIndex]
        if (!pick) continue
        if (!candidates[lane].includes(pick.id) || castIds.has(pick.id)) {
          throw new Error(`A casting pick cannot be carried into ${label} at ${bandLabel(batch.tier)}, spot ${index + 1}.`)
        }
        baseline.slots[lane][at] = pick.id
        castIds.add(pick.id)
      }
    }
  }

  baseline.excluded.uma = plan.boards.find((board) => board.id === 'umas')?.order
    .filter((row) => row.tier === 'F' && entries.has(row.id)).map((row) => row.id) ?? []
  for (const { id: lane } of QUEST_LANES) {
    baseline.excluded[lane] = candidates[lane].filter((id) => effectiveFranchise.get(id) === 'F' && !castIds.has(id))
  }
  const regular = plan.boards.find((board) => board.id === 'regular-enemies')
  for (const [tier, band] of [['SS', 'T1'], ['S', 'T2']] as const) {
    regular?.order.filter((row) => row.tier === tier && entries.get(row.id)?.source === 'nikke')
      .forEach((row, index) => { baseline.slots.enemies[`${band}:${index + 1}`] = row.id })
  }
  baseline.excluded.enemies = regular?.order.filter((row) => row.tier === 'F' && candidates.enemies.includes(row.id)).map((row) => row.id) ?? []

  return {
    entries, candidates, baseline, batches: plan.batches, factions, legacyRank, legacyOrder,
    seedKey: `${plan.generatedAt}/${seedRelease}`, seededPicks: castIds.size, rankedOutfits: seenOutfits.size,
  }
}

export function positionOf(state: PreviewState, lane: Lane, id: string): Placement | undefined {
  return Object.entries(state.slots[lane]).find(([, occupant]) => occupant === id)?.[0] as Placement | undefined
}

export function laneTransfers(state: PreviewState, lane: Lane, id: string, at: Placement): TransferEdit[] {
  if (!isTransferLane(lane) || !state.slots.uma[at] || state.slots[lane][at] !== id) return []
  return TRANSFER_LANES.filter(({ id }) => id !== lane).map(({ id: to }) => ({
    kind: 'transfer', lane, id, to, at, replace: state.slots[to][at] ?? null,
  }))
}

export function placesInBand(state: PreviewState, lane: Lane, band: UmaTier): number {
  const lanes = lane === 'enemies' ? ['enemies'] as const : SHARED_LANES.map(({ id }) => id)
  return Math.max(10, ...lanes.flatMap((key) => Object.keys(state.slots[key])
    .filter((slot) => slot.startsWith(`${band}:`)).map((slot) => Number(slot.split(':')[1]))))
}

export function rankMove(
  state: PreviewState, lane: Lane, id: string, current: Placement, direction: -1 | 1, wholeTier = false,
): (PlaceEdit & { at: Placement }) | undefined {
  const [band, spot] = current.split(':')
  const index = BANDS.findIndex(({ id: key }) => key === band)
  const here = BANDS[index]
  if (!here) return
  const usesUma = lane !== 'uma' && lane !== 'enemies'
  const slots = state.slots[lane]
  const positions = (tier: UmaTier): Placement[] => Array.from(
    { length: placesInBand(state, lane, tier) }, (_, offset): Placement => `${tier}:${offset + 1}`,
  ).filter((at) => (!usesUma || (state.slots.uma[at] && (!slots[at] || state.slots.uma[current]))) &&
    (lane !== 'uma' || !state.franchiseRankings?.uma?.[at]))
  const within = positions(here.id).filter((at) => direction * (Number(at.split(':')[1]) - Number(spot)) > 0)
  const edge = (choices: Placement[]) => direction < 0 ? choices.at(-1) : choices[0]
  const neighbor = BANDS[index + direction]
  const at = (wholeTier ? undefined : edge(within)) ?? (neighbor && edge(positions(neighbor.id)))
  if (at) return { kind: 'place', id, lane, at, replace: slots[at] ?? undefined }
}

export function available(roster: Roster, state: PreviewState, lane: Lane, id: string): boolean {
  if (!roster.candidates[lane].includes(id)) return false
  if (lane === 'uma' || lane === 'enemies') return true
  return !QUEST_LANES.some(({ id: other }) => other !== lane && positionOf(state, other, id))
}

type RelationshipCandidate = ReturnType<typeof relationshipRoster<Entry>>[number]

export function sortRelationshipCandidates(candidates: RelationshipCandidate[], board: FranchiseRanking, counts: ReadonlyMap<string, number>) {
  return [...candidates].sort((a, b) =>
    Number(b.board === board) - Number(a.board === board) ||
    (counts.get(b.entry.identity) ?? 0) - (counts.get(a.entry.identity) ?? 0) ||
    a.order - b.order || a.spot - b.spot)
}

export function applyEdit(roster: Roster, state: PreviewState, edit: Edit): PreviewState {
  if (edit.kind === 'franchise-place') return applyFranchiseEdit(roster.entries, state, edit)
  if (isRelationshipEdit(edit)) {
    const eligible = new Set(relationshipRoster(state, roster.entries).map(({ entry }) => entry.identity))
    const picks = relationshipPicksFor(state, roster.entries, eligible)
    const key = relationshipKey(edit)
    if (edit.kind === 'unlink') {
      const remaining = picks.filter((pick) => relationshipKey(pick) !== key)
      return remaining.length < picks.length ? { ...state, relationshipPicks: remaining } : state
    }
    if (!canPickRelationship(picks, edit)) return state
    if (!eligible.has(edit.from) || !eligible.has(edit.to)) return state
    return { ...state, relationshipPicks: [...picks, { from: edit.from, to: edit.to }] }
  }
  const { lane } = edit
  if (edit.kind === 'transfer') {
    const { to, id, at, replace } = edit
    if (lane === to || !state.slots.uma[at] || state.slots[lane][at] !== id ||
        (state.slots[to][at] ?? null) !== replace || !roster.candidates[to].includes(id) ||
        (replace !== null && !roster.candidates[lane].includes(replace))) return state
    return {
      ...state,
      slots: { ...state.slots, [lane]: { ...state.slots[lane], [at]: replace }, [to]: { ...state.slots[to], [at]: id } },
      excluded: {
        ...state.excluded,
        [lane]: state.excluded[lane].filter((candidate) => candidate !== replace),
        [to]: state.excluded[to].filter((candidate) => candidate !== id),
      },
    }
  }
  if (!available(roster, state, lane, edit.id)) return state
  if (edit.restore && !state.excluded[lane].includes(edit.id)) return state
  const old = positionOf(state, lane, edit.id)
  const slots = { ...state.slots[lane] }
  if (edit.at !== 'shortlist' && edit.at !== 'out') {
    const [band, position] = edit.at.split(':')
    const n = Number(position)
    if (!BANDS.some(({ id }) => id === band) || !Number.isSafeInteger(n) || n < 1 || n > placesInBand(state, lane, band as UmaTier) + 1) return state
    const occupied = slots[edit.at]
    if (occupied === edit.id || (occupied && edit.replace !== occupied) ||
        (lane === 'uma' && state.franchiseRankings?.uma?.[edit.at])) return state
    if (lane !== 'uma' && lane !== 'enemies' && (!state.slots.uma[edit.at] || (!!occupied && !!old && !state.slots.uma[old]))) return state
    if (old) {
      slots[old] = null
      if (occupied) slots[old] = occupied
    }
    slots[edit.at] = edit.id
  } else if (old) {
    slots[old] = null
  }
  const prior = state.excluded[lane]
  if (edit.at === 'shortlist' && !old && !prior.includes(edit.id)) return state
  if (edit.at === 'out' && prior.includes(edit.id)) return state
  const excluded = prior.filter((id) => id !== edit.id)
  if (edit.at === 'out') excluded.push(edit.id)
  return { ...state, slots: { ...state.slots, [lane]: slots }, excluded: { ...state.excluded, [lane]: excluded } }
}

const franchisePosition = (slots: ReturnType<typeof franchiseSlots>, id: string): Placement | null =>
  (Object.keys(slots) as Placement[]).find((slot) => slots[slot] === id) ?? null

export function applyFranchiseEdit(entries: Roster['entries'], state: PreviewState, edit: FranchiseEdit): PreviewState {
  const { board, id, from, at, replace } = edit
  const entry = entries.get(id)
  const destination = at === 'shortlist' || at === 'out' ? null : at
  if (!entry || !franchiseSources(board).includes(entry.source) || from === at || (destination && !CANON_SLOT.test(destination))) return state
  const ranked = franchiseSlots(state, board)
  const current = franchisePosition(ranked, id)
  if (at !== 'out' && from !== current) return state
  const occupant = destination ? ranked[destination] ?? null : null
  if (occupant !== replace) return state

  const original = board === 'uma' && entry.source === 'uma'
  const shared = isCrossoverFranchise(entry.source)
  if (destination && shared && franchiseAssignments(state).get(id)?.some((assigned) => assigned !== board)) return state
  const exclusionKey = shared ? 'crossovers' : board
  const previous = original ? state.excluded.uma : state.franchiseExcluded?.[exclusionKey] ?? []
  const withExcluded = (next: PreviewState, ids: string[]): PreviewState => original
    ? { ...next, excluded: { ...next.excluded, uma: ids } }
    : { ...next, franchiseExcluded: { ...next.franchiseExcluded, [exclusionKey]: ids } }
  if (previous.includes(id)) return at === 'shortlist' ? withExcluded(state, previous.filter((pick) => pick !== id)) : state
  if (at === 'shortlist' && !from) return state
  if (shared && at === 'out') {
    const franchiseRankings = { ...state.franchiseRankings }
    for (const key of Object.keys(franchiseRankings) as FranchiseRanking[]) {
      const slots = franchiseRankings[key]
      if (!slots || !Object.values(slots).includes(id)) continue
      franchiseRankings[key] = Object.fromEntries(Object.entries(slots).filter(([, pick]) => pick !== id))
    }
    return withExcluded({ ...state, franchiseRankings }, [...previous, id])
  }
  if (at === 'out' && !current) return withExcluded(state, [...previous, id])

  const extra = { ...state.franchiseRankings?.[board] }
  const umas = { ...state.slots.uma }
  if (current) {
    delete extra[current]
    if (original) umas[current] = null
  }
  if (destination) {
    if (occupant) {
      delete extra[destination]
      if (board === 'uma' && state.slots.uma[destination]) {
        umas[destination] = null
        if (from) umas[from] = occupant
      } else if (from) extra[from] = occupant
    }
    if (original) umas[destination] = id
    else extra[destination] = id
  }
  const next: PreviewState = {
    ...state,
    ...(board === 'uma' ? { slots: { ...state.slots, uma: umas } } : {}),
    franchiseRankings: { ...state.franchiseRankings, [board]: extra },
  }
  return at === 'out' ? withExcluded(next, [...previous, id]) : next
}

/** Flagging takes precedence over earlier manual placements for that character. */
export function queueEdit(roster: Roster, draft: readonly Edit[], change: Edit): Edit[] {
  if (!isExclusionEdit(change) || change.at !== 'out') return [...draft, change]
  const entry = roster.entries.get(change.id)
  const onUma = (edit: PlaceEdit | FranchiseEdit) => edit.kind === 'place' ? edit.lane === 'uma' : edit.board === 'uma'
  const umaOutfit = entry?.source === 'uma' && onUma(change)
  const remaining = draft.filter((edit) => {
    if (edit.kind !== 'place' || edit.id !== change.id || isAutomaticEdit(edit)) return true
    return !(umaOutfit && edit.lane === 'uma') && !(change.kind === 'place' && edit.lane === change.lane)
  })
  return [...remaining, change]
}

/** A reviewed move can use the current source and destination after the cloud ranking has changed. */
export function reviewFranchiseMove(roster: Roster, state: PreviewState, edit: FranchiseEdit): FranchiseEdit | null {
  if (edit.at === 'out' || isExclusionEdit(edit) || franchiseExcluded(state, edit.board).includes(edit.id)) return null
  const slots = franchiseSlots(state, edit.board)
  const revised = { ...edit, from: franchisePosition(slots, edit.id), replace: edit.at === 'shortlist' ? null : slots[edit.at] ?? null }
  return applyFranchiseEdit(roster.entries, state, revised) === state ? null : revised
}

/** A conflicting move holds its board's later placements until the author reviews it. */
export function automaticDraft(roster: Roster, published: PreviewState, draft: readonly Edit[], includeManual = false) {
  let state: PreviewState = { ...published, relationshipPicks: relationshipPicksFor(published, roster.entries) }
  const edits: Edit[] = []
  const conflicts = new Map<FranchiseRanking, FranchiseEdit>()
  let linksBlocked = false
  for (const edit of draft) {
    if (isExclusionEdit(edit)) {
      const next = applyEdit(roster, state, edit)
      const excluded = edit.kind === 'place' ? next.excluded[edit.lane] : franchiseExcluded(next, edit.board)
      if (excluded.includes(edit.id) === (edit.at === 'out')) {
        edits.push(edit)
        state = next
      }
      continue
    }
    if (edit.kind === 'franchise-place') {
      if (conflicts.has(edit.board)) continue
      const slots = franchiseSlots(state, edit.board)
      const alreadyPlaced = edit.at === 'shortlist'
        ? franchisePosition(slots, edit.id) === null && !franchiseExcluded(state, edit.board).includes(edit.id)
        : edit.at !== 'out' && slots[edit.at] === edit.id && (!edit.from || (slots[edit.from] ?? null) === edit.replace)
      const next = applyEdit(roster, state, edit)
      if (next === state && !alreadyPlaced) { conflicts.set(edit.board, edit); continue }
      edits.push(edit)
      state = next
      continue
    }
    if (!isRelationshipEdit(edit)) {
      if (includeManual) { state = applyEdit(roster, state, edit); edits.push(edit) }
      continue
    }
    if (linksBlocked) continue
    if (edit.kind === 'link' && state.relationshipPicks?.some((pick) => relationshipKey(pick) === relationshipKey(edit))) {
      edits.push(edit)
      continue
    }
    const next = applyEdit(roster, state, edit)
    if (next === state && edit.kind === 'link') { linksBlocked = true; continue }
    edits.push(edit)
    state = next
  }
  return { edits, state: edits.length ? pruneRelationshipState(state, roster.entries) : published, conflicts: [...conflicts.values()] }
}
