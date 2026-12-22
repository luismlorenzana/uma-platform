// Puts the stand-in story's own roads into the demo, so the screens are judged on what the games will really play.
//   node packages/stand-in-story/scripts/build.ts --out <folder>/<game>   (never with --roster: that pack holds real names)
//   node packages/life/demo/roads.mjs <folder>
// It writes demo/roads/, which git ignores. Without it the demo plays its own short road.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const from = process.argv[2], to = new URL('./roads/', import.meta.url).pathname
if (!from) throw new Error('Which folder were the packs built in?')
mkdirSync(to, { recursive: true })
for (const game of ['farm', 'quest', 'cyberpunk']) {
  const files = join(from, game, 'files'), pieces = readdirSync(files).flatMap((f) => JSON.parse(readFileSync(join(files, f), 'utf8')).pieces ?? [])
  const roads = new Set(pieces.flatMap((p) => (p.id.startsWith('heroine/') ? [p.id.split('/')[1]] : [])))
  if (roads.size !== 1 || !roads.has('anyone')) throw new Error(`${game}: this pack has the roster in it. Build it without --roster.`)
  writeFileSync(join(to, `${game}.json`), JSON.stringify(pieces.filter((p) => p.kind !== 'hold')))
  console.log(`${game}: ${pieces.length} pieces`)
}
