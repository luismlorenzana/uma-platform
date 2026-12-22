import type { Game } from '@luismlorenzana/uma-engine'

/** What kind of company she'd like today (LF8). It isn't how much she likes you. */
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

/** Her road from a first meeting to her ending, a scene at a time (UC55, UC56). Life goes on after it (UC65). */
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
  /** A friendship's ending comes some time after Trusted, not the morning after (LF35). */
  friendEnding: Pace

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

const TUNING: Tuning = {
  visits: 2,
  supperSeats: 4,
  moods: DAY_MOODS,
  waysOffered: 3,
  pace: {
    met: { together: 0 }, 'friend-1': { together: 2 }, 'friend-2': { together: 3 }, 'friend-3': { together: 3 }, trusted: { together: 4 },
    courtship: { together: 5, evenings: 1 }, 'true-love': { together: 0, dates: 5 },
    // True Love opens her ending, with nothing more to fill (UC56).
    ending: { together: 0 },
  },
  friendEnding: { together: 5 },
  bar: { talk: 10, hand: 15, eat: 20, outing: 25, introduce: 10, road: 10, lands: 5, supper: 25, out: 25, festival: 25, birthday: 25, notTonight: 10 },
  threads: 4,
  newFaces: 2,
  bookAhead: 7,
  traditionAt: 3,
  giftEvery: 7,
  lateBirthday: 7,
}
/** One table a game, so tuning is an edit. They start the same. */
export const TUNINGS: Readonly<Record<Game, Tuning>> = { farm: { ...TUNING }, quest: { ...TUNING }, cyberpunk: { ...TUNING } }
