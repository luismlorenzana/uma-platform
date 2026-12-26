// node scripts/build.ts [--names | --roster] [--out <folder>]
// Checks the roads, then writes one pack a game: <out>/<game>/stand-in.json and what it points at. That's the layout of a
// release (`release/<channel>/` in a game's bucket) and of a game's git-ignored content/packs/, so copy it there to play it.
// The packs a game is released with come from tools/packs (uma-platform#276), with the registers.
// --names includes the private roster and shared opening and battle scenes.
// --roster also personalizes those scenes with party members’ names. Both outputs stay private.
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
const each = process.argv.includes('--roster'), named = each || process.argv.includes('--names')
const casts = roads.map(road => ({ road, people: named ? roster(road.game) : [] }))
if (named && casts.some(({ people }) => !people.length)) { console.error('No named roster available.'); process.exit(1) }
if (at < 0) rmSync(out, { recursive: true, force: true })
for (const { road, people } of casts) {
  const names = people.map(({ home, ...her }) => (road.game === 'farm' ? { ...her, home } : her))
  const problems = checkPieces(packPieces(road, names, each))
  if (problems.length) { for (const { piece, at: where, says } of problems) console.error(`✗ ${piece} · ${where} · ${says}`); process.exit(1) }
  const { ref, files } = await compile(road, names, each)
  await writePack(join(out, road.game), files)
  const bytes = [...files.values()].reduce((sum, body) => sum + body.byteLength, 0)
  console.log(`${ref.release}: ${road.pieces.length} pieces, ${names.length || 'no'} Heroines by name, ${Math.round(bytes / 1024)} KB`)
}
