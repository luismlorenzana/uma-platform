import type { Game, PlaceId } from '@luismlorenzana/uma-engine'

/** Somewhere to be. What it's called is in the pack: `place/<id>`. */
export interface Spot {
  id: PlaceId
  /** Where people go when it rains. */
  indoors?: true
  work?: true
  /** Somewhere you can eat together. */
  table?: true
}
/** What you pick to go to: a quarter, a town, a ship. */
export interface Area { id: string; spots: readonly Spot[] }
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

/**
 * A game's own spots over the shared map, passed once as it starts, before the first day: each one joins the area it names,
 * after the area's shared spots, and one with a shared spot's id takes its place there. An area Life doesn't have is refused,
 * and so is an id another area already has (a spot is one place). Each call starts from the shared map again, so
 * `placeLife(game)` puts it back, and no other game changes. Nothing is saved: where people are is worked out each day.
 */
export function placeLife(game: Game, spots: Readonly<Record<string, readonly Spot[]>> = {}): Map {
  const base = DEFAULT_MAPS[game]
  if (!Object.values(spots).some((list) => list.length)) return (maps[game] = base)
  for (const [area, list] of Object.entries(spots)) {
    if (!base.areas.some((a) => a.id === area)) throw new Error(`placeLife(${game}): there's no area "${area}" (${base.areas.map((a) => a.id).join(', ')})`)
    const seen = new Set<string>()
    for (const spot of list) {
      if (!SPOT_ID.test(spot.id)) throw new Error(`placeLife(${game}): "${spot.id}" isn't a spot id (lowercase words joined by hyphens)`)
      if (seen.has(spot.id)) throw new Error(`placeLife(${game}): "${spot.id}" is passed twice`)
      seen.add(spot.id)
      const elsewhere = base.areas.find((a) => a.id !== area && a.spots.some((x) => x.id === spot.id))
      if (elsewhere) throw new Error(`placeLife(${game}): "${spot.id}" is already in ${elsewhere.id}`)
    }
  }
  const areas = base.areas.map((a) => {
    const own = spots[a.id]
    if (!own?.length) return a
    const ids = new Set(own.map((x) => x.id))
    const kept = a.spots.map((x) => (ids.has(x.id) ? own.find((y) => y.id === x.id)! : x))
    const added = own.filter((x) => !a.spots.some((y) => y.id === x.id))
    return { ...a, spots: [...kept, ...added].map(({ id, indoors, work, table }) => ({ id, ...(indoors && { indoors: true as const }), ...(work && { work: true as const }), ...(table && { table: true as const }) })) }
  })
  const placed: Map = { ...base, areas }
  maps[game] = placed
  return placed
}

export const spotOf = (game: Game, id: PlaceId): Spot | undefined => MAPS[game].areas.flatMap((a) => a.spots).find((x) => x.id === id)
export const areaOf = (game: Game, id: string): Area | undefined => MAPS[game].areas.find((a) => a.id === id)
