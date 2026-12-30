// Reads the golden roads from disk. Node only: the compiler, the checker and the reading page use it, never a game.
// The roads are private story text, so they live in the story home, never in git: uma-story/golden/<game>/, beside this
// checkout, or wherever UMA_GOLDEN points. `node tools/story-viewer/sync.mjs pull` brings them.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { GAMES, type Game } from './contracts.ts'
import { readAlbum } from './album.ts'
import { readBook } from './books.ts'
import type { Road } from './check.ts'
import { parseDays } from './days.ts'
import { parseFairs } from './fairs.ts'
import { parseRoad, type ParsedPiece } from './parse.ts'
import { VOICED } from './tempers.ts'
import { SPEAKERS } from './tokens.ts'

export const ROOT = fileURLToPath(new URL('..', import.meta.url))
/**
 * The golden folder, one subfolder a game: `book.json`, the road's `.road` files and `9-days.lines`. Beside them, each once
 * it's written: `fairs.lines`, `voices/<temper>.road`, `campaign/*.road` and `world/*.road`.
 */
export const GOLDEN = resolve(process.env.UMA_GOLDEN ?? join(ROOT, '../../../uma-story/golden'))

/** Whether this machine has the golden roads (a fresh clone or CI doesn't). */
export const hasGolden = (game?: Game) => (game ? [game] : GAMES).every((g) => existsSync(join(GOLDEN, g, 'book.json')))

export const loadRoad = (game: Game): Road => loadRoadFrom(game, join(GOLDEN, game))

/** A road from any folder laid out like a golden one. */
export function loadRoadFrom(game: Game, folder: string): Road {
  if (!existsSync(join(folder, 'book.json'))) {
    throw new Error(`No golden road for ${game} in ${folder}. Pull the story home: node tools/story-viewer/sync.mjs pull (in uma-platform), or set UMA_GOLDEN.`)
  }
  const book = readBook(game, readFileSync(join(folder, 'book.json'), 'utf8'), `golden/${game}/book.json`)
  const cast = new Set(book.cast.map((entry) => entry.id))
  const pieces = readdirSync(folder).filter((file) => file.endsWith('.road')).sort()
    .flatMap((file) => parseRoad(readFileSync(join(folder, file), 'utf8'), `golden/${game}/${file}`, cast))
  // Folders the games asked for later. One that isn't there yet is simply nothing written.
  const wider = new Set([...cast, ...SPEAKERS])
  const inside = (sub: string, who: ReadonlySet<string>, only?: string): ParsedPiece[] => (existsSync(join(folder, sub)) ? readdirSync(join(folder, sub)) : [])
    .filter((file) => file.endsWith('.road') && (!only || file === only)).sort().flatMap((file) => parseRoad(readFileSync(join(folder, sub, file), 'utf8'), `golden/${game}/${sub}/${file}`, who))
  const stray = (existsSync(join(folder, 'voices')) ? readdirSync(join(folder, 'voices')) : []).find((file) => file.endsWith('.road') && !VOICED.some((temper) => file === `${temper}.road`))
  if (stray) throw new Error(`golden/${game}/voices/${stray}: no temperament is called that. They're ${VOICED.join(', ')}.`)
  const voices = Object.fromEntries(VOICED.map((temper) => [temper, inside('voices', cast, `${temper}.road`)] as const).filter(([, pieces]) => pieces.length))
  const album = join(folder, 'dates', 'album.road')
  let dateAlbum: Road['dateAlbum']
  if (existsSync(join(folder, 'dates'))) {
    if (!existsSync(album)) throw Error('Missing golden date album')
    const text = readFileSync(album, 'utf8')
    const dates = parseRoad(text, 'golden/' + game + '/dates/album.road', cast)
    dateAlbum = readAlbum(text, dates, game)
    const byId = new Map(dates.map(piece => [piece.id, piece]))
    for (const [i, piece] of pieces.entries()) {
      if (byId.has(piece.id)) pieces[i] = byId.get(piece.id)!
    }
    const bindings = pieces.filter(piece => piece.id.startsWith('date/'))
    if (bindings.length !== byId.size || bindings.some(piece => byId.get(piece.id) !== piece)) {
      throw Error('Unmatched golden date selector')
    }
    // Invitations vary with temperament. Never mix an invitation about a different outing into the album.
    for (const temper of VOICED) {
      const prior = voices[temper]
      if (!prior) throw Error('An album needs all four alternate voices')
      const replacements = inside('dates', cast, temper + '.road')
      const found = new Map(replacements.map(piece => [piece.id, piece]))
      const ids = prior.filter(piece => piece.id.startsWith('date/')).map(piece => piece.id)
      if (found.size !== dateAlbum.size || found.size !== replacements.length || ids.length !== found.size ||
          ids.some(id => !found.has(id) || !id.endsWith('/invite'))) throw Error('Incomplete golden date invitations')
      voices[temper] = prior.map(piece => found.get(piece.id) ?? piece)
    }
  }
  const days = (file: string) => parseDays(readFileSync(join(folder, file), 'utf8'), `golden/${game}/${file}`)
  const fairs = existsSync(join(folder, 'fairs.lines')) ? parseFairs(readFileSync(join(folder, 'fairs.lines'), 'utf8'), `golden/${game}/fairs.lines`) : []
  return { game, book, pieces, ...(dateAlbum && { dateAlbum }), days: days('9-days.lines'), fairs, voices, campaign: inside('campaign', wider), world: inside('world', wider) }
}

export const loadRoads = (): Road[] => GAMES.map((game) => loadRoad(game))
