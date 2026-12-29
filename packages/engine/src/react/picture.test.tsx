// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, it, vi } from 'vitest'
import type { ArtLayer, Mood } from '../art.js'
import { artResolver } from '../resolver.js'
import { Picture } from './picture.js'

const game = vi.hoisted(() => ({ current: {} }))
vi.mock('./context.js', () => ({ useGame: () => game.current }))

it('keeps the signed outfit and the same clipped page mounted across dialogue lines', async () => {
  const layer: ArtLayer = {
    source: 'authored',
    find(key) {
      if (key === 'portrait/one/summer/-') return { url: 'base', width: 525, height: 700, signed: true,
        profile: { x: 0.25, y: 0.125, size: 0.5 } }
      if (key === 'expression/one/-/happy' || key === 'expression/one/-/angry') return {
        url: 'sheet', width: 1056, height: 792, signed: true,
        tile: { version: 1, x: key.endsWith('/happy') ? 268 : 4, y: 4, size: 256 },
      }
      return undefined
    },
  }
  const picture = vi.fn(async (path: string) => 'blob:' + path)
  game.current = { files: { picture }, art: artResolver([layer]), config: { extensions: [
    { id: 'life', wardrobe: () => 'summer' },
  ] } }
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('Image', class { decode() { return Promise.resolve() } })
  const host = document.createElement('div')
  const root = createRoot(host)
  const say = (mood: Mood) => act(async () => {
    root.render(<Picture profile slot={{ subject: 'one', kind: 'portrait', mood }} />)
  })
  try {
    await say('neutral')
    expect(picture.mock.calls).toEqual([['base']])
    const body = host.querySelector('img')!
    expect(body.style.width).toBe('200%')
    await say('happy')
    const tile = host.querySelector<HTMLImageElement>('.ue-face-cell img')!
    expect(tile.style.left).toBe('-104.6875%')
    await say('angry')
    expect(host.querySelector('.ue-face-cell img')).toBe(tile)
    expect(tile.style.left).toBe('-1.5625%')
    expect(host.querySelector('img')).toBe(body)
    expect(picture.mock.calls).toEqual([['base'], ['sheet']])
    await say('sad')
    expect(host.querySelector('.ue-face-cell')).toBeNull()
    expect(host.querySelector('img')).toBe(body)
  } finally {
    await act(async () => root.unmount())
    vi.unstubAllGlobals()
  }
})
