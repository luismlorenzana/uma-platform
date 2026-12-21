// Reads the roads from disk. Node only: the compiler, the checker and the reading page use it, never a game.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { GAMES, type Game } from './contracts.ts'
import { BOOKS } from './books.ts'
import type { Road } from './check.ts'
import { parseRoad } from './parse.ts'

export const ROOT = fileURLToPath(new URL('..', import.meta.url))

export function loadRoad(game: Game): Road {
  const book = BOOKS[game]
  const cast = new Set(book.cast.map((entry) => entry.id))
  const folder = join(ROOT, 'roads', game)
  const pieces = readdirSync(folder).filter((file) => file.endsWith('.road')).sort()
    .flatMap((file) => parseRoad(readFileSync(join(folder, file), 'utf8'), `roads/${game}/${file}`, cast))
  return { game, book, pieces }
}

export const loadRoads = (): Road[] => GAMES.map(loadRoad)
