import { BOARDS, UMA_TIERS, batchOf, boardOf, hasTier, importBoardOf, tierMap, type AnyTier, type BoardId, type BoardStates, type Franchise, type TierCatalog } from './model.js'
import { defaultOutfit, type UmaProfiles } from './profiles.js'
import type { EnemyCast } from './cast.js'
import type { Pools, RankedIdentity } from './plan.js'

export const QUEST_PEOPLES = [
  { id: 'human', name: 'Human' }, { id: 'elf', name: 'Elf' },
  { id: 'tiefling', name: 'Devil' }, { id: 'aasimar', name: 'Angel' },
] as const
export const QUEST_KINGDOMS = [
  { id: 'aldenmark', name: 'Aldenmark', powers: [{ id: 'orc-amazons', name: 'Orc amazons' }, { id: 'succubi', name: 'Succubi' }] },
  { id: 'sunreach', name: 'Sunreach', powers: [{ id: 'dragon-girls', name: 'Dragon girls' }, { id: 'vampires', name: 'Vampires' }] },
  { id: 'sylvane', name: 'Sylvane', powers: [{ id: 'beastgirls', name: 'Beastgirls' }, { id: 'thorn-court', name: 'Thorn Court' }] },
  { id: 'northmarch', name: 'The Northmarch', powers: [{ id: 'dark-elves', name: 'Dark elves' }, { id: 'frost-brides', name: 'Frost brides' }] },
  { id: 'corvenna', name: 'Corvenna', powers: [{ id: 'lamia-sirens', name: 'Lamia and sirens' }, { id: 'kitsune', name: 'Kitsune' }] },
] as const
export const QUEST_POWERS = QUEST_KINGDOMS.flatMap(({ powers }) => [...powers])
export const QUEST_TARGETS = { parties: 50, perTier: 10, perPeople: 50, perPower: 25, allies: 200, antagonists: 250 } as const
export type QuestPeople = typeof QUEST_PEOPLES[number]['id']
export type QuestPower = typeof QUEST_POWERS[number]['id']
export type QuestCategory = QuestPeople | QuestPower | 'not-for-quest'
export const QUEST_MEMBER_IDS = ['uma', 'human', 'elf', 'tiefling', 'aasimar'] as const
export type QuestMember = typeof QUEST_MEMBER_IDS[number]
export type QuestBoard = Exclude<BoardId, 'umas'>

export interface QuestRank {
  board: QuestBoard
  tier: AnyTier | null
}
export interface QuestPick extends QuestRank { id: string }
export interface QuestParty {
  uma: string
  members: Record<QuestPeople, QuestPick | null>
  antagonists: Record<QuestMember, QuestPick | null>
}
export interface QuestCast {
  schemaVersion: 1
  kind: 'party-cast'
  game: 'quest'
  revision: number
  updatedAt: string | null
  categories: Record<string, QuestCategory>
  parties: QuestParty[]
}
export interface QuestCandidate extends QuestPick {
  name: string
  franchise: Franchise | 'uma'
  face: string | null
  art: string | null
  ranks: QuestRank[]
}

export const emptyQuest = (): QuestCast => ({
  schemaVersion: 1, kind: 'party-cast', game: 'quest', revision: 0, updatedAt: null, categories: {}, parties: [],
})
export const emptyQuestParty = (uma: string): QuestParty => ({
  uma, members: { human: null, elf: null, tiefling: null, aasimar: null },
  antagonists: { uma: null, human: null, elf: null, tiefling: null, aasimar: null },
})
export const questCategory = (cast: QuestCast, id: string): QuestCategory | null =>
  Object.hasOwn(cast.categories, id) ? cast.categories[id]! : null
export const isQuestPower = (value: unknown): value is QuestPower => QUEST_POWERS.some(({ id }) => id === value)
export const isQuestCategory = (value: unknown): value is QuestCategory =>
  value === 'not-for-quest' || isQuestPower(value) || QUEST_PEOPLES.some(({ id }) => id === value)
export const questCategoryName = (category: QuestCategory | 'uma' | null): string =>
  category === 'uma' ? 'Uma' : category === 'not-for-quest' ? 'Not for Quest' :
    [...QUEST_PEOPLES, ...QUEST_POWERS].find(({ id }) => id === category)?.name ?? 'Uncategorized'

