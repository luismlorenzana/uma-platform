// How the bond half plays out over a year, for tuning.   pnpm --filter @luismlorenzana/uma-life simulate [game] [days] [players of each kind]
import { GAMES } from '@luismlorenzana/uma-engine'
import { PLAYERS, simulate } from '../src/sim.js'

const [days = 120, runs = 8] = process.argv.slice(2).filter((a) => /^\d+$/.test(a)).map(Number)
const only = GAMES.filter((g) => process.argv.includes(g))
const mid = (list: number[]) => (list.length ? [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)]! : NaN)
const show = (n: number) => (Number.isNaN(n) ? '–' : String(Math.round(n)))
for (const game of only.length ? only : GAMES) {
  console.log(`\n${game} · ${days} days, ${runs} of each`)
  console.table(Object.fromEntries(PLAYERS.map((style) => {
    const told = Array.from({ length: runs }, (_, i) => simulate(game, style, i + 1, days).told)
    const day = (tier: 'friend' | 'trusted' | 'dating' | 'true-love') => show(mid(told.flatMap((t) => (t.tierDay[tier] ? [t.tierDay[tier]!] : []))))
    return [style, { Friend: day('friend'), Trusted: day('trusted'), Dating: day('dating'), 'True Love': day('true-love'), 'women met': show(mid(told.map((t) => t.met))), 'her five’s bar': show(mid(told.flatMap((t) => t.bar.slice(3)))),
      'answers that land': `${show(mid(told.map((t) => (100 * t.landed) / Math.max(1, t.offered))))}%`, stuck: told.reduce((n, t) => n + t.stuck.length, 0) }]
  })))
}
