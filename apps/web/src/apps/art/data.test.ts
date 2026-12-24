import type { ArtIndex } from '@luismlorenzana/uma-data'
import { describe, expect, it } from 'vitest'
import { byName, looksOf, type PortraitPiece, picturesOf, renderOf, tileOf, umaCount, type AlbumEntry, type Universe, type UniverseLook } from './data'

// Invented records only (copied from uma-quest's album/data.test.ts at 6c572e6, then extended).
const img = (path: string) => ({ path, width: 10, height: 10 })
const art = {
  atlases: {},
  images: {
    'outfit-portraits': { 900101: img('art/p.webp') },
    'outfit-faces': { 900101: img('art/f.webp') },
    'outfit-chibis': { '900101-a': img('art/a.webp'), '900101-b': img('art/b.webp') },
    'character-dresses': { '9001-summer': img('art/s.webp') },
    'character-faces': { 9001: img('art/cf.webp') },
    'outfit-renders': { 900101: { path: 'art/r.webp', width: 768, height: 1024 } },
  },
} as unknown as ArtIndex
const entry = (outfitId: number, over: Partial<AlbumEntry> = {}): AlbumEntry => ({
  outfitId, characterId: Math.floor(outfitId / 100), name: `Runner ${outfitId}`, title: 'Test', ...over,
})

describe('Character Art (CA1)', () => {
  it('shows a shared duo splash under both Farm identities and under no unrelated sister', () => {
    const shared: UniverseLook = { id: 'shared', character: 'Pilot One', characterId: 9001, kind: 'splash', category: 'duo-splash', outfit: 'duo', title: 'Together', path: 'shared.png', bytes: 24, sha256: 'ab'.repeat(32), width: 2, height: 1, approvedOn: null, publishedAt: null,
      duo: { id: 'pair-one', members: [
        { castId: '9001', character: 'Pilot One', characterId: 9001, role: 'character' },
        { castId: 's900102', character: 'Pilot Two', characterId: 9001, outfitId: 900102, role: 'character' },
      ] } }
    const world: Universe = { id: 'farm-life', title: 'Farm', style: null, revision: null, publishedAt: null, looks: [shared], portraits: null }
    expect(looksOf([world], 9001)[0]!.splash).toHaveLength(1)
    expect(looksOf([world], 9001, 900102)[0]!.splash).toHaveLength(1)
    expect(looksOf([world], 9001, 900103)).toEqual([])
  })
  it('lists every picture master data has for her, in order, and skips what it lacks', () => {
    expect(picturesOf(art, entry(900101)).map((p) => p.label)).toEqual(['Portrait', 'Face', 'Chibi A', 'Chibi B', 'Character face', 'Summer dress'])
    expect(picturesOf(null, entry(900101))).toEqual([])
  })
  it('finds her full-body render on its own, apart from the grid (P137)', () => {
    expect(renderOf(art, 900101)).toEqual({ label: 'Full body', path: 'art/r.webp', width: 768, height: 1024 })
    expect(renderOf(art, 900201)).toBeNull()
    expect(renderOf(null, 900101)).toBeNull()
  })
  it('tiles her face crop, else her portrait', () => {
    expect(tileOf(art, 900101)).toBe('art/f.webp')
    expect(tileOf(art, 900201)).toBeNull()
  })
  it('lists the album by name, then outfit', () => {
    const list = [entry(900301, { name: 'C' }), entry(900102, { name: 'A' }), entry(900201, { name: 'B' }), entry(900101, { name: 'A' })]
    expect([...list].sort(byName).map((e) => e.outfitId)).toEqual([900101, 900102, 900201, 900301])
  })
  it('counts two outfits of one Uma once', () => {
    expect(umaCount([entry(900101), entry(900102), entry(900201)])).toBe(2)
  })
})