const object = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
const validId = (value: unknown): value is string => typeof value === 'string' && /^[a-z0-9][a-z0-9-]{0,99}$/.test(value)
const umaId = /^s?[1-9][0-9]{0,8}$/
const isQuestBoard = (value: unknown): value is QuestBoard => typeof value === 'string' && value !== 'umas' && !!boardOf(value)

/** Validate the whole revision, including category compatibility and uniqueness across every party. */
export function parseQuestCast(value: unknown): QuestCast {
  if (!object(value) || value.kind !== 'party-cast' || value.game !== 'quest' || value.schemaVersion !== 1 ||
      typeof value.revision !== 'number' || !Number.isSafeInteger(value.revision) || value.revision < 0 ||
      !(value.updatedAt === null || (typeof value.updatedAt === 'string' && Number.isFinite(Date.parse(value.updatedAt)))) ||
      !object(value.categories) || !Array.isArray(value.parties) || value.parties.length > 2000) {
    throw new Error('Expected a Quest party-cast file at schema version 1.')
  }
  const categories = Object.fromEntries(Object.entries(value.categories).map(([id, category]) => {
    if (!validId(id) || !isQuestCategory(category)) throw new Error('Each candidate needs one valid Quest category.')
    return [id, category]
  }))
  const cast = { ...emptyQuest(), revision: value.revision, updatedAt: value.updatedAt, categories }
  const picks = new Set<string>()
  const anchors = new Set<string>()
  const parsePick = (raw: unknown, fits: (category: QuestCategory | null) => boolean): QuestPick | null => {
    if (raw === null) return null
    if (!object(raw) || !validId(raw.id) || !isQuestBoard(raw.board) || !(raw.tier === null || hasTier(raw.board, raw.tier))) {
      throw new Error('A Quest pick needs an id, board, and board tier (or null).')
    }
    if (!fits(questCategory(cast, raw.id))) throw new Error('A pick’s Quest category must match its slot.')
    if (picks.has(raw.id)) throw new Error('A character can only fill one Quest slot.')
    picks.add(raw.id)
    return { id: raw.id, board: raw.board, tier: raw.tier }
  }
  cast.parties = value.parties.map((entry: unknown): QuestParty => {
    if (!object(entry) || typeof entry.uma !== 'string' || !umaId.test(entry.uma) || anchors.has(entry.uma) ||
        !object(entry.members) || !object(entry.antagonists)) throw new Error('Each Quest party needs one unique Uma and all nine slots.')
    anchors.add(entry.uma)
    const party = emptyQuestParty(entry.uma)
    for (const { id } of QUEST_PEOPLES) party.members[id] = parsePick(entry.members[id], (category) => category === id)
    for (const id of QUEST_MEMBER_IDS) {
      party.antagonists[id] = parsePick(entry.antagonists[id], isQuestPower)
      if (id !== 'uma' && !party.members[id] && party.antagonists[id]) throw new Error('Cast the party member before choosing her antagonist.')
    }
    return party
  })
  return cast
}

/** A unit can travel down multiple source boards, but has one Quest category. Prefer its current ranked board. */
export function questCandidates(catalog: TierCatalog, states: BoardStates, profiles: UmaProfiles, pools: Pools): QuestCandidate[] {
  const ranks = new Map<string, QuestRank[]>()
  for (const { id: board } of BOARDS) {
    if (board === 'umas') continue
    const tiers = tierMap(states[board])
    for (const { id } of pools[board]) {
      const rank = { board, tier: tiers.get(id) ?? null }
      const previous = ranks.get(id) ?? []
      previous.push(rank)
      ranks.set(id, previous)
    }
  }
  const locate = (id: string, fallback: QuestBoard) => {
    const options = ranks.get(id) ?? []
    const rank = options.find(({ tier }) => tier !== null) ?? options[0] ?? { board: fallback, tier: null }
    return { ...rank, ranks: options }
  }
  const npcs = catalog.umas.map((uma): QuestCandidate => {
    const outfit = defaultOutfit(uma, profiles)
    return { id: uma.id, name: uma.name, ...locate(uma.id, 'npcs'), franchise: 'uma', face: outfit?.face ?? uma.face, art: outfit?.portrait ?? uma.portrait }
  })
  return [...npcs, ...catalog.enemies.map((unit): QuestCandidate => {
    const source = importBoardOf(unit.franchise)?.id
    return { id: unit.id, name: unit.name, ...locate(unit.id, source && source !== 'umas' ? source : 'regular-enemies'),
      franchise: unit.franchise, face: unit.images.face ?? unit.images.art ?? null, art: unit.images.art ?? null }
  })]
}

