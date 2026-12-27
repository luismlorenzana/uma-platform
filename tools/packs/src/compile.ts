// One game's packs, from today's registers, golden stories and accepted text. Two layers, as the engine plays them: the
// stand-in layer has the registers and everything golden, and the authored one has whatever the book has released.
import { join } from 'node:path'
import { buildPack, RELEASE_PIECE, type Game, type PackRef, type Piece } from '@luismlorenzana/uma-engine'
import { CALENDAR_PIECE, MAPS } from '@luismlorenzana/uma-life'
import { loadRoadFrom, missing, packPieces, releaseName, type Missing, type Registers, type Road } from '@uma-platform/stand-in-story/tools'
import { authoredPieces } from './books.ts'
import { readCanonCalendar } from './calendar.ts'
import { homes as ours, readIfThere, type Homes } from './homes.ts'
import type { Pictures } from './pictures.ts'
import { readRegisters } from './registers.ts'
import { readSheets, type Sheets } from './sheets.ts'

/** The first release's parties, as the canon's README has it. A new game may start with any of their ten. */
export const RELEASED: readonly number[] = [1, 2]
export type Built = Awaited<ReturnType<typeof buildPack>>
export interface Sources { game: Game; road: Road; registers: Registers; standIn: Piece[]; authored: Piece[]; /** How everybody fights. Its pieces are in `standIn`. */ sheets: Omit<Sheets, 'pieces'>; /** Approved art, in the authored layer beside the book's own text. */ pictures?: Pictures }

/** Names for the places Life puts people in, where the Farm's register has them. A place with none reads as its id. */
function placesFor(game: Game, homes: Homes, have: ReadonlySet<string>): Piece[] {
  if (game !== 'farm') return []
  const folder = join(homes.story, 'books/farm/book/registers')
  const named = new Map([
    ...readIfThere<{ places: { id: string; name: string }[] }>(join(folder, 'places.json'))?.places ?? [], ...readIfThere<{ quarters: { id: string; name: string }[] }>(join(folder, 'world.json'))?.quarters ?? [],
  ].map(({ id, name }) => [id, name]))
  return MAPS[game].areas.flatMap((area) => [area.id, ...area.spots.map(({ id }) => id)]).filter((id) => named.has(id) && !have.has(`place/${id}`))
    .map((id): Piece => ({ id: `place/${id}`, kind: 'place', source: 'stand-in', data: { name: named.get(id)! } }))
}

export function read(game: Game, homes = ours()): Sources {
  const road = loadRoadFrom(game, join(homes.story, 'golden', game)), registers = readRegisters(game, homes)
  const golden = packPieces(road, { registers }), have = new Set(golden.map(({ id }) => id))
  const calendar: Piece = { id: CALENDAR_PIECE, kind: 'calendar', source: 'stand-in', data: readCanonCalendar(game, homes) }
  const release: Piece = { id: RELEASE_PIECE, kind: 'release', source: 'stand-in', data: { parties: [...RELEASED] } }
  const { pieces: fighting, ...sheets } = readSheets(game, homes, registers)
  return { game, road, registers, sheets, standIn: [...golden, calendar, release, ...placesFor(game, homes, have), ...fighting], authored: authoredPieces(game, homes) }
}

export async function build({ game, standIn, authored, pictures }: Sources, previous: { standIn?: PackRef; authored?: PackRef } = {}): Promise<{ standIn: Built; authored?: Built }> {
  const make = async (source: Piece['source'], pieces: Piece[], before?: PackRef, art?: Pictures): Promise<Built> => {
    const release = releaseName(`${source}-${game}`, art ? [...pieces, art.index.files] : pieces)
    // The same words and pictures are the same release, so there's nothing before them to name.
    const built = await buildPack({ game, source, release, pieces, ...(before && before.release !== release && { previous: before }), ...(art && { art: { ...art.index, release } }) })
    return art ? { ref: built.ref, files: new Map([...built.files, ...art.files]) } : built
  }
  return { standIn: await make('stand-in', standIn, previous.standIn), ...((authored.length || pictures) && { authored: await make('authored', authored, previous.authored, pictures) }) }
}

/** Every festival in the game's year, big and small, by its id: the same ids a `fair/<festival>` goes by. */
export const festivalsOf = ({ standIn, authored }: Pick<Sources, 'standIn' | 'authored'>): string[] => {
  const year = [...authored, ...standIn].find(({ id }) => id === CALENDAR_PIECE) as Piece<'calendar'> | undefined
  return year?.data.festivals.map(({ id }) => id) ?? []
}
export const hasFair = ({ standIn, authored }: Pick<Sources, 'standIn' | 'authored'>, festival: string): boolean => [...authored, ...standIn].some(({ id }) => id === `fair/${festival}`)

/** What's golden, what's authored and what isn't written, by kind and count. Never by its words. */
export interface Counts { heroines: number; parties: number; foes: number; authored: number; pictures: number; golden: Missing[]; unnamed: number; sheets: { heroines: number; foes: number }; /** Festivals, and how many have stalls and a dusk of their own. */ festivals: { have: number; of: number } }
export function counts({ game, road, registers, standIn, authored, pictures, sheets: { heroines, foes } }: Sources): Counts {
  const festivals = festivalsOf({ standIn, authored })
  const have = new Set(standIn.map(({ id }) => id)), places = MAPS[game].areas.flatMap((area) => [area.id, ...area.spots.map(({ id }) => id)])
  return { heroines: registers.people.length, parties: registers.parties.length, foes: registers.foes.length, authored: authored.length, pictures: Object.keys(pictures?.index.files ?? {}).length, golden: missing(road), unnamed: places.filter((id) => !have.has(`place/${id}`)).length, sheets: { heroines, foes }, festivals: { have: festivals.filter((id) => hasFair({ standIn, authored }, id)).length, of: festivals.length } }
}
