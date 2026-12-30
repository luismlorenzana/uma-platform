// The sub-apps: each opens at /<id> from its own folder, src/apps/<id>/, with its API under /api/<id>/…, and
// imports nothing from another sub-app's folder (checked by scripts/check-sub-apps.test.mjs). Home draws a tile for each
// one registered here, with the numbers its summary returns.
import type { ComponentType } from 'react'
import { request } from '../api/client'

export interface SummaryLine {
  readonly label: string
  readonly value: string
}

export interface SubApp {
  /** Its route and API prefix: /<id> and /api/<id>/…; lowercase words joined by hyphens. */
  readonly id: string
  readonly title: string
  /** One line under the title on its tile. */
  readonly blurb: string
  /** Its screen, loaded on first visit. */
  readonly load: () => Promise<{ default: ComponentType }>
  /** A few live numbers for its tile, from its own API. */
  readonly summary?: () => Promise<readonly SummaryLine[]>
}

const ID = /^[a-z]+(-[a-z]+)*$/

/** Refuses a registry with a malformed or repeated id, so two sub-apps can never share a route. */
export function checkRegistry(apps: readonly SubApp[]): readonly SubApp[] {
  const seen = new Set<string>()
  for (const app of apps) {
    if (!ID.test(app.id)) throw new Error(`Sub-app id "${app.id}" must be lowercase words joined by hyphens`)
    if (seen.has(app.id)) throw new Error(`Sub-app id "${app.id}" is registered twice`)
    seen.add(app.id)
  }
  return apps
}

const useArtLayout = import.meta.env.VITE_ART_LAYOUT !== '0'

export const SUB_APPS: readonly SubApp[] = checkRegistry([
  {
    id: useArtLayout ? 'character-art' : 'art', title: 'Uma Character Art',
    blurb: 'Approved art by universe, character group, and collection.',
    load: () => useArtLayout ? import('./character-art') : import('./art'),
    summary: useArtLayout ? undefined : () => request<SummaryLine[]>('/api/art/summary'),
  },
  {
    id: 'enemy-art', title: 'Uma Enemy Art', blurb: 'The ranked enemy collections for Uma Cyberpunk and Uma Quest.',
    load: () => import('./enemy-art'),
  },
  {
    id: 'story', title: 'Uma Story', blurb: 'The three games’ books and golden stories: read every scene and leave a verdict.',
    load: () => import('./story'),
    summary: () => request<SummaryLine[]>('/api/story/summary'),
  },
  {
    id: 'look', title: 'Look', blurb: 'The HD-2D look slice on this device: the town square by day, the tavern at night, and the phone test.',
    load: () => import('./look'),
    summary: () => request<SummaryLine[]>('/api/look/summary'),
  },
  {
    id: 'canon', title: 'Uma Canon', blurb: 'The creative canon for all three games: the shared pages and each game’s own.',
    load: () => import('./canon'),
    summary: () => request<SummaryLine[]>('/api/canon/summary'),
  },
  {
    id: 'design', title: 'Uma Design', blurb: 'The three games’ big definitions side by side: the four pillars, their packets and the reference shelf.',
    load: () => import('./design'),
    summary: () => request<SummaryLine[]>('/api/design/summary'),
  },
  {
    id: 'storage', title: 'Storage Report', blurb: 'Cloud storage by universe and purpose, with retained history and daily growth.',
    load: () => import('./storage'),
    summary: () => request<SummaryLine[]>('/api/storage/summary'),
  },
])
