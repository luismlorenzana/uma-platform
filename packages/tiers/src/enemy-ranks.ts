import { QUEST_KINGDOMS, QUEST_PEOPLES, questCategory, type QuestCandidate, type QuestCast, type QuestCategory, type QuestPower } from './quest-cast.js'
import { isUmaTier, type BoardStates, type TierCatalog, type UmaTier } from './model.js'
import type { Pools } from './plan.js'
import type { RankerCanon } from './ranker-canon.js'

export const ENEMY_RANK_GAMES = ['cyberpunk', 'quest'] as const
export type EnemyRankGame = typeof ENEMY_RANK_GAMES[number]
export const isEnemyRankGame = (game: unknown): game is EnemyRankGame => ENEMY_RANK_GAMES.some((id) => id === game)
export const enemyRankPath = (game: EnemyRankGame) => `enemy-ranks/${game}.json`
export const ENEMY_RANKS = [
  { id: 'queens', label: 'Queens' },
  { id: 'generals', label: 'Generals' },
  { id: 'lieutenants', label: 'Lieutenants' },
] as const
export type EnemyRank = typeof ENEMY_RANKS[number]['id']

const storyRanks = ['Crown', 'Great lady', 'Captain', 'Agent', 'Rival'] as const
export const QUEST_ENEMY_RANKS_PER_POWER = 13
const questRankAt = (spot: number): EnemyRank => spot === 1 ? 'queens' : spot <= 4 ? 'generals' : 'lieutenants'

interface PowerSpec {
  faction: string
  counts: readonly [crown: number, greatLady: number, captain: number, agent: number, rival: number]
  label?: string
  subtypes?: readonly string[]
}

// These counts recover the original story rank at each numbered slot.
const powerSpecs: Record<QuestPower, PowerSpec> = {
  'orc-amazons': { faction: 'Iron Horde', counts: [1, 3, 12, 6, 3] },
  succubi: { faction: 'Brass Covenant', counts: [1, 4, 7, 10, 3] },
  'dragon-girls': { faction: 'Ember Throne', counts: [1, 6, 7, 8, 3] },
  vampires: { faction: 'Velvet Houses', counts: [1, 5, 5, 7, 7] },
  beastgirls: { faction: 'Fang Thrones', counts: [1, 5, 6, 8, 5], subtypes: ['Wolf', 'Cat', 'Tiger', 'Bunny', 'Bear'] },
  'thorn-court': { faction: 'Thorn Court', label: 'Dryads and fairy queens', counts: [1, 6, 4, 9, 5], subtypes: ['Dryad', 'Fairy queen'] },
  'dark-elves': { faction: 'Umbral Court', counts: [1, 4, 8, 6, 6] },
  'frost-brides': { faction: 'Rime Court', counts: [1, 7, 4, 10, 3] },
  'lamia-sirens': { faction: 'Coral Dominion', counts: [1, 4, 10, 3, 7], subtypes: ['Lamia', 'Siren'] },
  kitsune: { faction: 'Gilded Tails', counts: [1, 3, 5, 13, 3] },
}

export interface EnemyRankSlot {
  key: string
  spot: number
  rank: EnemyRank
  storyRank?: typeof storyRanks[number]
  power?: QuestPower
}

const slotKey = (group: string, spot: number) => `${group}/${String(spot).padStart(2, '0')}`

const storyKingdoms = QUEST_KINGDOMS.map(({ id, name, powers }) => ({
  id, name,
  powers: powers.map(({ id, name }, i) => {
    const spec = powerSpecs[id]
    let spot = 0
    const slots = storyRanks.flatMap((storyRank, i): EnemyRankSlot[] =>
      Array.from({ length: spec.counts[i]! }, () => ({ key: slotKey(id, ++spot), spot, rank: questRankAt(spot), storyRank, power: id })))
    return { id, name: spec.label ?? name, faction: spec.faction, position: i === 0 ? 'Border' : 'Court', subtypes: spec.subtypes ?? [], slots }
  }),
}))
const storySlots = new Map(storyKingdoms.flatMap(({ powers }) => powers.flatMap(({ slots }) => slots.map((slot) => [slot.key, slot] as const))))
export const QUEST_ENEMY_KINGDOMS = storyKingdoms.map((kingdom) => ({
  ...kingdom, powers: kingdom.powers.map((power) => ({ ...power, slots: power.slots.slice(0, QUEST_ENEMY_RANKS_PER_POWER) })),
}))
const questRankKeys = new Set(QUEST_ENEMY_KINGDOMS.flatMap(({ powers }) => powers.flatMap(({ slots }) => slots.map(({ key }) => key))))
export const QUEST_ENEMY_RANK_TOTAL = questRankKeys.size
export const isEnemyRankSlot = (game: EnemyRankGame, key: string): boolean =>
  game === 'quest' ? questRankKeys.has(key) : cyberpunkSlot(key) !== undefined

