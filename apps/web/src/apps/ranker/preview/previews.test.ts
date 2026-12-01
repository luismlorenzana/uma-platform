import { expect, it } from 'vitest'
import type { Entry } from './model'
import { portraitCatalog, type BaseArtPortraitIndex, type QuestPortraitIndex } from './previews'

const entry: Entry = { id: '10101', identity: '101', characterId: 101, name: 'Fern Rider', subtitle: 'Base', source: 'uma', face: null, art: null }
const look = (world: string, outfit: string) => ({
  characterId: 101, outfit, path: `universes/${world}/images/test-${outfit}.0123456789abcdef.png`,
})

it('uses the pilot base by default and switches to published Farm art', () => {
  const worlds = [
    { id: 'cyberpunk', looks: [look('cyberpunk', 'street'), look('cyberpunk', 'pilot')] },
    { id: 'farm-life', looks: [look('farm-life', 'kimono'), look('farm-life', 'farm-work')] },
  ]
  const path = (world: string, outfit: string) => [
    { url: `/api/ranker/content/portraits/v1/face/art/universes/${world}/images/test-${outfit}.0123456789abcdef.webp` },
  ]
  const profiles = portraitCatalog(worlds, [])
  expect(profiles(entry)).toEqual(path('cyberpunk', 'pilot'))
  expect(profiles(entry, 'farm-life')).toEqual(path('farm-life', 'farm-work'))
  expect(portraitCatalog(worlds, [], null, 'original')(entry)).toEqual([])
  expect(profiles({ ...entry, sisterOutfit: 10102 })).toEqual([])
})

it('matches the current Quest base by identity for Umas and imported allies', () => {
  const file = (digit: string) => `quest-portraits/images/neutral.${digit.repeat(64)}.webp`
  const ally: Entry = { id: 'friend', identity: 'friend', name: entry.name, subtitle: 'Test ally', source: 'azurlane', face: null, art: null }
  const quest: QuestPortraitIndex = { schemaVersion: 1, kind: 'quest-ranker-portraits', portraits: [
    { identity: '101', path: file('a') }, { identity: 'friend', path: file('b') },
  ] }
  const legacy = [{ id: 'high-fantasy', looks: [look('high-fantasy', 'villager')] }]
  const profiles = portraitCatalog(legacy, [], quest, 'high-fantasy')
  expect(profiles(entry)).toEqual([{ url: `/api/ranker/content/${file('a')}` }])
  expect(profiles(ally)).toEqual([{ url: `/api/ranker/content/${file('b')}` }])
  expect(profiles({ ...entry, identity: 's10102' })).toEqual([])
  expect(portraitCatalog(legacy, [], null, 'high-fantasy')(entry)).toEqual([])
})

it('prefers canonical published bases over older feeds and leaves the original source available', () => {
  const path = 'uma-cyberpunk/uma/base-art/images/test-pilot.0123456789abcdef.png'
  const base: BaseArtPortraitIndex = { schemaVersion: 1, portraits: [
    { identity: '101', world: 'uma-cyberpunk', path },
  ] }
  const worlds = [{ id: 'cyberpunk', looks: [look('cyberpunk', 'pilot')] }]
  const profiles = portraitCatalog(worlds, [], null, 'cyberpunk', base)
  expect(profiles(entry)[0]).toEqual({
    url: '/api/ranker/content/portraits/v1/face/character-art/uma-cyberpunk/uma/base-art/images/test-pilot-png.0123456789abcdef.webp',
  })
  expect(profiles(entry, 'original')).toEqual([])
  expect(profiles({ ...entry, identity: 's10102', sisterOutfit: 10102 })).toEqual([])
})
