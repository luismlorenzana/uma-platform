import { expect, it } from 'vitest'
import { compareSourceRarity, parseSourceRarities } from './source-rarity.js'

it('preserves original rarity labels and puts unverified entries last', () => {
  const rarities = parseSourceRarities({ schemaVersion: 1, rarities: { 'test-a': 'R', 'test-b': 'SSR', 'test-c': 'SR' } })
  const ids = ['test-d', 'test-a', 'test-c', 'test-b']
  expect(ids.sort((a, b) => compareSourceRarity(rarities.get(a), rarities.get(b)))).toEqual(['test-b', 'test-c', 'test-a', 'test-d'])
  expect(compareSourceRarity('6★', '5★')).toBeLessThan(0)
  expect(compareSourceRarity('A-rank', 'S-rank')).toBeGreaterThan(0)
  expect(() => parseSourceRarities({ schemaVersion: 1, rarities: { 'test-a': 'T1' } })).toThrow()
})
