import type { Game } from '@luismlorenzana/uma-engine'
import { expect, it } from 'vitest'
import { PLAYERS, simulate } from './sim.js'

const median = (list: number[]) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)]!

/** Thirty-six players a game, sixty days each. A file a game, so they run side by side. */
export const checkPlayers = (game: Game, dating: [soonest: number, latest: number]) => {
  for (const style of PLAYERS) it(`${style}: never stuck, never the same talk twice running`, () => {
    const runs = Array.from({ length: 6 }, (_, seed) => simulate(game, style, seed + 1, 60).told)
    for (const told of runs) {
      expect(told.stuck).toEqual([])
      expect(told.repeats).toBe(0)
      expect(told.threads[0]).toBe(1)
      expect(Math.max(...told.threads)).toBeLessThanOrEqual(4)
      // One big outing every three days never empties the five of anyone who's about. Sleeping through most days does.
      // Over 24 players each, the lowest is about 18, in somebody who never stays the night.
      if (style !== 'quiet') expect(median(told.bar.slice(3))).toBeGreaterThan(15)
    }
    if (style === 'quiet') return
    // And most players keep her well up: past her second perk, whatever they're like.
    expect(median(runs.map((r) => median(r.bar.slice(3))))).toBeGreaterThan(35)
    const day = median(runs.map((r) => r.tierDay.dating ?? 999))
    expect(day, `Dating on day ${day}`).toBeGreaterThanOrEqual(dating[0])
    expect(day, `Dating on day ${day}`).toBeLessThanOrEqual(dating[1])
  })
}
