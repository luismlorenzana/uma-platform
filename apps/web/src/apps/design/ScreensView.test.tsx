import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { screenUrl, type DesignBundle } from './data'
import { viewOf } from './DesignScreen'
import { ScreensView } from './ScreensView'

// Invented routes and runs in the real shape: no capture, and no game's words, enter this repo.
const bundle = {
  schema: 1, builtAt: '2027-01-01T00:00:00Z', milestone: 'M9', shared: [], shelf: null,
  pillars: [{ id: 'bonds', title: 'Bonds' }, { id: 'place', title: 'The place you run' }, { id: 'fight', title: 'The fight' }, { id: 'bigger', title: 'The bigger mode' }],
  games: [{ id: 'farm', title: 'Game One' }, { id: 'quest', title: 'Game Two' }, { id: 'cyberpunk', title: 'Game Three' }],
  screens: {
    areas: { start: 'Starting', battle: 'Battle' },
    routes: [{ id: 'title', area: 'start', name: 'The title', should: 'Opens on its own scene', pillar: null }, { id: 'fight', area: 'battle', name: 'A fight', should: 'Won with its own trick', pillar: 'fight' }],
    games: [
      { id: 'farm', at: null, routes: {} },
      { id: 'quest', at: '2027-01-01T10:00:00Z', routes: { fight: { file: 'fight.0123456789abcdef.webp', minute: 1.1, did: true, kept: true, extras: [{ file: 'fight-won.0123456789abcdef.webp', label: 'won' }] } } },
      { id: 'cyberpunk', at: '2027-01-01T11:00:00Z', routes: {} },
    ],
  },
} as unknown as DesignBundle

describe('Uma Design: the screens', () => {
  it('sets each route’s definition beside the three games’ pictures, and says where one wasn’t reached or recorded', () => {
    const out = renderToStaticMarkup(<MemoryRouter><ScreensView bundle={bundle} /></MemoryRouter>)
    for (const text of ['The title', 'Opens on its own scene', 'A fight', 'Won with its own trick', 'Battle · The fight', 'minute 1.1', 'did what it’s for', 'kept after closing', '+1 more',
      'Game Two: A fight, larger', 'href="/design?cell=quest.fight"', 'Its fight in the pillars', 'Not reached in the run', 'Not recorded yet', 'Every route', 'Game One</span>: not recorded yet']) expect(out).toContain(text)
    expect(out).not.toContain('<img')
  })
  it('serves pictures through the owner-only route, and has its own page', () => {
    expect(screenUrl('quest', 'fight.0123456789abcdef.webp')).toBe('/api/design/screens/quest/fight.0123456789abcdef.webp')
    expect(viewOf('/design/screens')).toBe('screens')
    expect(renderToStaticMarkup(<MemoryRouter><ScreensView bundle={{ ...bundle, screens: null }} /></MemoryRouter>)).toContain('No screens in this bundle yet')
  })
})
