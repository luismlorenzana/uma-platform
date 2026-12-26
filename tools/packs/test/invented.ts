// Packs of the tests' invented women, every one of them reviewed, so a whole road is open: for playing a game from its title with an
// opening as long as a real one. Nothing of the canon or the story is in them.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Game } from '@luismlorenzana/uma-engine'
import { writePack } from '@luismlorenzana/uma-engine/node'
import { build, read } from '../src/compile.ts'
import { soul, writeHomes } from './homes.ts'

/** Writes one, and gives back its folder. */
export async function inventedPacks(game: Game, folder: string): Promise<string> {
  const homes = writeHomes(join(folder, 'homes')), packs = join(folder, 'packs', game)
  mkdirSync(join(homes.canon, 'registers'), { recursive: true })
  writeFileSync(join(homes.canon, 'registers/portrayals.json'), JSON.stringify({ approved: Array.from({ length: 200 }, (_, i) => soul(i + 1)) }))
  const { standIn } = await build(read(game, homes))
  await writePack(packs, standIn.files)
  return packs
}
