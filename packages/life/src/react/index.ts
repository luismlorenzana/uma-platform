import type { Save } from '@luismlorenzana/uma-engine'
import type { Extension } from '@luismlorenzana/uma-engine/react'
import { today } from '../wardrobe.js'
import type { DayPlace } from './Walk.js'

/** Everything the Life track adds to a game: its rules, and the main screen. The engine session mounts it (contracts). */
export const lifeExtension: Extension = {
  id: 'life',
  wardrobe: today,
  // The rules and the calendar come as the game opens, so they aren't in its first load.
  module: () => import('../index.js').then((m) => m.life),
  ready: async (library) => { const game = library.layers[0]?.pack.game; if (game) await (await import('../index.js')).readCalendar(game, library) },
  earned: { load: () => import('./Tier.js') },
  screens: [{ path: 'life', title: 'Today', load: () => import('./Home.js'), home: true, ownDay: true }],
  menu: [
    { at: 'heroines', title: 'Everyone', path: 'life/book' },
    { at: 'calendar', title: { farm: 'Calendar', quest: 'Crownwheel', cyberpunk: 'Watch bill' }, path: 'life/calendar' },
  ],
}
export default lifeExtension

export interface LifeOptions {
  /** The game’s own place to walk during the day. */
  place?: () => Promise<{ default: DayPlace }>
  /** The day the year count changed, if the game has recorded one in the save. */
  yearChangedOn?: (save: Readonly<Save>) => number | undefined
}

/** Use the game’s own day view, saved year-count change, or both. */
export function lifeWith(options: LifeOptions = {}): Extension {
  if (!options.place && !options.yearChangedOn) return lifeExtension
  return { ...lifeExtension, screens: lifeExtension.screens!.map((screen) => ({ ...screen, load: async () => ({ default: (await import('./Home.js')).homeWith(options) }) })) }
}
export type { DayPerson, DayPlace, DayPlaceProps } from './Walk.js'
export { useLife, type Life } from './life.js'

export { DatePicker } from './Evening.js'
