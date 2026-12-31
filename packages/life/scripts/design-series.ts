// Life's simulator for Uma Design (docs/platform-app/README.md, "Uma Design"): each game's bond half played on its own tuning,
// written as JSON for the design bundle, so the page charts Life's numbers and never types them.
//   pnpm --filter @luismlorenzana/uma-life exec tsx scripts/design-series.ts <tunings.json> <out.json> [days] [runs]
// tunings.json: { farm: Tuning | null, quest: …, cyberpunk: … }, each game's export's `life.tuning` (null: the shared table).
// out.json: per game, the tuning it played, the median day each tier is reached for each kind of player, and her five's mean bar before each big outing
// (the simulator's outing every third day) for a devoted player; and the band all three play inside (src/pace.ts), measured the same way.
import { readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { GAMES, type Game } from '@luismlorenzana/uma-engine'
import { DEFAULT_TUNING, type Tuning } from '../src/tuning.js'
import { PLAYERS, type Style } from '../src/sim.js'
import { measurePace, PACE_BAND, type PaceBand, type PaceTier } from '../src/pace.js'

export interface Series {
  days: number
  runs: number
  /** The one pace all three play inside (pillars.md, B2), for the charts to draw behind each game's line. */
  band: PaceBand
  games: Record<Game, { shared: boolean; tuning: Tuning; tiers: Record<Style, Record<PaceTier, number | null>>; bars: (number | null)[] }>
}

export function series(tunings: Partial<Record<Game, Tuning | null>>, days = 120, runs = 8): Series {
  const games = {} as Series['games']
  for (const game of GAMES) {
    const tuning = tunings[game] ?? null
    const pace = measurePace(game, tuning, { days, runs, styles: PLAYERS })
    games[game] = { shared: tuning === null || JSON.stringify(tuning) === JSON.stringify(DEFAULT_TUNING), tuning: pace.tuning, tiers: pace.tiers as Series['games'][Game]['tiers'], bars: pace.bars }
  }
  return { days, runs, band: PACE_BAND, games }
}

const direct = !!process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))
const [input, output, days, runs] = process.argv.slice(2)
if (direct && input && output) {
  writeFileSync(output, JSON.stringify(series(JSON.parse(readFileSync(input, 'utf8')) as Partial<Record<Game, Tuning | null>>, Number(days ?? 120), Number(runs ?? 8))) + '\n')
  console.log(`Wrote ${output}`)
}
