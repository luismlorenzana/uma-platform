// One game's packs, from today's registers, golden stories and accepted text. Two layers, as the engine plays them: the
// stand-in layer has the registers and everything golden, and the authored one has whatever the book has released.
import { applyDateArt, type ApprovedDateArt } from './date-art.ts'
import { join } from 'node:path'
import { buildPack, placePiece, RELEASE_PIECE, type Game, type PackRef, type Piece } from '@luismlorenzana/uma-engine'
import { CALENDAR_PIECE, MAPS } from '@luismlorenzana/uma-life'
import { loadRoadFrom, missing, packPieces, releaseName, type Missing, type Registers, type Road } from '@uma-platform/stand-in-story/tools'
import { authoredPieces, type Unread } from './books.ts'
import { readCanonCalendar } from './calendar.ts'
import { hollowPlaceIds, readHollowPlaces } from './hollow.ts'
import { homes as ours, readIfThere, type Homes } from './homes.ts'
import type { Pictures } from './pictures.ts'
import { readRegisters } from './registers.ts'
import { readSheets, type Sheets } from './sheets.ts'

/** The first release's parties, as the canon's README has it. A new game may start with any of their ten. */
export const RELEASED: readonly number[] = [1, 2]
export type Built = Awaited<ReturnType<typeof buildPack>>
export interface Sources { reviewedDateArt?: readonly ApprovedDateArt[]; game: Game; road: Road; registers: Registers; standIn: Piece[]; authored: Piece[]; unread?: Unread[]; /** How everybody fights. Its pieces are in `standIn`. */ sheets: Omit<Sheets, 'pieces'>; /** Approved art, in the authored layer beside the book's own text. */ pictures?: Pictures }

/** The IDs a book's place register can name. Farm's walking map adds a farm per quarter and four city destinations, and its Hollow the regions' places. */
function mapPlaceIds(game: Game): string[] {
  const areas = MAPS[game].areas
  const ids = areas.flatMap(({ id, spots }) => [id, ...spots.map((spot) => spot.id)])
  if (game === 'farm') ids.push(...areas.map(({ id }) => `${id}-farm`), 'city-house', 'city-upstairs', 'city-yard', 'city-radio', ...hollowPlaceIds())
  return [...new Set(ids)]
}

interface PlaceRow { id: string; name: string }

/** Add register names for the game's map. The golden pack already supplies some places. */
function placesFor(game: Game, homes: Homes, have: ReadonlySet<string>): Piece[] {
  const folder = join(homes.story, 'books', game, 'book/registers')
  const places = readIfThere<{ places: PlaceRow[] }>(join(folder, 'places.json'))?.places ?? []
  const quarters = game === 'farm' ? readIfThere<{ quarters: PlaceRow[] }>(join(folder, 'world.json'))?.quarters ?? [] : []
  // The Hollow's places are named in the canon's own table. A book that names one says it its own way.
  const hollow = game === 'farm' ? readHollowPlaces(homes) : []
  const named = new Map([...hollow, ...places, ...quarters].map(({ id, name }) => [id, name]))
  return mapPlaceIds(game).filter((id) => named.has(id) && !have.has(placePiece(id)))
    .map((id): Piece => ({ id: placePiece(id), kind: 'place', source: 'stand-in', data: { name: named.get(id)! } }))
}

export function read(game: Game, homes = ours()): Sources {
  const road = loadRoadFrom(game, join(homes.story, 'golden', game)), registers = readRegisters(game, homes)
  const golden = packPieces(road, { registers }), have = new Set(golden.map(({ id }) => id))
  const calendar: Piece = { id: CALENDAR_PIECE, kind: 'calendar', source: 'stand-in', data: readCanonCalendar(game, homes) }
  const release: Piece = { id: RELEASE_PIECE, kind: 'release', source: 'stand-in', data: { parties: [...RELEASED] } }
  const { pieces: fighting, ...sheets } = readSheets(game, homes, registers)
  const standIn = [...golden, calendar, release, ...placesFor(game, homes, have), ...fighting]
  const unread: Unread[] = []
  const authored = authoredPieces(game, homes, undefined, { pieces: standIn, registers, unread })
  return { game, road, registers, sheets, standIn, authored, unread }
}

export async function build({ game, standIn, authored, pictures, reviewedDateArt = [] }: Sources, previous: { standIn?: PackRef; authored?: PackRef } = {}): Promise<{ standIn: Built; authored?: Built }> {
  if (reviewedDateArt.some(row => row.source !== 'stand-in' && row.source !== 'authored' ||
    row.source === 'authored' && !authored.length)) throw Error('Date approval targets an absent layer')
  const make = async (source: Piece['source'], pieces: Piece[], before?: PackRef, art?: Pictures): Promise<Built> => {
    pieces = applyDateArt(pieces, reviewedDateArt.filter(row => row.source === source))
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
  const have = new Set(standIn.map(({ id }) => id))
  return { heroines: registers.people.length, parties: registers.parties.length, foes: registers.foes.length, authored: authored.length, pictures: Object.keys(pictures?.index.files ?? {}).length, golden: missing(road), unnamed: mapPlaceIds(game).filter((id) => !have.has(placePiece(id))).length, sheets: { heroines, foes }, festivals: { have: festivals.filter((id) => hasFair({ standIn, authored }, id)).length, of: festivals.length } }
}
