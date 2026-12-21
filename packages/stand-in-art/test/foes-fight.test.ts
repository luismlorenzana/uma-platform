import { describe, expect, it } from 'vitest'
import { RANK_AND_FILE } from '../src/foes.js'
import { GAMES } from '../src/ids.js'
import { foeSet } from '../src/sprites/index.js'
import { print, sound } from './sound.js'

describe('foes in a fight', () => {
  it.each(GAMES)('fights with every state in %s', (game) => {
    for (const subject of ['arclight.outer.queen', 'nacre.inner.herald-2', 'virelai.outer.lieutenant-4', ...RANK_AND_FILE[game]]) {
      const b = foeSet({ game, subject })
      sound(b)
      for (const name of ['idle', 'attack', 'cast', 'guard', 'hurt', 'break', 'broken', 'down', 'phase', 'walk']) expect(b.set.actions[name]?.frames.length, `${subject} ${name}`).toBeGreaterThan(0)
      expect(print(b, 'idle')).not.toBe(print(b, 'broken'))
    }
  })
})
