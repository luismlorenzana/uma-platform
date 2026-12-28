import { expect, it } from 'vitest'
import { PIECES } from '../../../packages/stage/src/look/pieces.js'
import { parseKitRecipe } from './recipe.js'

it('takes both the existing list and a smaller, data-only kit', () => {
  expect(parseKitRecipe({ version: 1, id: 'kit-pack-village', pieces: PIECES }).pieces).toEqual(PIECES)
  const pieces = { nature: ['Tree_1', 'Shrub_2'] }
  expect(parseKitRecipe({ version: 1, id: 'forest', pieces }).pieces).toEqual(pieces)
})
it.each([
  { village: ['a'], nature: ['a'] }, { village: ['../outside'] }, { nature: ['file.gltf'] }, { nature: [''] },
  { extra: ['a'] }, {}, { nature: 'x' }, { village: ['a/b'] },
])('refuses unsafe, empty or ambiguous recipes: %j', pieces => {
  expect(() => parseKitRecipe({ version: 1, id: 'test', pieces })).toThrow()
})
it('never accepts a path as an output id', () => {
  expect(() => parseKitRecipe({ version: 1, id: '../other', pieces: PIECES })).toThrow()
})

it.each([['forest', 'kit-pack-forest'], ['day-2', 'kit-pack-day-2'], ['kit-pack-village', 'kit-pack-village']])('emits the v2 id for %s', (id, expected) => {
  const recipe = parseKitRecipe({ version: 1, id, pieces: { nature: ['Tree_1'] } })
  expect(recipe.id).toBe(id)
  expect(recipe.packId).toBe(expected)
})
it.each(['double--dash', 'trailing-'])('rejects a malformed pack slug before reading pieces: %s', id => {
  expect(() => parseKitRecipe({ version: 1, id, pieces: PIECES })).toThrow()
})
