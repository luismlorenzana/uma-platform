// Puts the stand-in story's own roads into the demo, so the screens are judged on what the games will really play:
//   node packages/life/demo/roads.mjs [the stand-in-story package, when it isn't this checkout's]
// The demo uses invented names and saves the optional stand-in scenes to the ignored demo/roads/ folder.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const from = resolve(process.argv[2] ?? fileURLToPath(new URL('../../stand-in-story', import.meta.url))), to = fileURLToPath(new URL('./roads/', import.meta.url))
const load = (file) => import(pathToFileURL(join(from, 'src', file)).href)
const [{ packPieces }, { loadRoads }] = await Promise.all([load('compile.ts'), load('load.ts')])
mkdirSync(to, { recursive: true })
for (const road of loadRoads()) {
  const pieces = packPieces(road)
  writeFileSync(join(to, road.game + '.json'), JSON.stringify(pieces))
  console.log(road.game + ': ' + pieces.length + ' pieces')
}
