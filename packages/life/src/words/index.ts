import type { Game } from '@luismlorenzana/uma-engine'
import type { Fairground } from '../calendar.js'
import type { TieLevel } from '../today.js'
import type { DateKind, DayMood, RoadStep, Way } from '../tuning.js'
import type { Tier } from '@luismlorenzana/uma-engine'
import type { Weather } from '../world.js'
import { cyberpunk } from './cyberpunk.js'
import { farm } from './farm.js'
import { quest } from './quest.js'

/**
 * The bond half's own small lines, in each book's voice. Stand-ins: short, invented, and about nobody in
 * particular. `{her}`, `{a}` and `{b}` are names. A pack's own `tell` pieces take over when they land.
 */
export interface Matter { title: string; ask: string; does: readonly [Did, Did] }
interface Did { name: string; then: string; later: string }
export interface Corner { sees: string; to: readonly [string, string]; good: 0 | 1; yes: string; no: string }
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
  /** Two of each, so a week doesn't repeat itself. */
  landed: Record<DayMood, readonly [string, string]>
  fine: Record<Way, readonly [string, string]>
  /** What the longer things leave you with, when there's no way to answer. */
  did: Record<'eat' | 'hand' | 'outing' | 'birthday', string>
  steps: Record<RoadStep, string>
  /** `aboard` is Uma Cyberpunk's: the ship has reached her. `new-aboard` is a stranger on your own ship. */
  threads: Record<'road' | 'plan' | 'festival' | 'birthday' | 'late-birthday' | 'talk-about' | 'asks' | 'off' | 'first' | 'asked' | 'new' | 'new-through', string> & { aboard?: string; 'new-aboard'?: string }
  /** What the buttons say. */
  acts: Record<'hello' | 'new' | 'there' | 'who' | 'eat' | 'hand' | 'outing' | 'supper' | 'tonight' | 'tomorrow' | 'happy' | 'leave', string>
  ties: Record<TieLevel, string>
  weather: Record<Weather, string>
  /** Eight small stories, four days each. */
  news: readonly (readonly [string, string, string, string])[]
  table: Record<TieLevel, readonly [string, string]>
  kinds: Record<DateKind, { name: string; line: string }>
  evening: Record<'ask' | 'planned' | 'supper' | 'out' | 'early' | 'outDone' | 'supperDone' | 'earlyDone' | 'festivalDone' | 'herTurn' | 'door' | 'waved' | 'outAgain' | 'supperAgain' | 'date' | 'goOut' | 'many' | 'together' | 'off' | 'skip' | 'goodnight' | 'till' | 'nobody' | 'guest' | 'yours' | 'two', string>
  /** The three ways a date plays so far, in this game's places. */
  plays: { hold: readonly [string, string, string, string]; corners: readonly [Corner, Corner, Corner]; passed: string; last: string; wins: string; loses: string
    dance: { steps: readonly [string, string, string]; lead: string; follow: string; done: string }
    stalls: { ask: string; list: readonly (readonly [string, string])[]; picture: string; shots: readonly (readonly [string, string])[] } }
  /** A festival's whole day: who you go with, seven stalls, and what everybody does at dusk. A pack's `fair/<festival>` takes over. */
  fair: Fairground & Record<'ask' | 'one' | 'five' | 'alone' | 'stay' | 'home' | 'nobody', string> & { left: readonly [one: string, more: string, none: string] }
  /** Things you come across, by their ids, and what's said about them. `{what}` is one of them. */
  gifts: Record<string, string>
  gift: Record<'found' | 'wants' | 'give' | 'shelf' | 'after', string> & { loved: readonly [string, string]; liked: readonly [string, string] }
  /** Messages: a phone, a note under the door, a line on the channel. */
  mail: Record<'title' | 'none' | 'yes' | 'no', string> & { asks: readonly [string, string]; eve: readonly [string, string]; wish: readonly [string, string]; chat: readonly (readonly [string, string])[] }
  /** The Farm's desk: one small matter a day, two answers, and what the street says tomorrow. */
  desk?: { title: string; none: string; matters: readonly Matter[] }
  /** Uma Quest's wagers: what she bets, and how it goes. */
  wagers?: { list: readonly { bet: string; you: string; her: string }[]; you: string; her: string; paid: string }
  /** Uma Cyberpunk's shore leave. */
  ashore?: { title: string; line: string }
  /** For portrayals with current relationship content restrictions: these take over wherever a line could be read another way. */
  friends: { landed: Partial<Record<DayMood, readonly [string, string]>>; spark: string; yours: string; tonight: string; tier: Pick<Record<Tier, { battle?: string; you: string }>, 'friend' | 'trusted'> }
  /** One of the forty, by number, in this game's word for them. */
  five: string
  /** Whoever the pack holds back, and whoever isn't written yet: said plainly, on her page and in the book. */
  restricted: { none: string; noneLine: string; friend: string; friendLine: string }
  /** Uma Cyberpunk's first night, before you've met anyone. */
  first?: Record<'time' | 'line' | 'ring' | 'go' | 'done', string>
  spark: string
  waits: { evening: string; aboard: string }
  /** What a new tier means: in a fight, by her lights, and between the two of you. */
  tier: Record<Tier, { battle?: string; you: string }>
  /** Uma Quest's mornings: which town, and who walks there with you. */
  road?: Record<'ask' | 'beside' | 'alone' | 'go' | 'nobody' | 'to' | 'here', string> & { lines: readonly string[]; towns: Record<string, readonly [string, string]> }
  /** On her channel, before the ship reaches her: these take over. */
  channel?: OnAir
  /** Only while you're on the air. */
  when?: string
  whenLine?: string
  you?: readonly [string, string]
}
export type OnAir = Pick<Words, 'tells' | 'landed' | 'fine' | 'did' | 'ways' | 'table' | 'spark'> & { acts: Partial<Words['acts']>; threads: Partial<Words['threads']>; evening: Partial<Words['evening']>; when: string; whenLine: string; you: readonly [string, string] }

const WORDS: Record<Game, Words> = { farm, quest, cyberpunk }
export const wordsOf = (game: Game): Words => WORDS[game]
/** The same words, for a friend. What's said down a line already suits one, so only what's said in a room changes. */
export const asFriends = (words: Words, air = false): Words => ({ ...words, ...(!air && { landed: { ...words.landed, ...words.friends.landed }, spark: words.friends.spark }), evening: { ...words.evening, yours: words.friends.yours }, tier: { ...words.tier, ...words.friends.tier } })
/** The same words as they're said down a line. */
export function onAir(words: Words): Words {
  const { channel } = words
  return channel ? { ...words, ...channel, acts: { ...words.acts, ...channel.acts }, threads: { ...words.threads, ...channel.threads }, evening: { ...words.evening, ...channel.evening } } : words
}
export const say = (line: string, names: Record<string, string | undefined> = {}): string => line.replace(/\{(\w+)\}/g, (all, key: string) => names[key] ?? all)
