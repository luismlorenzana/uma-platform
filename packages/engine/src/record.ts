// The one record the three games share (uma-canon `pages/soul.md`). Each game fills two sides of it, one from its bonds and one from
// its battles, and all six lit open every game's true ending. The rules are here, once, for the API that keeps it and the games that
// fill it. A side only ever fills up and a lit one stays lit, so reports can come late, twice or in any order and mean the same.
import { GAMES, type Game } from './ids.js'
import { hasPlayed, type StoryState } from './story.js'

export const SIDES = ['heart', 'deed'] as const
export type Side = (typeof SIDES)[number]
export interface RecordSide {
  /** 0 to 1, and never less than it was. */
  progress: number
  /** When it lit, as an ISO date and time. */
  lit?: string
}
export interface SharedRecord { schema: 1; sides: Record<Game, Record<Side, RecordSide>> }
/** What a game says of its own two sides. */
export type SideReport = Partial<Record<Side, number>>

export const unlitRecord = (): SharedRecord => ({ schema: 1, sides: Object.fromEntries(GAMES.map((game) => [game, { heart: { progress: 0 }, deed: { progress: 0 } }])) as SharedRecord['sides'] })

const share = (v: unknown): v is number => typeof v === 'number' && v >= 0 && v <= 1
/** A game's report as it arrives. Null when it isn't one. */
export function readSides(body: unknown): SideReport | null {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null
  const said = Object.entries(body)
  return said.length > 0 && said.every(([side, progress]) => (SIDES as readonly string[]).includes(side) && share(progress)) ? (body as SideReport) : null
}
/** A record as it was kept. What can't be read is unlit, and nothing else is lost with it. */
export function readRecord(value: unknown): SharedRecord {
  const out = unlitRecord(), kept = (value as SharedRecord | null)?.sides as Partial<Record<Game, Partial<Record<Side, Partial<RecordSide>>>>> | undefined
  for (const game of GAMES) for (const side of SIDES) {
    const was = kept?.[game]?.[side]
    if (share(was?.progress)) out.sides[game][side] = { progress: was.progress, ...(was.progress === 1 && typeof was.lit === 'string' && !Number.isNaN(Date.parse(was.lit)) && { lit: was.lit }) }
  }
  return out
}

/** The record with a game's report in it. The same one when it says nothing new. */
export function fillSides(record: SharedRecord, game: Game, report: SideReport, now: string): SharedRecord {
  const was = record.sides[game], next = { ...was }
  for (const side of SIDES) {
    const progress = Math.max(was[side].progress, report[side] ?? 0)
    if (progress > was[side].progress || (progress === 1 && !was[side].lit)) next[side] = { progress, ...(progress === 1 && { lit: was[side].lit ?? now }) }
  }
  return next.heart === was.heart && next.deed === was.deed ? record : { ...record, sides: { ...record.sides, [game]: next } }
}
/** Two copies of the record made one: what's on this device, and what the API keeps. The first to light a side is the one that did. */
export function joinRecords(a: SharedRecord, b: SharedRecord): SharedRecord {
  const out = unlitRecord()
  for (const game of GAMES) for (const side of SIDES) {
    const [x, y] = [a.sides[game][side], b.sides[game][side]], lit = [x.lit, y.lit].filter((d): d is string => !!d).sort()[0]
    out.sides[game][side] = { progress: Math.max(x.progress, y.progress), ...(lit && { lit }) }
  }
  return out
}

export const isLit = (record: SharedRecord, game: Game, side: Side): boolean => record.sides[game][side].progress === 1
export const litSides = (record: SharedRecord): number => GAMES.reduce((n, game) => n + SIDES.filter((side) => isLit(record, game, side)).length, 0)
export const isWhole = (record: SharedRecord): boolean => litSides(record) === GAMES.length * SIDES.length

/** The scene a game plays when one of its sides lights. The story lane writes it, and a pack without one goes on. */
export const sideScene = (side: Side): string => `record/${side}`
export const ENDING = 'story/ending/scene', TRUE_ENDING = 'story/true-ending/scene'
/** The true ending comes after the game's own, and only once every side is lit. */
export function trueEnding(record: SharedRecord, story: StoryState | undefined): 'waits' | 'open' | 'seen' {
  return hasPlayed(story, TRUE_ENDING) ? 'seen' : isWhole(record) && hasPlayed(story, ENDING) ? 'open' : 'waits'
}
