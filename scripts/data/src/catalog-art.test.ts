import { syntheticMasterData } from '@luismlorenzana/uma-data/testing'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { artSources, outfitChibiUrl, outfitIconUrl, outfitPortraitUrl, outfitRenderUrl, scenarioIconUrl, supportCardArtUrl, supportCardIconUrl } from './catalog-art'

describe('art sources', () => {
  beforeEach(() => {
    vi.stubEnv('UMA_CATALOG_IMAGES_URL', 'https://images.example.test/catalog/')
    vi.stubEnv('UMA_CATALOG_MEDIA_URL', 'https://media.example.test/catalog')
  })
  afterEach(() => { vi.unstubAllEnvs() })

  it('derives each family URL from the original ids', () => {
    const outfit = { id: 900101, characterId: 9001 }
    expect(outfitIconUrl(outfit)).toBe('https://images.example.test/catalog/characters/thumb/chara_stand_9001_900101.png')
    expect(outfitPortraitUrl(outfit)).toBe('https://images.example.test/catalog/characters/chara_stand_9001_900101.png')
    expect(supportCardIconUrl(99001)).toBe('https://images.example.test/catalog/supports/support_card_s_99001.png')
    expect(supportCardArtUrl(99001)).toBe('https://media.example.test/catalog/supports/full/99001.png')
    expect(outfitChibiUrl(900101, 'a')).toBe('https://media.example.test/catalog/characters/chibi/900101_0010.png')
    expect(outfitChibiUrl(900101, 'b')).toBe('https://media.example.test/catalog/characters/chibi/900101_0011.png')
    expect(scenarioIconUrl(99)).toBe('https://media.example.test/catalog/scenarios/hero/thumb/99.png')
    expect(outfitRenderUrl(900101)).toBe('https://media.example.test/catalog/characters/render/trainee/idle/900101.png')
  })

  it('lists every skill icon once, Global icons included, and applies scenario overrides', () => {
    const data = syntheticMasterData()
    data.skills[0]!.globalIconId = 77
    const sources = artSources(data, new Map([[99, 'https://example.test/crest.png']]))
    expect(sources.skillIcons.map((source) => source.id)).toEqual(['77', '10001', '10002', '10005', '10006'])
    expect(sources.scenarioIcons).toEqual([{ id: '99', url: 'https://example.test/crest.png' }])
    expect(sources.outfitIcons).toEqual([{ id: '900101', url: outfitIconUrl({ id: 900101, characterId: 9001 }) }])
    expect(sources.supportCardArt).toEqual([{ id: '99001', url: supportCardArtUrl(99001) }])
    expect(sources.outfitRenders).toEqual([{ id: '900101', url: outfitRenderUrl(900101) }])
  })
})
