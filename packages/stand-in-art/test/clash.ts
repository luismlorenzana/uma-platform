// Shared: every foe a game fights, and her, in every pose uma-engine's clash player shows (pillars F5).
import { readFileSync } from 'node:fs'
import { expect } from 'vitest'
import { CLASH_POSES, standIn, type Game } from '../src/index.js'
import { FOES } from '../src/foes.js'
import { whole } from './every-slot.js'

/** The game's foe ids as read from its code, so the list can't fall behind it. */
export const fixture = (game: Game): string[] => (JSON.parse(readFileSync(new URL(`./fixtures/${game}-foes.json`, import.meta.url), 'utf8')) as { game: Game; foes: string[] }).foes

export function clashesOf(game: Game): number {
  const ids = fixture(game)
  expect([...FOES[game]].sort(), `${game}'s list is its fixture`).toEqual([...ids].sort())
  let drawn = 0
  for (const subject of ids) {
    const seen = CLASH_POSES.foe.map((look) => {
      const art = standIn({ game, kind: 'foe', subject, look }), at = `${game} foe ${subject} ${look}`
      expect(whole(art.url), at).toBe('png')
      expect([art.width, art.height, art.cutout, art.source], at).toEqual([512, 768, true, 'stand-in'])
      drawn++
      return art.url
    })
    // Each pose is its own picture: a blow, a flinch, a break and a fall never look the same.
    expect(new Set(seen).size, `${game} ${subject}`).toBe(CLASH_POSES.foe.length)
  }
  return drawn
}

/** Her in each of the clash's poses, as the player asks: `combat/<pose>`, and `awakened/limit` for a Bloom. */
export function hersIn(game: Game, heroines: readonly string[]): void {
  for (const subject of heroines) {
    const seen = [...CLASH_POSES.battle.map((pose) => `combat/${pose}`), 'awakened/limit'].map((look) => {
      const art = standIn({ game, kind: 'battle', subject, look }), at = `${game} ${subject} ${look}`
      expect(whole(art.url), at).toBe('png')
      expect([art.width, art.height, art.cutout], at).toEqual([512, 768, true])
      return art.url
    })
    expect(new Set(seen).size, `${game} ${subject}`).toBe(seen.length)
  }
}
