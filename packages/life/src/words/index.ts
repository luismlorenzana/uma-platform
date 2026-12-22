import type { Game } from '@luismlorenzana/uma-engine'
import type { TieLevel } from '../today.js'
import type { DateKind, DayMood, RoadStep, Way } from '../tuning.js'
import type { Weather } from '../world.js'
import { farm } from './farm.js'

/**
 * The bond half's own small lines, in each book's voice. Stand-ins (UC62): short, invented, and about nobody in
 * particular. `{her}`, `{a}` and `{b}` are names. A pack's own `tell` pieces take over when they land.
 */
export interface Words {
  office: string
  bar: string
  morning: string
  firstMorning: string
  quietDay: string
  nobody: string
  /** What you see before you know her. */
  tells: Record<DayMood, readonly [string, string]>
  moods: Record<DayMood, string>
  reasons: Record<DayMood, string>
  /** She tells you herself, once you're together. */
  told: Record<DayMood, string>
  ways: Record<Way, { name: string; say: readonly [string, string] }>
  landed: Record<DayMood, string>
  fine: Record<Way, string>
  steps: Record<RoadStep, string>
  threads: Record<'road' | 'plan' | 'festival' | 'birthday' | 'late-birthday' | 'talk-about' | 'asks' | 'off' | 'first' | 'asked' | 'new' | 'new-through', string>
  weather: Record<Weather, string>
  /** Eight small stories, four days each. */
  news: readonly (readonly [string, string, string, string])[]
  table: Record<TieLevel, readonly [string, string]>
  kinds: Record<DateKind, { name: string; line: string }>
  evening: { ask: string; planned: string; supper: string; out: string; early: string; outDone: string; supperDone: string; earlyDone: string; festivalDone: string; herTurn: string; door: string }
  spark: string
  waits: { evening: string; aboard: string }
}

const WORDS: Partial<Record<Game, Words>> = { farm }
/** Quest's and Cyberpunk's own are next. Until then they borrow the Farm's, so nothing is ever blank. */
export const wordsOf = (game: Game): Words => WORDS[game] ?? farm
export const say = (line: string, names: Record<string, string | undefined> = {}): string => line.replace(/\{(\w+)\}/g, (all, key: string) => names[key] ?? all)
