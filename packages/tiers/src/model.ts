// The tier boards (P113), moved online as the Uma Ranker (P127, P131). Playable Umas ranks each outfit on ten straight
// tiers, T1 to T10, one art batch each (P131); Uma NPCs keeps SSS to F (P122, P124). The boards that ranked the other
// franchises' heroines as bosses and enemies are gone (UC60): everyone is on the five groups' boards (ranker-franchises.ts).
// Shared by the API and the pages, so nothing here imports Node.

// ---- Scales ----

export const TIERS = [
  { id: 'SSS', label: 'Headliners', description: 'The very top: author before the first cast.' },
  { id: 'SS', label: 'First cast', description: 'Author first.' },
  { id: 'S', label: 'Next wave', description: 'Right after the first cast.' },
  { id: 'A', label: 'Later wave', description: 'The last of this cast.' },
  { id: 'B', label: 'Alternative', description: 'Leaves this cast; a good alternative.' },
  { id: 'F', label: 'On file', description: 'Leaves this cast; unlikely.' },
] as const
export type Tier = typeof TIERS[number]['id']
const TIER_IDS: readonly string[] = TIERS.map((t) => t.id)
export const isTier = (value: unknown): value is Tier => typeof value === 'string' && TIER_IDS.includes(value)
/** On Uma NPCs SSS, SS, S and A are the cast. */
export const CAST_TIERS: readonly Tier[] = ['SSS', 'SS', 'S', 'A']
/** The old boards' five tiers on the lettered scale (P113): SS stays, A1 is S, A2 is A, B and F stay. */
export const LEGACY_TIER: Readonly<Record<string, Tier>> = { SS: 'SS', A1: 'S', A2: 'A', B: 'B', F: 'F' }

/** Playable Umas' ten tiers (P131): each one an art batch, authored in order. */
export const UMA_TIERS = [
  { id: 'T1', label: 'Tier 1', description: 'Art batch 1: authored first.' },
  { id: 'T2', label: 'Tier 2', description: 'Art batch 2.' },
  { id: 'T3', label: 'Tier 3', description: 'Art batch 3.' },
  { id: 'T4', label: 'Tier 4', description: 'Art batch 4.' },
  { id: 'T5', label: 'Tier 5', description: 'Art batch 5.' },
  { id: 'T6', label: 'Tier 6', description: 'Art batch 6.' },
  { id: 'T7', label: 'Tier 7', description: 'Art batch 7.' },
  { id: 'T8', label: 'Tier 8', description: 'Art batch 8.' },
  { id: 'T9', label: 'Tier 9', description: 'Art batch 9.' },
  { id: 'T10', label: 'Tier 10', description: 'Art batch 10: authored last.' },
] as const
export type UmaTier = typeof UMA_TIERS[number]['id']
const UMA_TIER_IDS: readonly string[] = UMA_TIERS.map((t) => t.id)
export const isUmaTier = (value: unknown): value is UmaTier => typeof value === 'string' && UMA_TIER_IDS.includes(value)
/** An Uma tier's batch number, 1 to 10. */
export const batchOf = (tier: UmaTier): number => UMA_TIER_IDS.indexOf(tier) + 1
/** Playable Umas' F (P133): outfits the owner won't use. Not a batch and not the cast; its row starts collapsed. */
export const UMA_F = { id: 'F', label: 'Not used', description: 'Outfits you won’t use: in no batch.' } as const
export type AnyTier = Tier | UmaTier
export interface TierInfo { readonly id: AnyTier; readonly label: string; readonly description: string }

// ---- Boards ----

