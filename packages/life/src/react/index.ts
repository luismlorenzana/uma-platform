import type { Extension } from '@luismlorenzana/uma-engine/react'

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
export type { Life } from './life.js'
