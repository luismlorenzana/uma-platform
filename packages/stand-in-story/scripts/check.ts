// node scripts/check.ts [farm|quest|cyberpunk] [--quiet] [--whole]
// What breaks a rule, then what isn't written yet, by kind and count. A gap in the road fails. Any other gap is only counted,
// unless --whole asks for everything docs/pieces.md lists.
import { GAMES, type Game } from '../src/contracts.ts'
import { beats } from '../src/beats.ts'
import { checkRoad, missing, sharedLines, TARGETS } from '../src/check.ts'
import { loadRoad } from '../src/load.ts'
import { homes } from '../../../tools/packs/src/homes.ts'

const only = process.argv.slice(2).filter((arg): arg is Game => (GAMES as readonly string[]).includes(arg))
const roads = (only.length ? only : GAMES).map((game) => loadRoad(game))
// Only the CLI needs the built pack calendar, and only when it has fairs to check.
const calendarTool = new URL('../../../tools/packs/src/calendar.ts', import.meta.url)
const calendar = roads.some((road) => road.fairs?.length) ? await import(calendarTool.href) as {
  readCanonCalendar(game: Game, input: ReturnType<typeof homes>): { festivals: readonly { id: string }[] }
} : undefined
const whole = process.argv.includes('--whole')
let bad = 0, gaps = 0
for (const road of roads) {
  const festivals = calendar && road.fairs?.length ? new Set(calendar.readCanonCalendar(road.game, homes()).festivals.map(({ id }) => id)) : undefined
  const { findings, measures } = checkRoad(road, undefined, festivals)
  const target = TARGETS[road.game]
  const percent = (value: number) => `${Math.round(value * 100)}%`
  console.log(`\n${road.book.name}: ${beats(road.game).filter(({ id }) => road.pieces.some((piece) => piece.id === id)).length} of ${beats(road.game).length} pieces of the road, ${measures.words.toLocaleString('en')} words, ${measures.spoken} spoken lines`)
  console.log(`  narration ${percent(measures.narration)} (${target.narration.map(percent).join('–')}) · average line ${measures.line.toFixed(1)} (${target.line.join('–')}) · eight words or fewer ${percent(measures.short)} (${percent(target.short)}+) · opens "I can" ${percent(measures.iCan)} (2% at most)`)
  if (!process.argv.includes('--quiet')) for (const finding of findings) console.log(`  ✗ ${finding.piece} · ${finding.rule} · ${finding.detail}`)
  bad += findings.length
  const left = missing(road).filter(({ have, of }) => have < of)
  gaps += left.filter(({ needed }) => !needed).length
  if (left.length) console.log('  Not written yet:')
  for (const { kind, have, of } of left) console.log(`    ${String(of - have).padStart(4)}  ${kind}${have ? ` (${have} of ${of} written)` : ''}`)
}
for (const finding of sharedLines(roads)) {
  if (!process.argv.includes('--quiet')) console.log(`  ✗ ${finding.game} ${finding.piece} · shared · ${finding.detail}`)
  bad++
}
if (bad) console.log(`\n${bad} to fix.`)
else console.log(`\nEvery rule holds, and the road is whole.${gaps ? ' What’s listed as not written yet plays without it.' : ' Nothing is missing.'}`)
process.exitCode = bad || (whole && gaps) ? 1 : 0
