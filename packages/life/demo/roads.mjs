// Puts the stand-in story's own roads into the demo, so the screens are judged on what the games will really play:
//   node packages/life/demo/roads.mjs [the stand-in-story package, when it isn't this checkout's]
// It writes demo/roads/, which git ignores, and never a real name: the road is written for anyone, and one of the ten's own
// friendship road (UC68) goes to an invented woman. Without it the demo plays its own short road.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const from = resolve(process.argv[2] ?? new URL('../../stand-in-story', import.meta.url).pathname), to = new URL('./roads/', import.meta.url).pathname
const load = (file) => import(pathToFileURL(join(from, 'src', file)).href)
const [{ packPieces }, { loadRoads }, { HOLD }] = await Promise.all([load('compile.ts'), load('load.ts'), load('hold.ts')])
const friend = HOLD.heroines[0]
mkdirSync(to, { recursive: true })
for (const road of loadRoads()) {
  // One of the ten, by id only, with a name that isn't hers.
  const pieces = packPieces(road, [{ id: friend, name: 'Friend', party: 1, work: undefined }], false).filter((p) => p.kind !== 'hold' && p.id !== `person/${friend}`)
  const text = JSON.stringify(pieces).replaceAll(friend, 'friend')
  writeFileSync(join(to, `${road.game}.json`), text)
  console.log(`${road.game}: ${pieces.length} pieces, ${pieces.filter((p) => p.id.startsWith(`heroine/${friend}/`)).length} of them the friendship road`)
}
