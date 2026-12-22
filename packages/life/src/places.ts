import type { Game, PlaceId } from '@luismlorenzana/uma-engine'

export interface Spot {
  id: PlaceId
  name: string
  /** Where people go when it rains. */
  indoors?: true
  work?: true
  /** Somewhere you can eat together. */
  table?: true
}
/** What you pick to go to: a quarter, a town, a ship. */
export interface Area { id: string; name: string; spots: readonly Spot[] }
/** How often you may go somewhere else: once a part, once a day, or whenever you like. */
export type Moves = 'part' | 'day' | 'free'

export interface Map { moves: Moves; areas: readonly Area[] }

const s = (id: string, name: string, ...is: ('in' | 'work' | 'table')[]): Spot =>
  ({ id, name, ...(is.includes('in') && { indoors: true as const }), ...(is.includes('work') && { work: true as const }), ...(is.includes('table') && { table: true as const }) })

/** On her channel, until the ship reaches her (LF29). */
export const CHANNEL = 'channel'
export const SHIP = 'ship'
/** Wherever the ship's put in today. */
export const PORT = 'port'

/** Where people are. The books' own places take over by id when a pack names them. */
export const MAPS: Readonly<Record<Game, Map>> = {
  farm: {
    moves: 'part',
    areas: [
      { id: 'willowmere', name: 'Willowmere', spots: [s('house-cafe', 'House Café', 'in', 'table'), s('old-bakery', 'The old bakery', 'in', 'work', 'table'), s('tram-stop', 'The tram stop'), s('market-lane', 'Market lane', 'work')] },
      { id: 'rookhaven', name: 'Rookhaven', spots: [s('observatory', 'The observatory', 'in', 'work'), s('hill-steps', 'The hill steps'), s('reading-room', 'The reading room', 'in', 'work'), s('terrace-tea', 'Terrace tea room', 'in', 'table')] },
      { id: 'heronsford', name: 'Heronsford', spots: [s('central-station', 'Central station', 'in', 'work'), s('boat-steps', 'The boat steps', 'work'), s('noodle-bar', 'Platform noodles', 'in', 'table'), s('river-walk', 'The river walk')] },
      { id: 'emberwick', name: 'Emberwick', spots: [s('forge-row', 'Forge Row', 'in', 'work'), s('paint-shop', 'The paint shop', 'in', 'work'), s('festival-ground', 'The festival ground'), s('canteen', 'The works canteen', 'in', 'table')] },
      { id: 'larkcliff', name: 'Larkcliff', spots: [s('pier-arcade', 'The pier arcade', 'in', 'work'), s('beach', 'The beach'), s('fish-supper', 'The fish supper', 'in', 'table'), s('lifeboat-house', 'The lifeboat house', 'in', 'work')] },
    ],
  },
  quest: {
    moves: 'day',
    areas: [
      { id: 'mirrorgate', name: 'Mirrorgate', spots: [s('terrace-inn', 'The Terrace Inn', 'in', 'work', 'table'), s('ferry-quay', 'The ferry quay', 'work'), s('market-awning', 'The market awning', 'work'), s('common-steps', 'The common steps')] },
      { id: 'mill-town', name: 'The mill town', spots: [s('mill-yard', 'The mill yard', 'work'), s('miller-arms', 'The Miller’s Arms', 'in', 'table'), s('practice-ring', 'The practice ring'), s('smithy', 'The smithy', 'in', 'work')] },
      { id: 'ferry-steps', name: 'The ferry steps', spots: [s('bath-house', 'The bath-house', 'in', 'work'), s('net-lofts', 'The net lofts', 'in', 'work'), s('eel-stall', 'The eel stall', 'table'), s('long-jetty', 'The long jetty')] },
      { id: 'orchard-wall', name: 'The orchard wall', spots: [s('cider-barn', 'The cider barn', 'in', 'work', 'table'), s('orchard', 'The orchard', 'work'), s('bell-tower', 'The bell tower', 'in'), s('archery-field', 'The archery field')] },
    ],
  },
  cyberpunk: {
    moves: 'free',
    areas: [
      { id: SHIP, name: 'The Homestretch', spots: [s('mess', 'The mess', 'in', 'table'), s('engine-room', 'Engine room', 'in', 'work'), s('bridge', 'The bridge', 'in', 'work'), s('gym', 'The gym', 'in'), s('observation', 'Observation', 'in'), s('workshop', 'The workshop', 'in', 'work'), s('garden', 'The garden', 'in'), s('medbay', 'Medbay', 'in', 'work')] },
      { id: PORT, name: 'Ashore', spots: [s('port-market', 'The night market', 'table'), s('dock-bar', 'The dockside bar', 'in', 'table'), s('dock', 'The dock'), s('lookout', 'The lookout')] },
      { id: CHANNEL, name: 'The channel', spots: [s('channel', 'The night channel', 'in', 'table')] },
    ],
  },
}
export const spotOf = (game: Game, id: PlaceId): Spot | undefined => MAPS[game].areas.flatMap((a) => a.spots).find((x) => x.id === id)
export const areaOf = (game: Game, id: string): Area | undefined => MAPS[game].areas.find((a) => a.id === id)
