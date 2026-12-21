// node scripts/check.ts [farm|quest|cyberpunk] [--quiet]
import { GAMES, type Game } from '../src/contracts.ts'
import { beats } from '../src/beats.ts'
import { checkRoad, sharedLines, TARGETS } from '../src/check.ts'
import { loadRoad } from '../src/load.ts'

const only = process.argv.slice(2).filter((arg): arg is Game => (GAMES as readonly string[]).includes(arg))
const roads = (only.length ? only : GAMES).map(loadRoad)
let bad = 0
for (const road of roads) {
  const { findings, measures } = checkRoad(road)
  const target = TARGETS[road.game]
  const percent = (value: number) => `${Math.round(value * 100)}%`
  console.log(`\n${road.book.name}: ${road.pieces.length} of ${beats(road.game).length} pieces, ${measures.words.toLocaleString('en')} words, ${measures.spoken} spoken lines`)
  console.log(`  narration ${percent(measures.narration)} (${target.narration.map(percent).join('–')}) · average line ${measures.line.toFixed(1)} (${target.line.join('–')}) · eight words or fewer ${percent(measures.short)} (${percent(target.short)}+) · opens "I can" ${percent(measures.iCan)} (2% at most)`)
  if (!process.argv.includes('--quiet')) for (const finding of findings) console.log(`  ✗ ${finding.piece} · ${finding.rule} · ${finding.detail}`)
  bad += findings.length
}
for (const finding of sharedLines(roads)) { console.log(`  ✗ ${finding.game} ${finding.piece} · shared · ${finding.detail}`); bad++ }
console.log(bad ? `\n${bad} to fix.` : '\nEvery piece is there and every rule holds.')
process.exitCode = bad ? 1 : 0
