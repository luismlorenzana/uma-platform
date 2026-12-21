// node scripts/build.ts [--out <folder>]: checks the roads, then writes one pack a game. Nothing is written if a check fails.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { checkRoad, sharedLines } from '../src/check.ts'
import { compile } from '../src/compile.ts'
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
  const { pack, files } = compile(road)
  for (const file of files) {
    const path = join(out, file.path)
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, file.body)
  }
  const bytes = Object.values(pack.parts).reduce((sum, part) => sum + part.bytes, 0)
  console.log(`${pack.release}: ${road.pieces.length} pieces, ${Math.round(bytes / 1024)} KB`)
}
