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
export const MAPS: Readonly<Record<Game, Map>> = {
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
      { id: SHIP, spots: [s('mess', 'in', 'table'), s('engine-room', 'in', 'work'), s('bridge', 'in', 'work'), s('gym', 'in'), s('observation', 'in'), s('workshop', 'in', 'work'), s('garden', 'in'), s('medbay', 'in', 'work')] },
      { id: PORT, spots: [s('port-market', 'table'), s('dock-bar', 'in', 'table'), s('dock'), s('lookout')] },
      { id: CHANNEL, spots: [s('channel', 'in', 'table')] },
    ],
  },
}
export const spotOf = (game: Game, id: PlaceId): Spot | undefined => MAPS[game].areas.flatMap((a) => a.spots).find((x) => x.id === id)
export const areaOf = (game: Game, id: string): Area | undefined => MAPS[game].areas.find((a) => a.id === id)
