// Reads the roads from disk. Node only: the compiler, the checker and the reading page use it, never a game.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { GAMES, type Game } from './contracts.ts'
import { BOOKS } from './books.ts'
import type { Road } from './check.ts'
import { parseDays } from './days.ts'
import { parseRoad, RoadError, type ParsedPiece } from './parse.ts'
import { VOICED, type Voiced } from './tempers.ts'

export const ROOT = fileURLToPath(new URL('..', import.meta.url))

/** The friendship road. `# meal/2 = meal/2` takes a piece of the main road that has no romance in it, as it is. */
function loadFriends(game: Game, main: readonly ParsedPiece[], cast: ReadonlySet<string>): ParsedPiece[] {
  const file = `roads/${game}/friends/road.road`
  const shared: ParsedPiece[] = []
  const own = readFileSync(join(ROOT, file), 'utf8').split('\n').map((line, index) => {
    const same = /^# (\S+) = (\S+)$/.exec(line)
    if (!same) return line
    const from = main.find((piece) => piece.id === same[2])
    if (!from) throw new RoadError(file, index + 1, `the main road has no ${same[2]}`)
    shared.push({ ...from, id: same[1]!, scene: { ...from.scene, id: same[1]! } })
    return ''
  })
  return [...parseRoad(own.join('\n'), file, cast), ...shared]
}

/** Each temperament's own version of a friendship scene, as far as they're written. */
function loadVoices(game: Game, cast: ReadonlySet<string>): Partial<Record<Voiced, ParsedPiece[]>> {
  return Object.fromEntries(VOICED.flatMap((temper) => {
    const file = `roads/${game}/friends/voices/${temper}.road`
    return existsSync(join(ROOT, file)) ? [[temper, parseRoad(readFileSync(join(ROOT, file), 'utf8'), file, cast)]] : []
  }))
}

export function loadRoad(game: Game): Road {
  const book = BOOKS[game]
  const cast = new Set(book.cast.map((entry) => entry.id))
  const folder = join(ROOT, 'roads', game)
  const pieces = readdirSync(folder).filter((file) => file.endsWith('.road')).sort()
    .flatMap((file) => parseRoad(readFileSync(join(folder, file), 'utf8'), `roads/${game}/${file}`, cast))
  const days = (file: string) => parseDays(readFileSync(join(folder, file), 'utf8'), `roads/${game}/${file}`)
  return { game, book, pieces, voices: loadVoices(game, cast), friends: loadFriends(game, pieces, cast), days: days('9-days.lines'), friendDays: days('friends/days.lines') }
}

export const loadRoads = (): Road[] => GAMES.map(loadRoad)
