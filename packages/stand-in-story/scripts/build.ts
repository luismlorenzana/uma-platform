// node scripts/build.ts [--out <folder>]
// Checks the roads, then writes one pack a game: <out>/<game>/stand-in.json and what it points at. That's the layout of a
// release (`release/<channel>/` in a game's bucket) and of a game's git-ignored content/packs/, so copy it there to play it.
// It's a reading sample, with nobody's name in it. The packs a game is released with come from tools/packs.
import { rmSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { checkPieces } from '@luismlorenzana/uma-engine'
import { writePack } from '@luismlorenzana/uma-engine/node'
import { checkRoad, sharedLines } from '../src/check.ts'
import { compile, packPieces } from '../src/compile.ts'
import { loadRoads, ROOT } from '../src/load.ts'

const at = process.argv.indexOf('--out')
const out = at > 0 ? resolve(process.argv[at + 1]!) : join(ROOT, 'dist')
const roads = loadRoads()
const findings = [...roads.flatMap((road) => checkRoad(road).findings), ...sharedLines(roads)]
if (findings.length) {
  for (const finding of findings) console.error(`✗ ${finding.game} ${finding.piece} · ${finding.rule} · ${finding.detail}`)
  process.exit(1)
}
if (at < 0) rmSync(out, { recursive: true, force: true })
for (const road of roads) {
  const problems = checkPieces(packPieces(road))
  if (problems.length) { for (const { piece, at: where, says } of problems) console.error(`✗ ${piece} · ${where} · ${says}`); process.exit(1) }
  const { ref, files } = await compile(road)
  await writePack(join(out, road.game), files)
  const bytes = [...files.values()].reduce((sum, body) => sum + body.byteLength, 0)
  console.log(`${ref.release}: ${road.pieces.length} pieces, ${Math.round(bytes / 1024)} KB`)
}