export interface EnemyRankPick { id: string; subtype?: string }
export interface EnemyRankBoard {
  schemaVersion: 1
  kind: 'enemy-ranks'
  game: EnemyRankGame
  revision: number
  slots: Record<string, EnemyRankPick | null>
}
export interface EnemyRankCandidate extends Omit<QuestCandidate, 'ranks'> {
  oldEnemyTier: UmaTier | null
  questCategory: QuestCategory | null
  eligible: boolean
}
export interface EnemyRankData { board: EnemyRankBoard; candidates: EnemyRankCandidate[] }

export const emptyEnemyRankBoard = (game: EnemyRankGame): EnemyRankBoard => ({
  schemaVersion: 1, kind: 'enemy-ranks', game, revision: 0,
  slots: game === 'quest' ? Object.fromEntries([...questRankKeys].map((key) => [key, null])) : {},
})

function cyberpunkSlot(key: string): EnemyRankSlot | undefined {
  const [rank, number, extra] = key.split('/')
  const spot = Number(number)
  const row = ENEMY_RANKS.find(({ id }) => id === rank)
  if (extra !== undefined || !row || !Number.isInteger(spot) || spot < 1 || spot > 999 || key !== slotKey(row.id, spot)) return undefined
  return { key, spot, rank: row.id }
}

export function cyberpunkRankSlots(board: EnemyRankBoard, rank: EnemyRank): EnemyRankSlot[] {
  return Object.keys(board.slots).flatMap((key) => {
    const slot = cyberpunkSlot(key)
    return slot?.rank === rank ? [slot] : []
  }).sort((a, b) => a.spot - b.spot)
}

export function nextCyberpunkSlot(board: EnemyRankBoard, rank: EnemyRank): EnemyRankSlot | undefined {
  const spot = (cyberpunkRankSlots(board, rank).at(-1)?.spot ?? 0) + 1
  return cyberpunkSlot(slotKey(rank, spot))
}

const object = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

export function parseEnemyRankBoard(value: unknown, game: EnemyRankGame): EnemyRankBoard {
  if (!object(value) || value.schemaVersion !== 1 || value.kind !== 'enemy-ranks' || value.game !== game ||
      typeof value.revision !== 'number' || !Number.isSafeInteger(value.revision) || value.revision < 0 || !object(value.slots)) {
    throw new Error('Expected an enemy rank board at schema version 1.')
  }
  const inputSlots = value.slots
  if (game === 'quest' && [...questRankKeys].some((key) => !Object.hasOwn(inputSlots, key))) {
    throw new Error(`Quest needs all ${QUEST_ENEMY_RANK_TOTAL} ranking slots.`)
  }
  const picks = new Set<string>()
  const board = emptyEnemyRankBoard(game)
  board.revision = value.revision
  board.slots = Object.fromEntries(Object.entries(inputSlots).flatMap(([key, pick]): [string, EnemyRankPick | null][] => {
    const slot = game === 'quest' ? storySlots.get(key) : cyberpunkSlot(key)
    if (!slot) throw new Error('Unknown enemy ranking slot.')
    // Old drafts can keep a pick from a retired slot until the author ranks that candidate again.
    if (pick === null) return isEnemyRankSlot(game, key) ? [[key, null]] : []
    if (!object(pick) || typeof pick.id !== 'string' || !/^[a-z0-9][a-z0-9-]{0,99}$/.test(pick.id)) {
      throw new Error('Each filled enemy slot needs a candidate ID.')
    }
    if (picks.has(pick.id)) throw new Error('An enemy can only occupy one slot per game.')
    picks.add(pick.id)
    const options = slot.power ? powerSpecs[slot.power].subtypes : undefined
    if (pick.subtype !== undefined && (typeof pick.subtype !== 'string' || !options?.includes(pick.subtype))) {
      throw new Error('This subtype does not belong to the selected power.')
    }
    return [[key, { id: pick.id, ...(pick.subtype === undefined ? {} : { subtype: pick.subtype }) }]]
  }))
  return board
}

