
export const ENEMY_AUTHORING_PATH = 'enemy-authoring.json'
export const ENEMY_GAMES = ['farm', 'quest', 'cyberpunk'] as const
export const ENEMY_SLOT_RANKS = ['queen', 'herald', 'lieutenant'] as const
export type EnemyGame = typeof ENEMY_GAMES[number]
export type EnemySlotRank = typeof ENEMY_SLOT_RANKS[number]
type PerGame<T> = Record<EnemyGame, T>
export const enemyGames = <T>(make: (game: EnemyGame) => T) =>
  Object.fromEntries(ENEMY_GAMES.map(game => [game, make(game)])) as PerGame<T>

export interface EnemyAuthoringCourt { system: string; home: PerGame<string> }
export interface EnemyAuthoringSlot {
  id: string
  system: string
  position: 'outer' | 'inner'
  rank: EnemySlotRank
  number: number
  act: 'I' | 'II' | 'III' | 'IV' | null
  reserved: boolean
  party?: number
  pair?: string
  alsoPair?: string
  variants: PerGame<string>
}
export interface EnemyAuthoringRoster { sourceDate: string; courts: EnemyAuthoringCourt[]; slots: EnemyAuthoringSlot[] }
export interface EnemyAuthoringBoard {
  schemaVersion: 1
  kind: 'enemy-authoring'
  revision: number
  roster: EnemyAuthoringRoster
  sharedPicks: Record<string, string>
  wontRank: string[]
  /** The shared ranking projected for existing readers and all three games. */
  picks: PerGame<Record<string, string>>
}

const record = (value: unknown): Record<string, unknown> => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Expected an enemy authoring record.')
  return value as Record<string, unknown>
}
const label = (value: unknown) => {
  if (typeof value !== 'string' || !value.trim() || value.length > 180) throw new Error('Invalid enemy roster label.')
  return value
}
const slug = /^[a-z0-9][a-z0-9-]{0,99}$/
const ranks = { queen: 1, herald: 3, lieutenant: 5 } as const

/** Project the private story register's exact slot IDs and assignments once, outside git. */
export function enemyRosterFromStory(input: unknown): EnemyAuthoringRoster {
  const raw = record(input)
  if (!Array.isArray(raw.courts) || !Array.isArray(raw.slots)) throw new Error('Missing story roster courts or slots.')
  const variants = (value: unknown) => {
    const source = record(value)
    return enemyGames(game => label(source[game === 'cyberpunk' ? 'cyber' : game]))
  }
  return parseEnemyRoster({
    sourceDate: raw.built,
    courts: raw.courts.map(value => { const c = record(value); return { system: c.system, home: variants(c.home) } }),
    slots: raw.slots.map(value => {
      const s = record(value)
      return { id: s.id, system: s.system, position: s.position, rank: s.rank, number: s.n, act: s.act,
        reserved: s.reserved === 'dlc', party: s.party, pair: s.pair, alsoPair: s.alsoPair, variants: variants(s.flesh) }
    }),
  })
}