export type BoardId = 'umas' | 'npcs'
export interface Board {
  readonly id: BoardId
  /** `outfit`: Playable Umas, one card an outfit (P131); `uma`: a card a character. */
  readonly kind: 'outfit' | 'uma'
  readonly title: string
  readonly short: string
  /** One line on the tile and under the title. */
  readonly blurb: string
  /** Who is on the board, in words. */
  readonly pool: string
  /** The boards whose leftovers join this one. */
  readonly from: readonly BoardId[]
  /** Where this board's leftovers go. */
  readonly next: BoardId | null
}
export const BOARDS: readonly Board[] = [
  { id: 'umas', kind: 'outfit', title: 'Playable Umas', short: 'Playable', from: [], next: 'npcs',
    blurb: 'Every outfit on ten tiers, one art batch each. Sisters with an outfit of their own rank as themselves.',
    pool: 'Every Uma outfit, each ranked on its own (P131).' },
  { id: 'npcs', kind: 'uma', title: 'Uma NPCs', short: 'NPCs', from: ['umas'], next: null,
    blurb: 'The townsfolk, rivals and familiar faces around the cast.',
    pool: 'Every Uma none of whose own outfits is ranked on Playable Umas.' },
]
export const BOARD_IDS = BOARDS.map((b) => b.id)
export const boardOf = (id: string): Board | undefined => BOARDS.find((b) => b.id === id)
/** Playable Umas' tiers: the ten batches, then F (P131, P133). */
export const PLAYABLE_TIERS: readonly TierInfo[] = [...UMA_TIERS, UMA_F]
/** A board's tiers, best first: T1–T10 and F on Playable Umas (P131, P133), SSS to F on Uma NPCs (P124). */
export const tiersOf = (board: BoardId): readonly TierInfo[] => (board === 'umas' ? PLAYABLE_TIERS : TIERS)
export const tierIdsOf = (board: BoardId): AnyTier[] => tiersOf(board).map((t) => t.id)
export const hasTier = (board: BoardId, tier: unknown): tier is AnyTier => tiersOf(board).some((t) => t.id === tier)
/** In the board's cast: a batch (T1–T10) on Playable Umas, where F is not used; SSS to A on Uma NPCs. */
export function inCast(board: BoardId, tier: AnyTier | null | undefined): boolean {
  if (!tier) return false
  return board === 'umas' ? isUmaTier(tier) : (CAST_TIERS as readonly string[]).includes(tier)
}
// ---- The catalog the boards rank ----

/**
 * The five playstyles: the old outfit board's aptitude buckets (uma-rpg Classes v3 / CV19), each with its calling, from
 * an outfit's best running-style grades.
 */
