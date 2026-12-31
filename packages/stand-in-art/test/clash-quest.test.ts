import { expect, it } from 'vitest'
import { clashesOf, fixture, hersIn } from './clash.js'

it('draws every foe quest fights in every clash pose', () => {
  expect(clashesOf('quest')).toBe(fixture('quest').length * 4)
})
it('draws her in every clash pose in quest', () => hersIn('quest', ['her-one', 'her-two', 'her-three', 'anyone']))
