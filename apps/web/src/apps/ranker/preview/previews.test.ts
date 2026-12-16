import { expect, it } from 'vitest'
import type { Entry } from './model'
import { portraitCatalog, sortFranchiseCandidates, type BaseArtPortraitIndex, type QuestPortraitIndex } from './previews'

const entry: Entry = { id: '10101', identity: '101', characterId: 101, name: 'Fern Rider', subtitle: 'Base', source: 'uma', face: null, art: null }
const look = (world: string, outfit: string) => ({
  characterId: 101, outfit, path: `universes/${world}/images/test-${outfit}.0123456789abcdef.png`,
})

it('uses the published Farm base by default and switches to the Cyberpunk pilot', () => {
  const worlds = [
    { id: 'cyberpunk', looks: [look('cyberpunk', 'street'), look('cyberpunk', 'pilot')] },
    { id: 'farm-life', looks: [look('farm-life', 'kimono'), look('farm-life', 'farm-work')] },
  ]
  const path = (world: string, outfit: string) => [
    { url: `/api/ranker/content/portraits/v1/face/art/universes/${world}/images/test-${outfit}.0123456789abcdef.webp` },
  ]
  const profiles = portraitCatalog(worlds, [])
  expect(profiles(entry)).toEqual(path('farm-life', 'farm-work'))
  expect(profiles(entry, 'cyberpunk')).toEqual(path('cyberpunk', 'pilot'))
  const spring = 'farm-spring-portraits/images/spring.' + 'a'.repeat(64) + '.webp'
  const base: BaseArtPortraitIndex = { schemaVersion: 1, portraits: [{ identity: entry.identity, world: 'uma-farm', path: spring }] }
  expect(portraitCatalog(worlds, [], null, 'farm-life', base)(entry)[0]).toEqual({ url: '/api/ranker/content/' + spring })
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

it('puts published Farm profiles first in both crossover pools regardless of the portrait switcher', () => {
  const candidate = (id: string, name: string, source: Entry['source']): Entry => ({
    ...entry, id, identity: id, name, subtitle: '', source, face: 'assets/enemies/test-face.01234567.webp',
  })
  const azl = [candidate('azl-a', 'Aster', 'azurlane'), candidate('azl-z', 'Zinnia', 'azurlane'),
    candidate('azl-v', 'Violet', 'azurlane')]
  const hi3 = [candidate('hi3-a', 'Aster', 'hi3'), candidate('hi3-z', 'Zinnia', 'hi3')]
  const main = [candidate('gen-a', 'Aster', 'genshin'), candidate('gen-z', 'Zinnia', 'genshin')]
  const farm = (identity: string) => ({ identity, world: 'uma-farm', path: `uma-farm/human/base-art/images/${identity}.0123456789abcdef.webp` })
  const base: BaseArtPortraitIndex = { schemaVersion: 1, portraits: [
    farm('azl-z'), farm('azl-v'), farm('hi3-z'), farm('gen-z'),
    { identity: 'hi3-a', world: 'uma-quest', path: 'uma-quest/human/base-art/images/hi3-a.0123456789abcdef.webp' },
  ] }
  const profiles = portraitCatalog([], [], null, 'original', base)
  expect(sortFranchiseCandidates(azl, profiles).map(({ id }) => id)).toEqual(['azl-v', 'azl-z', 'azl-a'])
  expect(sortFranchiseCandidates(hi3, profiles).map(({ id }) => id)).toEqual(['hi3-z', 'hi3-a'])
  expect(sortFranchiseCandidates(main, profiles)).toEqual(main)
})
