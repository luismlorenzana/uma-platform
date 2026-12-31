// One relationship pace in all three games (docs/ecosystem/pillars.md, B2; the numbers in docs/life/definition.md, "One pace, a
// band"): the band every game's tuning plays inside, measured by Life's simulator the way Uma Design charts it, and the check each
// game's own tests run on the numbers it passes to `tuneLife`.
import type { Game } from '@luismlorenzana/uma-engine'
import { PLAYERS, simulate, type Style, type Told } from './sim.js'
import { DEFAULT_TUNING, tuneLife, TUNINGS, type Tuning, type TuningOverrides } from './tuning.js'

export type Range = readonly [low: number, high: number]
/** The tiers the band times. Met is the first day in every game. */
export const PACE_TIERS = ['friend', 'trusted', 'dating', 'true-love'] as const
export type PaceTier = (typeof PACE_TIERS)[number]
/** The two players the band times: one who spends every visit on her, and one who spreads them round everybody. */
export const PACE_STYLES = ['devoted', 'social'] as const satisfies readonly Style[]
export type PaceStyle = (typeof PACE_STYLES)[number]
/** What the band holds to: what a talk, a meal (`eat`) and a festival fill. */
export const PACE_FILLS = ['talk', 'eat', 'festival'] as const satisfies readonly (keyof Tuning['bar'])[]
export type PaceFill = (typeof PACE_FILLS)[number]

export interface PaceBand {
  /** The day each tier comes, the median of the simulated players. */
  tiers: Record<PaceStyle, Record<PaceTier, Range>>
  /**
   * Her five's bar before each big outing, the simulator's every third day, a devoted player's median, as Uma Design draws it:
   * once the first week is over (after day `weekAfter`) it sits in `week`, the middle of those outings; and after day
   * `ceilingAfter` no outing's is ever over `ceiling`.
   */
  bars: { week: Range; weekAfter: number; ceiling: number; ceilingAfter: number }
  /**
   * What each fills, in the bar's points. Each range's low is two thirds of its high or more, so any two games inside it are
   * within a third of each other. Each holds the shared table, and the Farm's numbers, which played inside on 31 December.
   */
  fills: Record<PaceFill, Range>
}

/** The band, as the owner set it on 31 December (pillars.md, B2). */
export const PACE_BAND: PaceBand = {
  tiers: {
    devoted: { friend: [2, 3], trusted: [8, 10], dating: [10, 12], 'true-love': [15, 17] },
    social: { friend: [2, 3], trusted: [10, 13], dating: [13, 17], 'true-love': [22, 26] },
  },
  bars: { week: [35, 45], weekAfter: 7, ceiling: 60, ceilingAfter: 3 },
  fills: { talk: [9, 13], eat: [18, 27], festival: [23, 33] },
}

/** The day of big outing `i`, counting from 0: the simulator sends her five out every third day. */
export const outingDay = (i: number): number => 3 * (i + 1)
/** What her five's bar before the outing on `day` sits in, if anything: the band Uma Design draws behind the line. */
export function barBand(day: number, band: PaceBand = PACE_BAND): Range | null {
  if (day > band.bars.weekAfter) return band.bars.week
  return day > band.bars.ceilingAfter ? [0, band.bars.ceiling] : null
}

export interface PaceOptions { days?: number; runs?: number; styles?: readonly Style[] }
export interface PaceMeasure {
  /** The tuning it played: the shared table, with the game's numbers over it. */
  tuning: Tuning
  /** The median day each tier came, for each kind of player; null when fewer than half got there. */
  tiers: Partial<Record<Style, Record<PaceTier, number | null>>>
  /** Her five's mean bar before each big outing, a devoted player's median, to one decimal place. */
  bars: (number | null)[]
}

const median = (list: readonly number[]): number | null => (list.length ? [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)]! : null)

/**
 * Plays one game's bond half on a tuning: `runs` players of each kind, `days` days each. The game's tuning is put back as it
 * was afterwards, whatever it was.
 */