export const WAYS = [
  { id: 'front', label: 'Warrior', bucket: 'Front / Front + Pace', short: 'Front', rule: 'Front among the best styles wins every tie.' },
  { id: 'pace', label: 'Spellblade', bucket: 'Pure Pace', short: 'Pace', rule: 'Pace is the only style at the highest grade.' },
  { id: 'pace-late', label: 'Mage', bucket: 'Pace + Late', short: 'Pace + Late', rule: 'Pace tied with Late or End, with no Front.' },
  { id: 'late', label: 'Healer', bucket: 'Pure Late', short: 'Late', rule: 'Late is the only style at the highest grade.' },
  { id: 'late-end', label: 'Summoner', bucket: 'Late + End', short: 'Late + End', rule: 'End alone or tied with Late, with no Front or Pace.' },
] as const
export type Way = typeof WAYS[number]['id']
export const isWay = (value: unknown): value is Way => WAYS.some((w) => w.id === value)
export const STYLES = ['front', 'pace', 'late', 'end'] as const
export type Strategy = Record<typeof STYLES[number], string>
const GRADES = ['S', 'A', 'B', 'C', 'D', 'E', 'F', 'G']
/** Every running style tied for her highest grade: the ones that decide her playstyle. */
export function bestStyles(strategy: Strategy): (typeof STYLES[number])[] {
  const top = Math.min(...STYLES.map((s) => GRADES.indexOf(strategy[s])))
  return STYLES.filter((s) => GRADES.indexOf(strategy[s]) === top)
}
/** An outfit's playstyle from her grades (uma-rpg Classes v3 §5 / CV19). */
export function wayOf(strategy: Strategy): Way {
  const best = bestStyles(strategy)
  if (best.includes('front')) return 'front'
  if (best.includes('pace')) return best.length === 1 ? 'pace' : 'pace-late'
  return best.includes('end') ? 'late-end' : 'late'
}
export interface UmaOutfit {
  id: number
  title: string
  original: boolean
  way: Way
  strategy: Strategy
  /** Release paths of her art (`art/…`), or null. */
  face: string | null
  portrait: string | null
  /** Full-body release image when available. */
  render?: string
  /** Her tier on the old outfit board (2026-11-06), on the lettered scale, or null: a hint only. */
  before: Tier | null
}
export interface UmaCharacter {
  /** The character id, as a string. */
  id: string
  name: string
  face: string | null
  portrait: string | null
  outfits: UmaOutfit[]
  /** Her tier on the per-character board before outfits were split again (P131), or null: a hint only. */
  before: Tier | null
}
/** Her lead outfit, the default when she has no pick: her best old outfit tier, then her original outfit, then the lowest id. */
export function leadOutfit(outfits: readonly UmaOutfit[]): UmaOutfit | undefined {
  const rank = (o: UmaOutfit) => (o.before ? TIER_IDS.indexOf(o.before) : TIER_IDS.length)
  return [...outfits].sort((a, b) => rank(a) - rank(b) || Number(b.original) - Number(a.original) || a.id - b.id)[0]
}
export const FRANCHISES = [
  { id: 'azurlane', label: 'Azur Lane' }, { id: 'genshin', label: 'Genshin Impact' },
  { id: 'wuwa', label: 'Wuthering Waves' }, { id: 'hsr', label: 'Honkai: Star Rail' }, { id: 'zzz', label: 'Zenless Zone Zero' },
  { id: 'hi3', label: 'Honkai Impact 3rd' }, { id: 'nikke', label: 'NIKKE' },
  { id: 'granblue', label: 'Granblue Fantasy' }, { id: 'arknights', label: 'Arknights' },
  { id: 'priconne', label: 'Princess Connect! Re:Dive' },
] as const
export type Franchise = typeof FRANCHISES[number]['id']
export const CATEGORIES = [
  { id: 'regular', label: 'Regular' }, { id: 'key', label: 'Key enemy' }, { id: 'subboss', label: 'Sub-boss' },
  { id: 'boss', label: 'Boss' }, { id: 'playable', label: 'Playable character' }, { id: 'other', label: 'Other' },
] as const
export type Category = typeof CATEGORIES[number]['id']
export interface EnemyUnit {
  /** Base rarity in the original game, where verified. */
  rarity?: import('./source-rarity.js').SourceRarity
  id: string
  name: string
  franchise: Franchise
  /** Its category in its own game. */
  category: Category
  studyAvailable: boolean
  /** Pack paths of its art (`assets/cast/…`). */
  images: { face?: string; art?: string; splash?: string }
  /** Short facts from the source (rarity, element, weapon), for the card. */
  details: string[]
  /** Its role and tier on the old enemy board (P113), or null. */
  before: { role: 'regular' | 'elite' | 'boss'; tier: Tier | null } | null
}
export interface TierCatalog { release: string; umas: UmaCharacter[]; enemies: EnemyUnit[] }
/** Every outfit by id, with her character. */
export function outfitIndex(catalog: TierCatalog): Map<number, { uma: UmaCharacter; outfit: UmaOutfit }> {
  return new Map(catalog.umas.flatMap((uma) => uma.outfits.map((outfit) => [outfit.id, { uma, outfit }] as const)))
}

// ---- A board's saved state ----

