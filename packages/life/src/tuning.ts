import type { Game } from '@luismlorenzana/uma-engine'

/** What kind of company she'd like today. It isn't how much she likes you. */
export const DAY_MOODS = ['sunny', 'fired-up', 'worn-out', 'elsewhere', 'restless', 'soft'] as const
export type DayMood = (typeof DAY_MOODS)[number]
/** How you come to her. */
export const WAYS = ['tease', 'flirt', 'dare', 'hand', 'listen', 'quiet'] as const
export type Way = (typeof WAYS)[number]
export const LANDS: Readonly<Record<DayMood, readonly Way[]>> = {
  sunny: ['tease', 'flirt'], 'fired-up': ['dare', 'hand'], 'worn-out': ['hand', 'quiet'], elsewhere: ['listen', 'quiet'], restless: ['dare', 'tease'], soft: ['flirt', 'listen'],
}

export const DATE_KINDS = ['table', 'walk', 'contest', 'dance', 'quiet', 'hands', 'night-out'] as const
export type DateKind = (typeof DATE_KINDS)[number]

/** Her road from a first meeting to her ending, a scene at a time. Life goes on after it. */
export const STEPS = ['met', 'friend-1', 'friend-2', 'friend-3', 'trusted', 'courtship', 'true-love', 'ending'] as const
export type RoadStep = (typeof STEPS)[number]
/** What has to happen between the last scene and this one. */
export interface Pace { together: number; evenings?: number; dates?: number }

export interface Tuning {
  /** The five the owner may want to change: visits a part, supper seats, moods, ways offered, and the pace. */
  visits: number
  supperSeats: number
  moods: readonly DayMood[]
  waysOffered: number
  pace: Readonly<Record<RoadStep, Pace>>

  /** Her bar's points for each thing you do together. */
  bar: { talk: number; hand: number; eat: number; outing: number; introduce: number; road: number; lands: number; supper: number; out: number; festival: number; birthday: number; notTonight: number }
  threads: number
  /** Strangers in a day: enough to be a surprise, few enough to remember. */
  newFaces: number
  bookAhead: number
  traditionAt: number
  giftEvery: number
  lateBirthday: number
}

/** The shared table: what every game plays unless it passes its own numbers with `tuneLife`. */
export const DEFAULT_TUNING: Tuning = {
  visits: 2,
  supperSeats: 4,
  moods: DAY_MOODS,
  waysOffered: 3,
  pace: {
    met: { together: 0 }, 'friend-1': { together: 2 }, 'friend-2': { together: 3 }, 'friend-3': { together: 3 }, trusted: { together: 4 },
    courtship: { together: 5, evenings: 1 }, 'true-love': { together: 0, dates: 5 },
    // True Love opens her ending, with nothing more to fill.
    ending: { together: 0 },
  },
  bar: { talk: 10, hand: 15, eat: 20, outing: 25, introduce: 10, road: 10, lands: 5, supper: 25, out: 25, festival: 25, birthday: 25, notTonight: 10 },
  threads: 4,
  newFaces: 2,
  bookAhead: 7,
  traditionAt: 3,
  giftEvery: 7,
  lateBirthday: 7,
}
/** A game's own numbers, over the shared table: anything left out keeps the shared value. */
export type TuningOverrides = Partial<Omit<Tuning, 'bar' | 'pace'>> & { bar?: Partial<Tuning['bar']>; pace?: Partial<Record<RoadStep, Pace>> }

const tunings: Record<Game, Tuning> = { farm: DEFAULT_TUNING, quest: DEFAULT_TUNING, cyberpunk: DEFAULT_TUNING }
/** What each game plays: the shared table, with whatever the game passed to `tuneLife` over it. */
export const TUNINGS: Readonly<Record<Game, Tuning>> = tunings

const count = (where: string, n: unknown) => { if (typeof n !== 'number' || !Number.isInteger(n) || n < 0) throw new Error(`Life's tuning: ${where} has to be a whole number, 0 or more`) }
/**
 * A game passes its own numbers once, as it starts, before the first day is played: its bar, its pace, its visits. Each call starts
 * from the shared table again, so `tuneLife(game)` puts it back. Nothing is saved: a save keeps its bars, and plays on under whatever
 * the game passes now.
 */
export function tuneLife(game: Game, overrides: TuningOverrides = {}): Tuning {
  const { bar = {}, pace = {}, ...rest } = overrides
  for (const [key, n] of Object.entries(bar)) count(`bar.${key}`, n)
  for (const [step, p] of Object.entries(pace)) for (const [key, n] of Object.entries(p ?? {})) count(`pace.${step}.${key}`, n)
  for (const [key, n] of Object.entries(rest)) if (key !== 'moods') count(key, n)
  if (rest.moods && !rest.moods.length) throw new Error("Life's tuning: moods can't be empty")
  const tuned: Tuning = {
    ...DEFAULT_TUNING, ...rest,
    bar: { ...DEFAULT_TUNING.bar, ...bar },
    pace: Object.fromEntries(STEPS.map((step) => [step, { ...DEFAULT_TUNING.pace[step], ...pace[step] }])) as Tuning['pace'],
  }
  tunings[game] = tuned
  return tuned
}
