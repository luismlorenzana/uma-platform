import { expect, it } from 'vitest'
import type { Entry } from './model'
import { portraitCatalog } from './previews'

const entry: Entry = { id: '10101', identity: '101', characterId: 101, name: 'Fern Rider', subtitle: 'Base', source: 'uma', face: null, art: null }
const look = (world: string, outfit: string) => ({
  characterId: 101, outfit, path: `universes/${world}/images/test-${outfit}.0123456789abcdef.png`,
})

it('uses the pilot base by default and switches to each selected world', () => {
  const worlds = [
    { id: 'cyberpunk', looks: [look('cyberpunk', 'street'), look('cyberpunk', 'pilot')] },
    { id: 'high-fantasy', looks: [look('high-fantasy', 'knight'), look('high-fantasy', 'villager')] },
    { id: 'farm-life', looks: [look('farm-life', 'kimono'), look('farm-life', 'farm-work')] },
  ]
  const path = (world: string, outfit: string) => [
    { url: `/api/ranker/content/portraits/v1/face/art/universes/${world}/images/test-${outfit}.0123456789abcdef.webp` },
  ]
  const profiles = portraitCatalog(worlds, [])
  expect(profiles(entry)).toEqual(path('cyberpunk', 'pilot'))
  expect(profiles(entry, 'high-fantasy')).toEqual(path('high-fantasy', 'villager'))
  expect(profiles(entry, 'farm-life')).toEqual(path('farm-life', 'farm-work'))
  expect(portraitCatalog(worlds, [], 'original')(entry)).toEqual([])
  expect(profiles({ ...entry, sisterOutfit: 10102 })).toEqual([])
})
