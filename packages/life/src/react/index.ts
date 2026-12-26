import type { Extension } from '@luismlorenzana/uma-engine/react'
import { life } from '../index.js'

/** Everything the Life track adds to a game: its rules, and the main screen. The engine session mounts it (contracts). */
export const lifeExtension: Extension = {
  id: 'life',
  module: life,
  earned: { load: () => import('./Tier.js') },
  screens: [{ path: 'life', title: 'Today', load: () => import('./Home.js'), home: true, ownDay: true }],
  menu: [
    { at: 'heroines', title: 'Everyone', path: 'life/book' },
    { at: 'calendar', title: { farm: 'Calendar', quest: 'Crownwheel', cyberpunk: 'Watch bill' }, path: 'life/calendar' },
  ],
}
export default lifeExtension
export type { Life } from './life.js'
