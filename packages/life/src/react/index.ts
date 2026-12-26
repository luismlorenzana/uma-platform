import type { Extension } from '@luismlorenzana/uma-engine/react'
import type { DayPlace } from './Walk.js'

/** Everything the Life track adds to a game: its rules, and the main screen. The engine session mounts it (contracts). */
export const lifeExtension: Extension = {
  id: 'life',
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

/**
 * Life, with the game's own place to walk as its day: `lifeWith({ place: () => import('./city/CityDay') })`. It takes the place of the
 * street, its people and its tram. The day's page, the ribbon, the corner and the ticket stay Life's, over it.
 */
export function lifeWith({ place }: { place?: () => Promise<{ default: DayPlace }> } = {}): Extension {
  return place ? { ...lifeExtension, screens: lifeExtension.screens!.map((screen) => ({ ...screen, load: async () => ({ default: (await import('./Home.js')).homeWith(place) }) })) } : lifeExtension
}
export type { DayPerson, DayPlace, DayPlaceProps } from './Walk.js'
export type { Life } from './life.js'