export function measurePace(game: Game, tuning: TuningOverrides | null, { days = 120, runs = 8, styles = PLAYERS }: PaceOptions = {}): PaceMeasure {
  const before = TUNINGS[game]
  try {
    const played = tuneLife(game, tuning ?? {})
    const kinds = [...new Set<Style>(['devoted', ...styles])]
    const told = Object.fromEntries(kinds.map((style) => [style, Array.from({ length: runs }, (_, i) => simulate(game, style, i + 1, days).told)])) as Record<Style, Told[]>
    // Who never got there counts as never, so the median says when most players did.
    const tiers = Object.fromEntries(styles.map((style) => [style, Object.fromEntries(PACE_TIERS.map((tier) => {
      const reached = told[style].flatMap((t) => (t.tierDay[tier] ? [t.tierDay[tier]!] : []))
      return [tier, reached.length * 2 > runs ? median(reached) : null]
    }))])) as PaceMeasure['tiers']
    const outings = Math.max(0, ...told.devoted.map((t) => t.bar.length))
    const bars = Array.from({ length: outings }, (_, k) => { const m = median(told.devoted.flatMap((t) => (t.bar[k] === undefined ? [] : [t.bar[k]!]))); return m === null ? null : Math.round(m * 10) / 10 })
    return { tuning: played, tiers, bars }
  } finally {
    tuneLife(game, before)
  }
}

/** One measure outside the band: its name, what it was, the band, and the same said in a line. */
export interface PaceMiss { measure: string; value: number | null; band: Range; line: string }

const FILL_WORDS: Record<PaceFill, string> = { talk: 'A talk', eat: 'A meal', festival: 'A festival' }
const TIER_WORDS: Record<PaceTier, string> = { friend: 'Friend', trusted: 'Trusted', dating: 'Dating', 'true-love': 'True Love' }

/** Whether a tuning's fills sit in the band: no simulator needed. */
export function fillsInBand(tuning: TuningOverrides, band: PaceBand = PACE_BAND): PaceMiss[] {
  const bar = { ...DEFAULT_TUNING.bar, ...tuning.bar }
  return PACE_FILLS.flatMap((fill) => miss(`fill.${fill}`, bar[fill], band.fills[fill], `${FILL_WORDS[fill]} fills`))
}

/**
 * The band's check (pillars.md, B2): plays `game` on `tuning`, the numbers it passes to `tuneLife`, and names every measure outside
 * the band. Empty when the game plays inside it. Each game's own tests run it:
 *
 *   expect(paceInBand(FARM_TUNING, 'farm')).toEqual([])
 *
 * The game is named because the simulator plays its map, its calendar and its big outing's price.
 */
export function paceInBand(tuning: TuningOverrides, game: Game, options: Omit<PaceOptions, 'styles'> = {}): PaceMiss[] {
  const pace = measurePace(game, tuning, { ...options, styles: PACE_STYLES })
  return [
    ...fillsInBand(tuning),
    ...PACE_STYLES.flatMap((style) => PACE_TIERS.flatMap((tier) => miss(`tiers.${style}.${tier}`, pace.tiers[style]![tier], PACE_BAND.tiers[style][tier], `A ${style} player's ${TIER_WORDS[tier]} comes on day`))),
    ...miss('bars.week', median(pace.bars.flatMap((bar, i) => (bar !== null && outingDay(i) > PACE_BAND.bars.weekAfter ? [bar] : []))),
      PACE_BAND.bars.week, `Her five's bar before a big outing, after the first week, is`),
    ...pace.bars.flatMap((bar, i) => {
      const day = outingDay(i)
      return day > PACE_BAND.bars.ceilingAfter ? miss(`bars.day-${day}`, bar, [0, PACE_BAND.bars.ceiling], `Her five's bar before the big outing on day ${day} is`) : []
    }),
  ]
}

function miss(measure: string, value: number | null, band: Range, said: string): PaceMiss[] {
  if (value !== null && value >= band[0] && value <= band[1]) return []
  return [{ measure, value, band, line: `${said} ${value ?? 'never'}, where the band is ${band[0]} to ${band[1]}` }]
}
