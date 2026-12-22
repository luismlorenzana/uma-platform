// node scripts/build.ts [--roster] [--out <folder>]
// Checks the roads, then writes one pack a game, in the folder layout a game serves: <out>/<game>/stand-in.json and what it
// points at. Copy <out>/<game> into a game's git-ignored content/next/ to play it.
// --roster also writes a road made out to each Heroine, with her four friends' names. It holds franchise names: private.
import { rmSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { checkPieces } from '@luismlorenzana/uma-engine'
import { writePack } from '@luismlorenzana/uma-engine/node'
import { checkRoad, sharedLines } from '../src/check.ts'
import { compile, packPieces } from '../src/compile.ts'
import { loadRoads, ROOT } from '../src/load.ts'
import { roster } from './roster.ts'

const at = process.argv.indexOf('--out')
const out = at > 0 ? resolve(process.argv[at + 1]!) : join(ROOT, 'dist')
const roads = loadRoads()
const findings = [...roads.flatMap((road) => checkRoad(road).findings), ...sharedLines(roads)]
if (findings.length) {
  for (const finding of findings) console.error(`✗ ${finding.game} ${finding.piece} · ${finding.rule} · ${finding.detail}`)
  process.exit(1)
}
const everyone = process.argv.includes('--roster') ? roster() : []
if (process.argv.includes('--roster') && !everyone.length) { console.error('No roster on this machine: it comes from the Farm’s live book.'); process.exit(1) }
if (at < 0) rmSync(out, { recursive: true, force: true })
for (const road of roads) {
  const names = everyone.map(({ home, ...her }) => (road.game === 'farm' ? { ...her, home } : her))
  const problems = checkPieces(packPieces(road, names))
  if (problems.length) { for (const { piece, at: where, says } of problems) console.error(`✗ ${piece} · ${where} · ${says}`); process.exit(1) }
  const { ref, files } = await compile(road, names)
  await writePack(join(out, road.game), files)
  const bytes = [...files.values()].reduce((sum, body) => sum + body.byteLength, 0)
  console.log(`${ref.release}: ${road.pieces.length} pieces, ${names.length || 'no'} Heroines by name, ${Math.round(bytes / 1024)} KB`)
}