export interface TierEntry {
  /** An outfit id on Playable Umas, a character id on Uma NPCs, a unit id elsewhere. */
  id: string
  tier: AnyTier | null
  note: string
}
export interface BoardState {
  /** 2 on Playable Umas (per outfit, T1–T10, P131); 1 on every other board. */
  schemaVersion: 1 | 2
  kind: 'tier-board'
  board: BoardId
  revision: number
  updatedAt: string | null
  /** Array order is the order within each tier. */
  entries: TierEntry[]
}
export type BoardStates = Record<BoardId, BoardState>
export const schemaOf = (board: BoardId): 1 | 2 => (board === 'umas' ? 2 : 1)
export const emptyBoard = (board: BoardId): BoardState => ({
  schemaVersion: schemaOf(board), kind: 'tier-board', board, revision: 0, updatedAt: null, entries: [],
})
const object = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const idPattern = /^[A-Za-z0-9][A-Za-z0-9-]{0,99}$/
const outfitIdPattern = /^[1-9][0-9]{0,8}$/

/** Rejects a malformed board before anything changes. */
export function parseBoard(value: unknown, board?: BoardId): BoardState {
  const id = object(value) ? String(value.board) : ''
  if (!object(value) || value.kind !== 'tier-board' || !boardOf(id) || (board && id !== board) ||
      value.schemaVersion !== schemaOf(id as BoardId) || !Number.isSafeInteger(value.revision) || Number(value.revision) < 0 ||
      !(value.updatedAt === null || (typeof value.updatedAt === 'string' && Number.isFinite(Date.parse(value.updatedAt)))) ||
      !Array.isArray(value.entries) || value.entries.length > 20_000) {
    throw new Error(`Expected a tier board JSON file${board ? ` for ${board}` : ''} (schemaVersion ${board ? schemaOf(board) : '1, or 2 for Playable Umas'}).`)
  }
  const boardId = id as BoardId, seen = new Set<string>()
  const entries = value.entries.map((e: unknown): TierEntry => {
    if (!object(e) || typeof e.id !== 'string' || !(boardId === 'umas' ? outfitIdPattern : idPattern).test(e.id) || seen.has(e.id) ||
        !(e.tier === null || hasTier(boardId, e.tier)) || typeof e.note !== 'string' || e.note.length > 4000 ||
        Object.keys(e).some((k) => !['id', 'tier', 'note'].includes(k))) {
      throw new Error(boardId === 'umas'
        ? 'Each Playable Umas entry needs a unique outfit id, a tier from T1 to T10, F or null, and a note of at most 4,000 characters.'
        : 'Each entry needs a unique id, a tier from SSS to F or null, and a note of at most 4,000 characters.')
    }
    seen.add(e.id)
    return { id: e.id, tier: e.tier as AnyTier | null, note: e.note }
  })
  return { schemaVersion: schemaOf(boardId), kind: 'tier-board', board: boardId, revision: Number(value.revision), updatedAt: value.updatedAt as string | null, entries }
}

// ---- Order and counts ----

export const tierMap = (state: BoardState): Map<string, AnyTier | null> => new Map(state.entries.map((e) => [e.id, e.tier]))
/** The ranked entries in the pool, best tier first, array order within a tier. */
export function ordered(state: BoardState, pool: ReadonlySet<string>): TierEntry[] {
  return tierIdsOf(state.board).flatMap((t) => state.entries.filter((e) => e.tier === t && pool.has(e.id)))
}
export interface PoolMember {
  id: string
  /** The board above that left it here, and the tier it has there; null for the board's own base. */
  via: BoardId | null
  viaTier: AnyTier | null
}
export interface BoardStats { pool: number; ranked: number; unranked: number; cast: number; tiers: Record<string, number> }
export function boardStats(pool: readonly PoolMember[], state: BoardState): BoardStats {
  const tiers = tierMap(state), counts = Object.fromEntries(tierIdsOf(state.board).map((t) => [t, 0])) as Record<string, number>
  let ranked = 0, cast = 0
  for (const m of pool) {
    const t = tiers.get(m.id)
    if (t && t in counts) { counts[t]!++; ranked++; if (inCast(state.board, t)) cast++ }
  }
  return { pool: pool.length, ranked, unranked: pool.length - ranked, cast, tiers: counts }
}
