// node scripts/shares.ts <game>: each piece's narration share and word count, widest first. For tuning a road's balance.
import type { Game } from '../src/contracts.ts'
import { loadRoad } from '../src/load.ts'
import { flatRuns, measure } from '../src/measure.ts'

const { pieces } = loadRoad((process.argv[2] ?? 'farm') as Game)
const rows = pieces.map((piece) => ({ id: piece.id, ...measure([piece.scene.steps]), flat: flatRuns(piece.scene.steps).length }))
for (const row of rows.sort((a, b) => b.narration * b.words - a.narration * a.words)) {
  console.log(`${Math.round(row.narration * 100)}%`.padStart(5), String(row.words).padStart(5), row.line.toFixed(1).padStart(6), row.id)
}