/** Candidate availability is shared between the editor and its save validation. */
export function enemyRankCandidates(game: EnemyRankGame, catalog: TierCatalog, boards: BoardStates, pools: Pools,
  candidates: readonly QuestCandidate[], canon: RankerCanon | null, casts: readonly (QuestCast | null)[]): EnemyRankCandidate[] {
  const leftOut = new Set(Object.values(boards).flatMap((board) => board.out ?? []))
  const npcs = new Set(pools.npcs.map(({ id }) => id))
  const oldRanks = new Map(Object.entries(canon?.state.slots.enemies ?? {}).flatMap(([slot, id]) => {
    const tier = slot.split(':')[0]
    return id && isUmaTier(tier) ? [[id, tier] as const] : []
  }))
  const allies = new Set(casts.flatMap((cast) => cast?.parties.flatMap((party) =>
    [party.uma, ...Object.values(party.members).flatMap((pick) => pick ? [pick.id] : [])]) ?? []))
  const peoples = new Set<string>(QUEST_PEOPLES.map(({ id }) => id))
  const splashes = new Map(catalog.enemies.map(({ id, images }) => [id, images.splash]))
  return candidates.filter(({ id, franchise }) => !leftOut.has(id) && (franchise !== 'uma' || npcs.has(id))).map((candidate) => {
    const { ranks: _ranks, ...source } = candidate
    const category = casts.map((cast) => cast && questCategory(cast, candidate.id)).find((value) => value !== null) ?? null
    return { ...source, art: source.art ?? splashes.get(source.id) ?? null, oldEnemyTier: oldRanks.get(source.id) ?? null,
      questCategory: category, eligible: game === 'cyberpunk' || (!allies.has(source.id) && !peoples.has(category ?? '') && category !== 'not-for-quest') }
  })
}

export function enemyRankPlan(boards: Partial<Record<EnemyRankGame, EnemyRankBoard>>, candidates: readonly QuestCandidate[]) {
  const byId = new Map(candidates.map((candidate) => [candidate.id, candidate]))
  const rows = (board: EnemyRankBoard, getSlots: (rank: EnemyRank) => EnemyRankSlot[]) =>
    ENEMY_RANKS.map(({ id, label }) => {
      const slots = getSlots(id).map((slot) => {
        const pick = board.slots[slot.key]
        const who = pick && byId.get(pick.id)
        return { ...slot, pick: pick ? { ...pick, name: who?.name ?? null, franchise: who?.franchise ?? null,
          board: who?.board ?? null, tier: who?.tier ?? null, face: who?.face ?? null, art: who?.art ?? null } : null }
      })
      const filled = slots.filter(({ pick }) => pick !== null).length
      return { id, label, filled, open: slots.length - filled, slots }
    })
  const quest = boards.quest ?? emptyEnemyRankBoard('quest')
  const cyberpunk = boards.cyberpunk ?? emptyEnemyRankBoard('cyberpunk')
  return {
    quest: { schemaVersion: 1 as const, revision: quest.revision, target: QUEST_ENEMY_RANK_TOTAL,
      kingdoms: QUEST_ENEMY_KINGDOMS.map(({ powers, ...kingdom }) => ({
        ...kingdom, powers: powers.map(({ slots, ...power }) => ({ ...power, ranks: rows(quest, (rank) => slots.filter((slot) => slot.rank === rank)) })),
      })) },
    cyberpunk: { schemaVersion: 1 as const, revision: cyberpunk.revision, ranks: rows(cyberpunk, (rank) => cyberpunkRankSlots(cyberpunk, rank)) },
  }
}
