import sharp from 'sharp'
import { safePackPath } from '@luismlorenzana/uma-server/content'
import { describe, expect, it, vi } from 'vitest'
import { PORTRAIT_PACK_ALLOW, RankerPortraits, renderRankerPortrait } from './ranker.portraits'
import { RankerPortraitCatalog } from './ranker.portrait-catalog'

describe('Ranker portraits', () => {
  it('crops a full outfit to its top center without enlarging the source', async () => {
    const outfit = await sharp({ create: { width: 1024, height: 1536, channels: 3, background: '#111111' } })
      .composite([{ input: { create: { width: 420, height: 420, channels: 3, background: '#eeeeee' } }, top: 0, left: 302 }])
      .png().toBuffer()
    const cropped = sharp(await renderRankerPortrait(outfit, true))
    expect(await cropped.metadata()).toMatchObject({ format: 'webp', width: 379, height: 379 })
    expect((await cropped.stats()).channels[0]?.mean).toBeGreaterThan(230)
    const small = await sharp({ create: { width: 192, height: 192, channels: 3, background: '#eeeeee' } }).png().toBuffer()
    expect(await sharp(await renderRankerPortrait(small, false)).metadata()).toMatchObject({ width: 192, height: 192 })
  })

  it('deduplicates requests for the same derived image and rejects paths outside the art families', async () => {
    const raw = await sharp({ create: { width: 128, height: 192, channels: 3, background: '#224422' } }).png().toBuffer()
    const art = { read: vi.fn(async (_path: string) => raw) }
    const other = { read: vi.fn(async (_path: string) => null) }
    const portraits = new RankerPortraits({ art, master: other, ranker: other, 'enemy-art': other, 'character-art': art })
    const path = 'portraits/v1/face/art/universes/cyberpunk/images/test-look.0123456789abcdef.webp'
    const [first, second] = await Promise.all([portraits.read(path), portraits.read(path)])
    expect(first).toBe(second)
    expect(await portraits.read(path)).toBe(first)
    expect(art.read).toHaveBeenCalledExactlyOnceWith('universes/cyberpunk/images/test-look.0123456789abcdef.png')
    expect(await portraits.read('portraits/v1/face/ranker/canon.0123456789abcdef.webp')).toBeNull()
    expect(other.read).not.toHaveBeenCalled()
  })

  it('serves a face crop from canonical Base Art and excludes other album paths', async () => {
    const raw = await sharp({ create: { width: 144, height: 216, channels: 3, background: '#335544' } }).png().toBuffer()
    const base = { read: vi.fn(async (_path: string) => raw) }
    const missing = { read: async () => null }
    const portraits = new RankerPortraits({ 'character-art': base, art: missing, ranker: missing, master: missing, 'enemy-art': missing })
    const file = 'uma-quest/devil/base-art/images/test-neutral.0123456789abcdef.png'
    const url = 'portraits/v1/face/character-art/uma-quest/devil/base-art/images/test-neutral-png.0123456789abcdef.webp'
    expect(safePackPath(url, [PORTRAIT_PACK_ALLOW])).toEqual({ path: url, immutable: true })
    expect(await portraits.read(url.replace('base-art', 'splash-art'))).toBeNull()
    const image = await portraits.read(url)
    expect(base.read).toHaveBeenCalledExactlyOnceWith(file)
    expect(await sharp(image!).metadata()).toMatchObject({ format: 'webp', width: 53, height: 53 })
  })

  it('selects one world-appropriate Base Art image per stable actor identity', async () => {
    const sha256 = 'a'.repeat(64)
    const pathFor = (folder: string, name: string, extension = 'png') => `${folder}/images/${name}.${sha256.slice(0, 16)}.${extension}`
    const albums = new Map([
      ['uma-cyberpunk/uma/base-art', [['Ship operating', 'ship'], ['Evangelion-style pilot suit', 'pilot']]],
      ['uma-quest/devil/base-art', [['Battle outfit', 'battle'], ['Tiefling Villager', 'villager']]],
      ['uma-farm/uma/base-art', [['Festival', 'festival'], ['Farm Work', 'farm-work'], ['Spring (True Base)', 'spring']]],
    ])
    const source = { read: vi.fn(async (file: string) => {
      const folder = file.replace('/index.json', '')
      const album = albums.get(folder)
      if (!album) return null
      const assets = album.flatMap(([title, name]) => [
        { actorId: 'unit-1', title, path: pathFor(folder, name!, 'webp'), sha256 },
        { actorId: 'unit-1', title, path: pathFor(folder, name!), sha256 },
      ])
      return new TextEncoder().encode(JSON.stringify({ schemaVersion: 1, kind: 'uma-art-catalog', assets }))
    }) }
    const catalog = await new RankerPortraitCatalog(source).read()
    expect(JSON.parse(new TextDecoder().decode(catalog)).portraits).toEqual(expect.arrayContaining([
      { identity: 'unit-1', world: 'uma-cyberpunk', path: pathFor('uma-cyberpunk/uma/base-art', 'pilot') },
      { identity: 'unit-1', world: 'uma-quest', path: pathFor('uma-quest/devil/base-art', 'villager') },
      { identity: 'unit-1', world: 'uma-farm', path: pathFor('uma-farm/uma/base-art', 'spring') },
    ]))
    const path = 'farm-spring-portraits/images/spring.' + sha256 + '.webp'
    const pins = { read: async () => new TextEncoder().encode(JSON.stringify({ schemaVersion: 1,
      kind: 'farm-spring-ranker-portraits', portraits: [{ identity: 'unit-1', path }] })) }
    const current = await new RankerPortraitCatalog(source, pins).read()
    expect(JSON.parse(new TextDecoder().decode(current)).portraits.filter((portrait: { world: string }) => portrait.world === 'uma-farm'))
      .toEqual([{ identity: 'unit-1', world: 'uma-farm', path }])
  })
})
