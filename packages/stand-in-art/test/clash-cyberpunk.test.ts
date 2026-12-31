import { expect, it } from 'vitest'
import { clashesOf, fixture, hersIn } from './clash.js'

it('draws every foe cyberpunk fights in every clash pose', () => {
  expect(clashesOf('cyberpunk')).toBe(fixture('cyberpunk').length * 4)
})
it('draws her in every clash pose in cyberpunk', () => hersIn('cyberpunk', ['her-one', 'her-two', 'her-three', 'anyone']))
