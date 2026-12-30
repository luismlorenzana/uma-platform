// Life's simulator for Uma Design (docs/platform-app/README.md, "Uma Design"): each game's bond half played on its own tuning,
// written as JSON for the design bundle, so the page charts Life's numbers and never types them.
//   pnpm --filter @luismlorenzana/uma-life exec tsx scripts/design-series.ts <tunings.json> <out.json> [days] [runs]
// tunings.json: { farm: Tuning | null, quest: …, cyberpunk: … }, each game's export's `life.tuning` (null: the shared table).
// out.json: per game, the tuning it played, the median day each tier is reached for each kind of player, and her five's mean bar before each big outing
// (the simulator's outing every third day) for a devoted player.
import { readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { GAMES, type Game } from '@luismlorenzana/uma-engine'
import { DEFAULT_TUNING, tuneLife, TUNINGS, type Tuning } from '../src/tuning.js'
import { PLAYERS, simulate, type Style } from '../src/sim.js'

const TIERS = ['friend', 'trusted', 'dating', 'true-love'] as const
export interface Series {
  days: number
  runs: number
  games: Record<Game, { shared: boolean; tuning: Tuning; tiers: Record<Style, Record<(typeof TIERS)[number], number | null>>; bars: (number | null)[] }>
}

const median = (list: number[]): number | null => (list.length ? [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)]! : null)

export function series(tunings: Partial<Record<Game, Tuning | null>>, days = 120, runs = 8): Series {
  const games = {} as Series['games']
  for (const game of GAMES) {
    const tuning = tunings[game] ?? null
    tuneLife(game, tuning ?? {})
    const told = Object.fromEntries(PLAYERS.map((style) => [style, Array.from({ length: runs }, (_, i) => simulate(game, style, i + 1, days).told)])) as Record<Style, ReturnType<typeof simulate>['told'][]>
    const tiers = Object.fromEntries(PLAYERS.map((style) => [style, Object.fromEntries(TIERS.map((tier) => [tier, median(told[style].flatMap((t) => (t.tierDay[tier] ? [t.tierDay[tier]!] : [])))]))])) as Series['games'][Game]['tiers']
    const outings = Math.max(0, ...told.devoted.map((t) => t.bar.length))
    const bars = Array.from({ length: outings }, (_, k) => { const m = median(told.devoted.flatMap((t) => (t.bar[k] === undefined ? [] : [t.bar[k]!]))); return m === null ? null : Math.round(m * 10) / 10 })
    games[game] = { shared: tuning === null || JSON.stringify(tuning) === JSON.stringify(DEFAULT_TUNING), tuning: TUNINGS[game], tiers, bars }
    tuneLife(game)
  }
  return { days, runs, games }
}

const direct = !!process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))
const [input, output, days, runs] = process.argv.slice(2)
if (direct && input && output) {
  writeFileSync(output, JSON.stringify(series(JSON.parse(readFileSync(input, 'utf8')) as Partial<Record<Game, Tuning | null>>, Number(days ?? 120), Number(runs ?? 8))) + '\n')
  console.log(`Wrote ${output}`)
}
