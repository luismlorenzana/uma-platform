import type { Game, PlaceId } from '@luismlorenzana/uma-engine'
import { calendarOf } from './calendar.js'

/** Somewhere to be. What it's called is in the pack: `place/<id>`. */
export interface Spot {
  id: PlaceId
  /** Where people go when it rains. */
  indoors?: true
  work?: true
  /** Somewhere you can eat together. */
  table?: true
  /** Shut until the save opens it with `life/open`: nobody's there, nobody goes there, no date is set there. */
  closed?: true
}
/** Who lives in a game's own area, by her id and her party. */
export type Residents = (heroine: { id: string; party?: number }) => boolean
/** What you pick to go to: a quarter, a town, a ship. */
export interface Area {
  id: string
  spots: readonly Spot[]
  /** Shut until the save opens it with `life/open`. */
  closed?: true
  /** A game's own, passed to `placeLife`: never anyone's home, or where she wanders to on a free day. */
  own?: true
  /** Her residents are here, at its spots, `days` days of each week once it's open, and in their usual places the rest. */
  residents?: Residents
  days?: number
}
/** How often you may go somewhere else: once a part, once a day, or whenever you like. */
export type Moves = 'part' | 'day' | 'free'

export interface Map { moves: Moves; areas: readonly Area[] }

const s = (id: string, ...is: ('in' | 'work' | 'table')[]): Spot =>
  ({ id, ...(is.includes('in') && { indoors: true as const }), ...(is.includes('work') && { work: true as const }), ...(is.includes('table') && { table: true as const }) })

/** On her channel, until the ship reaches her. */
export const CHANNEL = 'channel'
export const SHIP = 'ship'
/** Wherever the ship's put in today. */
export const PORT = 'port'

/** What a place is called when the pack doesn't say: its id, read out. */
export const plainName = (id: string): string => { const words = id.replaceAll(/[-_.]/g, ' '); return words.charAt(0).toUpperCase() + words.slice(1) }

/** Where people are, by id. The pack has the names. */
/** The shared maps: what every game walks unless it passes its own spots with `placeLife`. */
export const DEFAULT_MAPS: Readonly<Record<Game, Map>> = {
  farm: {
    moves: 'part',
    areas: [
      { id: 'willowmere', spots: [s('house-cafe', 'in', 'table'), s('old-bakery', 'in', 'work', 'table'), s('tram-stop'), s('market-lane', 'work')] },
      { id: 'rookhaven', spots: [s('observatory', 'in', 'work'), s('hill-steps'), s('reading-room', 'in', 'work'), s('terrace-tea', 'in', 'table')] },
      { id: 'heronsford', spots: [s('central-station', 'in', 'work'), s('boat-steps', 'work'), s('noodle-bar', 'in', 'table'), s('river-walk')] },
      { id: 'emberwick', spots: [s('forge-row', 'in', 'work'), s('paint-shop', 'in', 'work'), s('festival-ground'), s('canteen', 'in', 'table')] },
      { id: 'larkcliff', spots: [s('pier-arcade', 'in', 'work'), s('beach'), s('fish-supper', 'in', 'table'), s('lifeboat-house', 'in', 'work')] },
    ],
  },
  quest: {
    moves: 'day',
    areas: [
      { id: 'mirrorgate', spots: [s('terrace-inn', 'in', 'work', 'table'), s('ferry-quay', 'work'), s('market-awning', 'work'), s('common-steps')] },
      { id: 'mill-town', spots: [s('mill-yard', 'work'), s('miller-arms', 'in', 'table'), s('practice-ring'), s('smithy', 'in', 'work')] },
      { id: 'ferry-steps', spots: [s('bath-house', 'in', 'work'), s('net-lofts', 'in', 'work'), s('eel-stall', 'table'), s('long-jetty')] },
      { id: 'orchard-wall', spots: [s('cider-barn', 'in', 'work', 'table'), s('orchard', 'work'), s('bell-tower', 'in'), s('archery-field')] },
    ],
  },
  cyberpunk: {
    moves: 'free',
    areas: [
      { id: SHIP, spots: [s('mess', 'in', 'table'), s('engine-room', 'in', 'work'), s('bridge', 'in', 'work'), s('gym', 'in'), s('observation', 'in'), s('workshop', 'in', 'work'), s('garden', 'in'), s('medbay', 'in', 'work'), s('battery', 'in', 'work'), s('flight-deck', 'in', 'work')] },
      { id: PORT, spots: [s('port-market', 'table'), s('dock-bar', 'in', 'table'), s('dock'), s('lookout')] },
      { id: CHANNEL, spots: [s('channel', 'in', 'table')] },
    ],
  },
}
const maps: Record<Game, Map> = { ...DEFAULT_MAPS }
/** What each game walks: the shared map, with whatever spots the game passed to `placeLife` over it. */
export const MAPS: Readonly<Record<Game, Map>> = maps

