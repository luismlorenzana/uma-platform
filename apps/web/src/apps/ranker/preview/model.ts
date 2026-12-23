import { FRANCHISES, FRANCHISE_RANKINGS, RANKER_BANDS, RANKER_SLOT, canPickRelationship, franchiseAssignments, franchiseExcluded, franchiseSlots, franchiseSources,
  identityByOutfit, isCrossoverFranchise, pruneRelationshipState, relationshipKey, relationshipPicksFor, relationshipRoster,
  type CanonSlot, type CanonState, type Franchise, type FranchiseRanking, type RankerCanon, type RelationshipPick,
  type SourceRarity, type UmaTier } from '@uma-platform/tiers'
import type { RankerData } from '../data'

export const BANDS = RANKER_BANDS
export type BandSet = 'tiers' | 'dlc'
export type Placement = CanonSlot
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
export type FranchiseEdit = { kind: 'franchise-place'; board: FranchiseRanking; id: string; from: Placement | null;
  at: Placement | 'shortlist' | 'out'; replace: string | null }
type RelationshipEdit = RelationshipPick & { kind: 'link' | 'unlink' }
export type Edit = FranchiseEdit | RelationshipEdit
export const isRelationshipEdit = (edit: Edit): edit is RelationshipEdit => edit.kind === 'link' || edit.kind === 'unlink'
export const isExclusionEdit = (edit: Edit): edit is FranchiseEdit & { at: 'out' | 'shortlist' } =>
  edit.kind === 'franchise-place' && (edit.at === 'out' || edit.at === 'shortlist' && edit.from === null)

export interface Roster {
  entries: Map<string, Entry>
  /** Which published boards a browser draft belongs to. */
  seedKey: string
}

export const bandLabel = (band: UmaTier): string => BANDS.find((item) => item.id === band)?.label ?? band
export const boardLabel = (id: FranchiseRanking): string => FRANCHISE_RANKINGS.find(board => board.id === id)!.label
export const sourceLabel = (id: Source): string => FRANCHISES.find((source) => source.id === id)?.label ?? 'Group 1'
export const sourceTag: Record<Source, string> = {
  uma: 'Group 1', genshin: 'Group 2', hsr: 'Group 3', wuwa: 'Group 4', zzz: 'Group 5',
  hi3: 'Crossover 1', azurlane: 'Crossover 2', granblue: 'Crossover 3', arknights: 'Crossover 4',
  priconne: 'Crossover 5', nikke: 'Enemy catalog',
}
export const matchesEntry = (entry: Entry, query: string): boolean => !query ||
  `${entry.name} ${entry.subtitle} ${sourceLabel(entry.source)} ${sourceTag[entry.source]}`.toLowerCase().includes(query.toLowerCase())

export function seedRoster(data: Pick<RankerData, 'catalog' | 'profiles'>, canon: Pick<RankerCanon, 'source'>): Roster {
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
      // This catalog stores a portrait crop as art and the larger reference as splash.
      render: endfield ? unit.images.splash : undefined,
    })
  }
  return { entries, seedKey: canon.source }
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
  const eligible = new Set(relationshipRoster(state, roster.entries).map(({ entry }) => entry.identity))
  const picks = relationshipPicksFor(state, roster.entries, eligible)
  const key = relationshipKey(edit)
  if (edit.kind === 'unlink') {
    const remaining = picks.filter((pick) => relationshipKey(pick) !== key)
    return remaining.length < picks.length ? { ...state, relationshipPicks: remaining } : state
  }
  if (!canPickRelationship(picks, edit) || !eligible.has(edit.from) || !eligible.has(edit.to)) return state
  return { ...state, relationshipPicks: [...picks, { from: edit.from, to: edit.to }] }
}

const franchisePosition = (slots: ReturnType<typeof franchiseSlots>, id: string): Placement | null =>
  (Object.keys(slots) as Placement[]).find((slot) => slots[slot] === id) ?? null

export function applyFranchiseEdit(entries: Roster['entries'], state: PreviewState, edit: FranchiseEdit): PreviewState {
  const { board, id, from, at, replace } = edit
  const entry = entries.get(id)
  const destination = at === 'shortlist' || at === 'out' ? null : at
  if (!entry || !franchiseSources(board).includes(entry.source) || from === at || (destination && !RANKER_SLOT.test(destination))) return state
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

/** A reviewed move can use the current source and destination after the cloud ranking has changed. */
export function reviewFranchiseMove(roster: Roster, state: PreviewState, edit: FranchiseEdit): FranchiseEdit | null {
  if (edit.at === 'out' || isExclusionEdit(edit) || franchiseExcluded(state, edit.board).includes(edit.id)) return null
  const slots = franchiseSlots(state, edit.board)
  const revised = { ...edit, from: franchisePosition(slots, edit.id), replace: edit.at === 'shortlist' ? null : slots[edit.at] ?? null }
  return applyFranchiseEdit(roster.entries, state, revised) === state ? null : revised
}

/** A conflicting move holds its board's later placements until the author reviews it. */
export function automaticDraft(roster: Roster, published: PreviewState, draft: readonly Edit[]) {
  let state: PreviewState = { ...published, relationshipPicks: relationshipPicksFor(published, roster.entries) }
  const edits: Edit[] = []
  const conflicts = new Map<FranchiseRanking, FranchiseEdit>()
  let linksBlocked = false
  for (const edit of draft) {
    if (isExclusionEdit(edit)) {
      const next = applyEdit(roster, state, edit)
      if (franchiseExcluded(next, edit.board).includes(edit.id) === (edit.at === 'out')) {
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
