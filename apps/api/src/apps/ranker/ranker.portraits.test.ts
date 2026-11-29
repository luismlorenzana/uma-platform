import sharp from 'sharp'
import { describe, expect, it, vi } from 'vitest'
import { RankerPortraits, renderRankerPortrait } from './ranker.portraits'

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
    const portraits = new RankerPortraits({ art, master: other, ranker: other, 'enemy-art': other })
    const path = 'portraits/v1/face/art/universes/cyberpunk/images/test-look.0123456789abcdef.webp'
    const [first, second] = await Promise.all([portraits.read(path), portraits.read(path)])
    expect(first).toBe(second)
    expect(await portraits.read(path)).toBe(first)
    expect(art.read).toHaveBeenCalledExactlyOnceWith('universes/cyberpunk/images/test-look.0123456789abcdef.png')
    expect(await portraits.read('portraits/v1/face/ranker/canon.0123456789abcdef.webp')).toBeNull()
    expect(other.read).not.toHaveBeenCalled()
  })
})
