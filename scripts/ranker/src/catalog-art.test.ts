import { syntheticMasterData } from '@luismlorenzana/uma-data/testing'
import { describe, expect, it } from 'vitest'
import { artSources, outfitChibiUrl, outfitIconUrl, outfitPortraitUrl, outfitRenderUrl, scenarioIconUrl, supportCardArtUrl, supportCardIconUrl } from './catalog-art'

describe('art sources', () => {
  it('derives each family URL from the original ids', () => {
    const outfit = { id: 900101, characterId: 9001 }
    expect(outfitIconUrl(outfit)).toBe('https://gametora.com/images/umamusume/characters/thumb/chara_stand_9001_900101.png')
    expect(outfitPortraitUrl(outfit)).toBe('https://gametora.com/images/umamusume/characters/chara_stand_9001_900101.png')
    expect(supportCardIconUrl(99001)).toBe('https://gametora.com/images/umamusume/supports/support_card_s_99001.png')
    expect(supportCardArtUrl(99001)).toBe('https://media.gametora.com/umamusume/supports/full/99001.png')
    expect(outfitChibiUrl(900101, 'a')).toBe('https://media.gametora.com/umamusume/characters/chibi/900101_0010.png')
    expect(outfitChibiUrl(900101, 'b')).toBe('https://media.gametora.com/umamusume/characters/chibi/900101_0011.png')
    expect(scenarioIconUrl(99)).toBe('https://media.gametora.com/umamusume/scenarios/hero/thumb/99.png')
    expect(outfitRenderUrl(900101)).toBe('https://media.gametora.com/umamusume/characters/render/trainee/idle/900101.png')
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
