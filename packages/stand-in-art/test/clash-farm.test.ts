import { expect, it } from 'vitest'
import { clashesOf, fixture, hersIn } from './clash.js'

it('draws every foe farm fights in every clash pose', () => {
  expect(clashesOf('farm')).toBe(fixture('farm').length * 4)
})
it('draws her in every clash pose in farm', () => hersIn('farm', ['her-one', 'her-two', 'her-three', 'anyone']))