describe('the universe looks (CA4)', () => {
  // Invented looks of invented riders; never a picture.
  const look = (id: string, character: string, characterId: number | null): UniverseLook => ({
    id, character, characterId, outfit: id, title: id, path: `universes/u/images/${id}.0123456789abcdef.png`, bytes: 10, sha256: '0'.repeat(64), width: 64, height: 96, approvedOn: null, publishedAt: null,
  })
  const universe = (id: string, looks: UniverseLook[]): Universe => ({ id, title: id, style: null, revision: 1, publishedAt: null, looks })
  const sky = universe('sky-city', [look('a-street', 'Rider One', 9001), look('b-street', 'Rider Two', 9002), look('a-pilot', 'Rider One', 9001), look('c-street', 'Stranger', null)])
  const road = universe('old-road', [look('b-villager', 'Rider Two', 9002)])

  it('finds a character’s looks in every universe that has one of hers, in the index’s order', () => {
    expect(looksOf([sky, road], 9001).map((g) => [g.universe.id, g.looks.map((l) => l.id)])).toEqual([['sky-city', ['a-street', 'a-pilot']]])
    expect(looksOf([sky, road], 9002).map((g) => g.universe.id)).toEqual(['sky-city', 'old-road'])
    expect(looksOf([sky, road], 9003)).toEqual([])
  })
  it('keeps her splash art apart from her looks (P175)', () => {
    const splashUniverse: Universe = { ...universe('farm', [look('a-spring', 'Rider One', 9001), { ...look('a-splash-meeting', 'Rider One', 9001), kind: 'splash' }]) }
    expect(looksOf([splashUniverse], 9001).map((g) => [g.looks.map((l) => l.id), g.splash.map((l) => l.id)])).toEqual([[['a-spring'], ['a-splash-meeting']]])
    const onlySplash: Universe = universe('beach', [{ ...look('a-splash-beach', 'Rider One', 9001), kind: 'splash' }])
    expect(looksOf([onlySplash], 9001).map((g) => [g.universe.id, g.looks.length, g.splash.length])).toEqual([['beach', 0, 1]])
    const additional: Universe = universe('farm-life', [
      { ...look('a-extra', 'Rider One', 9001), category: 'pajama-outfits' },
      { ...look('a-extra-scene', 'Rider One', 9001), kind: 'splash', category: 'pajama-splash' },
      { ...look('a-idle', 'Rider One', 9001), category: 'character-sprites' },
    ])
    const group = looksOf([additional], 9001)[0]!
    expect(group.looks[0]?.category).toBe('pajama-outfits')
    expect(group.splash[0]?.category).toBe('pajama-splash')
    expect(group.looks.find(look => look.id === 'a-idle')?.category).toBe('character-sprites')
  })
  it('gives her page her dialogue portrait pieces too, crops before faces, even in a universe with none of her looks', () => {
    const piece = (kind: 'crop' | 'face', id: string, characterId: number | null): PortraitPiece => ({
      kind, id, character: 'Rider', characterId, outfit: kind === 'crop' ? id : null, expression: kind === 'face' ? id : null, path: `universes/u/portraits/x/${id}.0123456789abcdef.png`, bytes: 1, sha256: '0'.repeat(64), width: 1, height: 1,
    })
    const farm: Universe = { ...universe('farm', []), portraits: { states: 6, approvedOn: null, publishedAt: null, pieces: [piece('face', 'happy', 9003), piece('crop', 'spring', 9003), piece('crop', 'spring-2', 9001)] } }
    expect(looksOf([sky, farm], 9003).map((g) => [g.universe.id, g.looks.length, g.pieces.map((p) => p.id)])).toEqual([['farm', 0, ['spring', 'happy']]])
    expect(looksOf([sky, farm], 9001).map((g) => [g.universe.id, g.looks.length, g.pieces.map((p) => p.id)])).toEqual([['sky-city', 2, []], ['farm', 0, ['spring-2']]])
  })
  it('gives her page her profile pictures (P180), hers only', () => {
    const profile = (id: string, characterId: number): PortraitPiece => ({
      kind: 'profile', id, character: 'Rider', characterId, outfit: id, expression: null, path: `universes/u/profiles/${id}.0123456789abcdef.webp`, bytes: 1, sha256: '0'.repeat(64), width: 192, height: 192,
    })
    const farm: Universe = { ...universe('farm', []), profiles: { size: 192, release: 'abcdef012345', publishedAt: null, pieces: [profile('spring', 9003), profile('winter', 9001)] } }
    expect(looksOf([farm], 9003).map((g) => [g.universe.id, g.profiles.map((p) => p.id)])).toEqual([['farm', ['spring']]])
    expect(looksOf([farm], 9002)).toEqual([])
  })
  it('shows each sister’s own art, excluding the original and other sisters in every art section', () => {
    const original = look('original-spring', 'Rider One', 9001)
    const sister = { ...look('sister-spring', 'Sister One', 9001), outfitId: 900102 }
    const other = { ...look('other-spring', 'Sister Two', 9001), outfitId: 900103 }
    const piece = (look: UniverseLook, kind: PortraitPiece['kind']): PortraitPiece => ({ ...look, kind, expression: kind === 'face' ? 'happy' : null })
    const farm: Universe = { ...universe('farm', [original, sister, other, { ...sister, id: 'sister-scene', kind: 'splash' }]),
      portraits: { states: 6, approvedOn: null, publishedAt: null, pieces: [original, sister, other].flatMap(l => [piece(l, 'crop'), piece(l, 'face')]) },
      profiles: { size: 192, release: null, publishedAt: null, pieces: [original, sister, other].map(l => piece(l, 'profile')) },
    }
    const hers = looksOf([farm], 9001, 900102)[0]!
    expect(hers.looks.map(l => l.id)).toEqual(['sister-spring'])
    expect(hers.splash.map(l => l.id)).toEqual(['sister-scene'])
    expect(hers.pieces.map(p => p.id)).toEqual(['sister-spring', 'sister-spring'])
    expect(hers.profiles.map(p => p.id)).toEqual(['sister-spring'])
    expect(looksOf([farm], 9001)[0]!.looks.map(l => l.id)).toEqual(['original-spring'])
    expect(looksOf([farm], 9001, 900103)[0]!.looks.map(l => l.id)).toEqual(['other-spring'])
    expect(looksOf([farm], 9001, 900104)).toEqual([])
  })
})
