// Packs of the tests' invented women, each with her whole road: for playing a game from its title with an
// opening as long as a real one. Nothing of the canon or the story is in them.
import { join } from 'node:path'
import type { Game } from '@luismlorenzana/uma-engine'
import { writePack } from '@luismlorenzana/uma-engine/node'
import { build, read } from '../src/compile.ts'
import { writeHomes } from './homes.ts'

/** Writes one, and gives back its folder. */
export async function inventedPacks(game: Game, folder: string): Promise<string> {
  const homes = writeHomes(join(folder, 'homes')), packs = join(folder, 'packs', game)
  const { standIn } = await build(read(game, homes))
  await writePack(packs, standIn.files)
  return packs
}