export function questAnchors(ranked: readonly RankedIdentity[]) {
  return UMA_TIERS.flatMap(({ id: tier }) => {
    const batch = batchOf(tier)
    if (batch > 5) return []
    return ranked.filter((uma) => uma.tier === tier).slice(0, QUEST_TARGETS.perTier).map((uma, index) => ({
      uma, tier, wave: (batch - 1) * 2 + Math.floor(index / QUEST_KINGDOMS.length) + 1,
      kingdom: QUEST_KINGDOMS[index % QUEST_KINGDOMS.length]!,
    }))
  })
}

export function seedQuestCast(ranked: readonly RankedIdentity[], candidates: readonly QuestCandidate[], cyberpunk: EnemyCast): QuestCast {
  const cast = emptyQuest()
  const source = new Map(cyberpunk.umas.map((entry) => [entry.uma, entry]))
  const available = new Map(candidates.map((candidate) => [candidate.id, candidate]))
  for (const { uma } of questAnchors(ranked)) {
    const party = emptyQuestParty(uma.id), cyber = source.get(uma.id)
    if (!cyber) continue
    const suggestions = [cyber.boss, ...cyber.subBosses]
    QUEST_PEOPLES.forEach(({ id: people }, index) => {
      const candidate = available.get(suggestions[index] ?? '')
      if (!candidate || questCategory(cast, candidate.id)) return
      const { id, board, tier } = candidate
      cast.categories[id] = people
      party.members[people] = { id, board, tier }
    })
    if (Object.values(party.members).some(Boolean)) cast.parties.push(party)
  }
  return cast
}

export const questParty = (cast: QuestCast, uma: string): QuestParty =>
  cast.parties.find((party) => party.uma === uma) ?? emptyQuestParty(uma)

export const questUsed = (cast: QuestCast): Set<string> => new Set(cast.parties.flatMap(({ members, antagonists }) =>
  [...Object.values(members), ...Object.values(antagonists)].flatMap((pick) => pick ? [pick.id] : [])))

export function withQuestParty(cast: QuestCast, party: QuestParty): QuestCast {
  const others = cast.parties.filter(({ uma }) => uma !== party.uma)
  return { ...cast, parties: [...others, party] }
}

export function swapQuestMembers(cast: QuestCast, uma: string, from: QuestPeople, to: QuestPeople): QuestCast {
  if (from === to) return cast
  const party = questParty(cast, uma)
  const first = party.members[from], second = party.members[to]
  const categories = { ...cast.categories }
  if (first) categories[first.id] = to
  if (second) categories[second.id] = from
  return withQuestParty({ ...cast, categories }, {
    ...party, members: { ...party.members, [from]: second, [to]: first },
    antagonists: { ...party.antagonists, [from]: party.antagonists[to], [to]: party.antagonists[from] },
  })
}

export interface QuestPlanPick {
  id: string
  name: string
  franchise: Franchise | 'uma' | null
  board: BoardId
  boardTier: AnyTier | null
  category: QuestCategory | 'uma' | null
  tierChanged: boolean
  outsideKingdom: boolean
}
export interface QuestPlanMember { pick: QuestPlanPick | null; antagonist: QuestPlanPick | null }