function parseEnemyRoster(input: unknown): EnemyAuthoringRoster {
  const raw = record(input)
  if (typeof raw.sourceDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(raw.sourceDate) ||
      !Array.isArray(raw.courts) || raw.courts.length !== 5 || !Array.isArray(raw.slots) || raw.slots.length !== 90) {
    throw new Error('Expected five courts and 90 canon enemy slots.')
  }
  const labels = (input: unknown) => { const row = record(input); return enemyGames(game => label(row[game])) }
  const courts = raw.courts.map((input): EnemyAuthoringCourt => {
    const c = record(input), system = label(c.system)
    if (!slug.test(system)) throw new Error('Invalid enemy court ID.')
    return { system, home: labels(c.home) }
  })
  const systems = new Set(courts.map(c => c.system)), seen = new Set<string>()
  const slots = raw.slots.map((input): EnemyAuthoringSlot => {
    const s = record(input), { id, system, position, number, act } = s
    const rank = ENEMY_SLOT_RANKS.find(rank => rank === s.rank)
    if (typeof id !== 'string' || typeof system !== 'string' || !systems.has(system) ||
        (position !== 'outer' && position !== 'inner') || !rank || typeof number !== 'number' ||
        !Number.isInteger(number) || number < 1 || number > ranks[rank] || seen.has(id) ||
        id !== [system, position, rank === 'queen' ? rank : rank + '-' + number].join('.') ||
        (act !== null && act !== 'I' && act !== 'II' && act !== 'III' && act !== 'IV') || s.reserved !== (act === null)) {
      throw new Error('Invalid or duplicate canon enemy slot.')
    }
    seen.add(id)
    if (s.party !== undefined && (typeof s.party !== 'number' || !Number.isInteger(s.party) || s.party < 1 || s.party > 40)) {
      throw new Error('Invalid enemy slot party.')
    }
    return { id, system, position, rank, number, act, reserved: act === null,
      ...(s.party === undefined ? {} : { party: s.party }), ...(s.pair === undefined ? {} : { pair: label(s.pair) }),
      ...(s.alsoPair === undefined ? {} : { alsoPair: label(s.alsoPair) }), variants: labels(s.variants) }
  })
  if (systems.size !== 5 || slots.filter(s => s.reserved && s.rank === 'herald').length !== 5 ||
      slots.filter(s => s.reserved && s.rank === 'lieutenant').length !== 10 ||
      slots.some(s => s.rank === 'queen' && s.act !== 'IV')) throw new Error('The canon needs 75 active and 15 reserved enemy slots.')
  return { sourceDate: raw.sourceDate, courts, slots }
}

export function parseEnemyPicks(input: unknown, roster: EnemyAuthoringRoster): Record<string, string> {
  const known = new Set(roster.slots.map(s => s.id)), used = new Set<string>()
  return Object.fromEntries(Object.entries(record(input)).map(([slot, id]) => {
    if (!known.has(slot) || typeof id !== 'string' || !slug.test(id) || used.has(id)) {
      throw new Error('Each enemy needs a known slot and a unique candidate.')
    }
    used.add(id)
    return [slot, id]
  }))
}

export function parseEnemyExclusions(input: unknown, picks: Record<string, string>): string[] {
  const ranked = new Set(Object.values(picks))
  if (!Array.isArray(input) || input.some(id => typeof id !== 'string' || !slug.test(id) || ranked.has(id)) ||
      new Set(input).size !== input.length) throw new Error('Won’t Rank needs unique candidates with no assigned slot.')
  return input.slice()
}

export function withEnemyRanking(board: Pick<EnemyAuthoringBoard, 'schemaVersion' | 'kind' | 'revision' | 'roster'>,
  sharedPicks: Record<string, string>, wontRank: string[]): EnemyAuthoringBoard {
  return { ...board, sharedPicks, wontRank, picks: enemyGames(() => ({ ...sharedPicks })) }
}

export function parseEnemyAuthoring(input: unknown): EnemyAuthoringBoard {
  const value = record(input), revision = value.revision
  if (value.schemaVersion !== 1 || value.kind !== 'enemy-authoring' ||
      typeof revision !== 'number' || !Number.isSafeInteger(revision) || revision < 0) throw new Error('Invalid enemy authoring revision.')
  const roster = parseEnemyRoster(value.roster)
  let sharedPicks: Record<string, string>
  if (value.sharedPicks === undefined) {
    const legacy = record(value.picks), used = new Set<string>()
    sharedPicks = {}
    // Cyberpunk was the default board. Keep its placements first when older boards overlap.
    for (const game of ['cyberpunk', 'quest', 'farm'] as const) {
      for (const [slot, id] of Object.entries(parseEnemyPicks(legacy[game], roster))) {
        if (sharedPicks[slot] || used.has(id)) continue
        sharedPicks[slot] = id
        used.add(id)
      }
    }
  } else sharedPicks = parseEnemyPicks(value.sharedPicks, roster)
  return withEnemyRanking({ schemaVersion: 1, kind: 'enemy-authoring', revision, roster },
    sharedPicks, parseEnemyExclusions(value.wontRank ?? [], sharedPicks))
}
