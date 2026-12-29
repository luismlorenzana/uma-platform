import { expect, it, vi } from 'vitest'
import { artKey, type Art, type ArtLayer, type ArtSlot } from '../art.js'
import type { Files } from '../device/files.js'
import { artResolver } from '../resolver.js'
import { baseFor, dress, ready, validTile } from './portrait.js'

const speaker: ArtSlot = { kind: 'portrait', subject: 'one', mood: 'happy' }
const page = { width: 1056, height: 792, url: 'page', tile: { version: 1 as const, x: 268, y: 4, size: 256 } }
const layer: ArtLayer = {
  source: 'authored',
  find(key) {
    if (key === 'portrait/one/fall/-') return { url: 'outfit', width: 525, height: 700 }
    if (key === 'expression/one/-/happy' || key === 'expression/one/-/neutral') return page
    return undefined
  },
}

it('keeps directions and separates calendar, actor and mood', () => {
  const resolver = artResolver([layer])
  const fall = dress(speaker, 'fall')
  expect(baseFor(resolver, fall)).toMatchObject({ url: 'outfit', emote: { url: 'page', key: 'expression/one/-/happy' } })
  expect(baseFor(resolver, { ...fall, mood: 'sad' }).emote).toBeUndefined()
  expect(baseFor(resolver, { ...fall, mood: 'neutral' }).emote).toBeUndefined()
  expect(baseFor(resolver, { ...fall, subject: 'two' }).emote).toBeUndefined()
  expect(dress({ ...speaker, look: 'combat' }, 'winter').look).toBe('combat')
  expect(dress({ kind: 'place', subject: 'town' }, 'winter').look).toBeUndefined()
  expect(validTile({ ...page, tile: { ...page.tile, x: page.width - 1 } })).toBe(false)
  expect(validTile({ ...page, tile: { ...page.tile, y: 0.5 } })).toBe(false)
})

it('coalesces signed image requests per game and releases a failed request for retry', async () => {
  const picture = vi.fn().mockRejectedValueOnce(Error('offline')).mockResolvedValue('blob:test')
  const files = { picture } as unknown as Files
  const art: Art = { ...page, signed: true, source: 'authored', key: artKey(speaker) }
  const first = ready(files, art)
  expect(ready(files, { ...art, key: 'another-mood' })).toBe(first)
  await expect(first).rejects.toThrow('offline')
  vi.stubGlobal('Image', class { decode() { return Promise.resolve() } })
  try {
    await expect(ready(files, art)).resolves.toBe('blob:test')
    expect(picture).toHaveBeenCalledTimes(2)
  } finally { vi.unstubAllGlobals() }
})
