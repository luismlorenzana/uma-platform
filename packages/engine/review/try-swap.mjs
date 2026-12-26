// Puts the invented pack, and one "authored" scene over it, where a game's API serves content: for trying the swap by hand.
//   node review/try-swap.mjs <game> <the game's content/packs folder> [--authored]
import { buildPack } from '../dist/esm/index.js'
import { writePack } from '../dist/esm/node.js'
import { samplePieces } from '../dist/esm/sample-entry.js'

const [game, folder, ...rest] = process.argv.slice(2)
if (!folder) throw new Error('Name a game and its content/packs folder')
await writePack(folder, (await buildPack({ game, source: 'stand-in', release: 'sample-2', pieces: samplePieces(game) })).files)
if (rest.includes('--authored')) {
  const met = samplePieces(game).find((p) => p.id.endsWith('/met'))
  const real = { ...met, source: 'authored', data: { ...met.data, title: `${met.data.title}, as written`, steps: [{ narrate: 'This is the written version of the scene.' }, ...met.data.steps] } }
  await writePack(folder, (await buildPack({ game, source: 'authored', release: 'written-1', pieces: [real] })).files)
}
console.log(`${game}: wrote ${folder}`)