const SPOT_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/** One of a game's own areas, as it passes it to `placeLife`. */
export interface AreaOptions { id: string; spots: readonly Spot[]; closed?: boolean; residents?: Residents; days?: number }

const tidy = ({ id, indoors, work, table, closed }: Spot): Spot =>
  ({ id, ...(indoors && { indoors: true as const }), ...(work && { work: true as const }), ...(table && { table: true as const }), ...(closed && { closed: true as const }) })

/**
 * A game's own spots and areas over the shared map, passed once as it starts, before the first day. Each spot joins the area it
 * names, after the area's shared spots, and one with a shared spot's id takes its place there. Each of `areas` comes after the
 * shared areas, with its own spots. A spot or an area passed `closed` is shut until the save opens it (`life/open`), and an area's
 * `residents` are there `days` days of each week once it's open. An area Life doesn't have, an id that's taken (a spot is one
 * place) and a resident without her days are refused. Each call starts from the shared map again, so `placeLife(game)` puts it
 * back, and no other game changes. Nothing is saved but what's been opened: where people are is worked out each day.
 */
export function placeLife(game: Game, spots: Readonly<Record<string, readonly Spot[]>> = {}, { areas: own = [] }: { areas?: readonly AreaOptions[] } = {}): Map {
  const base = DEFAULT_MAPS[game]
  if (!Object.values(spots).some((list) => list.length) && !own.length) return (maps[game] = base)
  const fail = (why: string): never => { throw new Error(`placeLife(${game}): ${why}`) }
  const placed: Record<string, string> = Object.fromEntries(base.areas.flatMap((a) => a.spots.map((x) => [x.id, a.id])))
  const passed = new Set<string>()
  const check = (spot: Spot, area: string) => {
    if (!SPOT_ID.test(spot.id)) fail(`"${spot.id}" isn't a spot id (lowercase words joined by hyphens)`)
    if (passed.has(spot.id)) fail(`"${spot.id}" is passed twice`)
    passed.add(spot.id)
    const elsewhere = placed[spot.id]
    if (elsewhere && elsewhere !== area) fail(`"${spot.id}" is already in ${elsewhere}`)
  }
  for (const [area, list] of Object.entries(spots)) {
    if (!base.areas.some((a) => a.id === area)) fail(`there's no area "${area}" (${base.areas.map((a) => a.id).join(', ')})`)
    for (const spot of list) check(spot, area)
  }
  const ids = new Set(base.areas.map((a) => a.id)), week = calendarOf(game).weekdays.length
  for (const area of own) {
    if (!SPOT_ID.test(area.id)) fail(`"${area.id}" isn't an area id (lowercase words joined by hyphens)`)
    if (ids.has(area.id)) fail(`the area "${area.id}" is already there`)
    ids.add(area.id)
    if (!area.spots.length) fail(`the area "${area.id}" has no spots`)
    for (const spot of area.spots) check(spot, area.id)
    if (!area.residents !== (area.days === undefined)) fail(`the area "${area.id}" needs both its residents and their days, or neither`)
    if (area.days !== undefined && (!Number.isInteger(area.days) || area.days < 1 || area.days > week)) fail(`the area "${area.id}" has residents 1 to ${week} days a week, not ${area.days}`)
  }
  const areas: Area[] = base.areas.map((a) => {
    const mine = spots[a.id]
    if (!mine?.length) return a
    const by = new Set(mine.map((x) => x.id))
    const kept = a.spots.map((x) => (by.has(x.id) ? mine.find((y) => y.id === x.id)! : x))
    const added = mine.filter((x) => !a.spots.some((y) => y.id === x.id))
    return { ...a, spots: [...kept, ...added].map(tidy) }
  })
  for (const { id, spots: list, closed, residents, days } of own)
    areas.push({ id, spots: list.map(tidy), own: true, ...(closed && { closed: true as const }), ...(residents && { residents, days }) })
  const map: Map = { ...base, areas }
  maps[game] = map
  return map
}

/** Whether a place, an area or a spot, is open in a save that has opened `opened`. A spot in a shut area is shut. */
export function isOpen(game: Game, place: string, opened: readonly string[] = []): boolean {
  const { areas } = MAPS[game], shut = (x: { id: string; closed?: true }) => !!x.closed && !opened.includes(x.id)
  const area = areas.find((a) => a.id === place)
  if (area) return !shut(area)
  const home = areas.find((a) => a.spots.some((x) => x.id === place))
  return !!home && !shut(home) && !shut(home.spots.find((x) => x.id === place)!)
}
/** Whether the map has a place that starts shut, for `life/open`. */
export const mayOpen = (game: Game, place: string): boolean =>
  MAPS[game].areas.some((a) => (a.id === place && a.closed) || a.spots.some((x) => x.id === place && x.closed))

export const spotOf = (game: Game, id: PlaceId): Spot | undefined => MAPS[game].areas.flatMap((a) => a.spots).find((x) => x.id === id)
export const areaOf = (game: Game, id: string): Area | undefined => MAPS[game].areas.find((a) => a.id === id)
