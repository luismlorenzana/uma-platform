// Shared: every foe of a game, the 90's three ranks and all its rank and file, has every state a fight asks for.
import { expect } from 'vitest'
import { RANK_AND_FILE } from '../src/foes.js'
import type { Game } from '../src/ids.js'
import { foeSet } from '../src/sprites/index.js'
import { print, sound } from './sound.js'

export function fightsWithEveryState(game: Game): void {
  for (const subject of ['arclight.outer.queen', 'nacre.inner.herald-2', 'virelai.outer.lieutenant-4', ...RANK_AND_FILE[game]]) {
    const b = foeSet({ game, subject })
    sound(b)
    for (const name of ['idle', 'attack', 'cast', 'guard', 'hurt', 'break', 'broken', 'down', 'phase', 'walk', 'windup', 'leave']) expect(b.set.actions[name]?.frames.length, `${subject} ${name}`).toBeGreaterThan(0)
    // A lift is only ever attacked.
    for (const name of subject.endsWith('lift') ? ['broken', 'windup'] : ['broken', 'windup', 'attack']) expect(print(b, name, name === 'attack' ? 3 : 0), `${subject} ${name}`).not.toBe(print(b, 'idle'))
  }
}
