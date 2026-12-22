import type { Extension } from '@luismlorenzana/uma-engine/react'
import { life } from '../index.js'

/** Everything the Life track adds to a game: its rules, and the main screen. The engine session mounts it (contracts). */
export const lifeExtension: Extension = {
  id: 'life',
  module: life,
  earned: { load: () => import('./Tier.js') },
  screens: [{ path: 'life', title: 'Today', load: () => import('./Home.js'), home: true, menu: false }],
}
export default lifeExtension
export type { Life } from './life.js'
