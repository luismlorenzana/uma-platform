// Packs of the tests' invented women, each with her whole road: for playing a game from its title with an
// opening as long as a real one. Nothing of the canon or the story is in them.
import { createHash } from 'node:crypto'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type { Game } from '@luismlorenzana/uma-engine'
import { writePack } from '@luismlorenzana/uma-engine/node'
import type { Homes } from '../src/homes.ts'
import { build, read } from '../src/compile.ts'
import { writeHomes } from './homes.ts'

/** Writes one, and gives back its folder. */
export async function inventedPacks(game: Game, folder: string): Promise<string> {
  const homes = writeHomes(join(folder, 'homes')), packs = join(folder, 'packs', game)
  const { standIn } = await build(read(game, homes))
  await writePack(packs, standIn.files)
  return packs
}

/** Accept synthetic files in a temporary book, through the same receipt gate a real build uses. */
export function acceptInvented(
  homes: Homes, game: Game, files: Readonly<Record<string, unknown>>, status = 'accepted',
): void {
  const book = join(homes.story, 'books', game, 'book')
  const pieces = Object.entries(files).map(([path, data]) => {
    const bytes = JSON.stringify(data), file = join(book, path)
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, bytes)
    const id = data && typeof data === 'object' && 'header' in data && data.header && typeof data.header === 'object' &&
      'id' in data.header ? data.header.id : path
    return { id, path, sha256: createHash('sha256').update(bytes).digest('hex') }
  })
  const slices = join(book, 'kit/slices')
  mkdirSync(slices, { recursive: true })
  writeFileSync(join(slices, 'invented.json'), JSON.stringify({ status, pieces }))
}