export function questPlan(ranked: readonly RankedIdentity[], candidates: readonly QuestCandidate[], cast: QuestCast) {
  const byId = new Map(candidates.map((candidate) => [candidate.id, candidate]))
  const anchors = questAnchors(ranked)
  const anchorIds = new Set(anchors.map(({ uma }) => uma.id))
  const pick = (saved: QuestPick | null, powers?: readonly { id: QuestPower }[]): QuestPlanPick | null => {
    if (!saved || anchorIds.has(saved.id)) return null
    const current = byId.get(saved.id), category = questCategory(cast, saved.id)
    const tier = current?.tier ?? null
    return { id: saved.id, name: current?.name ?? saved.id, franchise: current?.franchise ?? null, board: current?.board ?? saved.board,
      boardTier: tier, category, tierChanged: !current?.ranks.length || current.board !== saved.board || tier !== saved.tier,
      outsideKingdom: !!powers && !powers.some(({ id }) => id === category) }
  }
  const rows = anchors.map(({ uma, tier, wave, kingdom }) => {
    const stored = questParty(cast, uma.id)
    const center: QuestPlanPick = { id: uma.id, name: uma.name, franchise: 'uma', board: 'umas', boardTier: tier,
      category: 'uma', tierChanged: false, outsideKingdom: false }
    const members = Object.fromEntries(QUEST_PEOPLES.map(({ id }) => {
      const member = pick(stored.members[id])
      return [id, { pick: member, antagonist: member ? pick(stored.antagonists[id], kingdom.powers) : null }]
    })) as Record<QuestPeople, QuestPlanMember>
    return { ...center, characterId: Number(uma.characterId), defaultOutfit: uma.defaultOutfit, order: uma.order, wave,
      kingdom: kingdom.id, antagonist: pick(stored.antagonists.uma, kingdom.powers), members }
  })
  const used = rows.flatMap((row) => QUEST_MEMBER_IDS.flatMap((member) => {
    const pair = member === 'uma' ? { pick: row, antagonist: row.antagonist } : row.members[member]
    return [
      ...(pair.pick ? [{ uma: row.id, member, pick: {
        id: pair.pick.id, name: pair.pick.name, franchise: pair.pick.franchise, board: pair.pick.board, boardTier: pair.pick.boardTier,
        category: pair.pick.category, tierChanged: pair.pick.tierChanged, outsideKingdom: pair.pick.outsideKingdom,
      }, role: 'member' as const }] : []),
      ...(pair.antagonist ? [{ uma: row.id, member, pick: pair.antagonist, role: 'antagonist' as const }] : []),
    ]
  }))
  const categoryCounts = new Map<QuestCategory, number>()
  for (const category of Object.values(cast.categories)) categoryCounts.set(category, (categoryCounts.get(category) ?? 0) + 1)
  const group = (id: QuestCategory | 'uma', target: number, role: 'member' | 'antagonist') => {
    const picks = used.filter((entry) => entry.role === role && entry.pick.category === id)
    return { id, name: questCategoryName(id), target, categorized: id === 'uma' ? anchors.length : categoryCounts.get(id) ?? 0, filled: picks.length, picks }
  }
  const allies = used.filter(({ member, role }) => member !== 'uma' && role === 'member').length
  const antagonists = used.filter(({ role }) => role === 'antagonist').length
  return {
    schemaVersion: 1 as const, game: cast.game, revision: cast.revision, updatedAt: cast.updatedAt,
    tiers: UMA_TIERS.map(({ id: tier }) => ({
      tier, parties: rows.filter(({ boardTier }) => boardTier === tier),
      parked: ranked.filter((uma) => uma.tier === tier && !anchorIds.has(uma.id))
        .map(({ id, name, defaultOutfit, order }) => ({ id, name, defaultOutfit, order })),
    })),
    byPeople: [group('uma', QUEST_TARGETS.parties, 'member'), ...QUEST_PEOPLES.map(({ id }) => group(id, QUEST_TARGETS.perPeople, 'member'))],
    byPower: QUEST_POWERS.map(({ id }) => group(id, QUEST_TARGETS.perPower, 'antagonist')),
    counts: {
      parties: { filled: rows.length, open: QUEST_TARGETS.parties - rows.length, target: QUEST_TARGETS.parties },
      allies: { filled: allies, open: QUEST_TARGETS.allies - allies, target: QUEST_TARGETS.allies },
      antagonists: { filled: antagonists, open: QUEST_TARGETS.antagonists - antagonists, target: QUEST_TARGETS.antagonists },
    },
  }
}
export type QuestPlan = ReturnType<typeof questPlan>
