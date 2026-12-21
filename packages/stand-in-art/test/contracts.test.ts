import { expect, it } from 'vitest'
import * as engine from '../../engine/src/index.js'
import { ART_KINDS, GAMES, LOOKS, MOODS } from '../src/ids.js'

it('uses the engine’s own names for games, kinds, looks and moods', () => {
  expect([GAMES, ART_KINDS, LOOKS, MOODS]).toEqual([engine.GAMES, engine.ART_KINDS, engine.LOOKS, engine.MOODS])
})
