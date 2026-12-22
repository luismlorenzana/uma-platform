import { describe, expect, it } from 'vitest'
import { artSourceWorld, parseArtSourceLayout } from './art-source-layout.js'

const sha256 = 'b'.repeat(64)
const name = `look.${sha256.slice(0, 16)}.png`
const from = 'enemy-art/cyberpunk/images/' + name
const to = 'character-art/uma-cyberpunk/gen/base-art/images/' + name
const move = { from, to, sha256, bytes: 40 }
const layout = (moves: unknown[]) => ({ schemaVersion: 1, kind: 'uma-art-source-layout', world: 'uma-cyberpunk', moves })

describe('published character art relinking', () => {
  it('resolves the identical former enemy image through both Cyberpunk routes', () => {
    const resolved = parseArtSourceLayout(layout([move]), 'uma-cyberpunk')
    expect(resolved.from.get(from)).toEqual(move)
    expect(resolved.to.get(to)).toEqual(move)
    expect(artSourceWorld(from)).toBe('uma-cyberpunk')
  })

  it('still reads a copy in a retired role folder, until those are cleared (UC60)', () => {
    const old = { ...move, to: to.replace('/gen/', '/human/') }
    expect(parseArtSourceLayout(layout([old]), 'uma-cyberpunk').from.get(from)).toEqual(old)
  })

  it.each([
    { to: to.replace('uma-cyberpunk', 'uma-farm') },
    { to: to.replace('/gen/', '/private/') },
    { from: from.replace('/images/', '/private/images/') },
    { from: from.replace(name, 'private.' + name) },
    { to: to.replace(name, 'different' + name) },
    { sha256: 'c'.repeat(64) },
    { bytes: 0 },
  ])('rejects a change to approval, world, or permitted path (%j)', patch => {
    expect(() => parseArtSourceLayout(layout([{ ...move, ...patch }]), 'uma-cyberpunk')).toThrow()
  })

  it('rejects repeated source or destination keys', () => {
    expect(() => parseArtSourceLayout(layout([move, move]), 'uma-cyberpunk')).toThrow()
  })
})
