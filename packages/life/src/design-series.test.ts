// Life's series for Uma Design (scripts/design-series.ts): each game played on the tuning its export gives, the shared table
// when it gives none, and the tuning put back afterwards.
import { describe, expect, it } from 'vitest'
import { series } from '../scripts/design-series.js'
import { DEFAULT_TUNING, TUNINGS } from './tuning.js'
import { PACE_BAND } from './pace.js'

describe('Life’s series for Uma Design', () => {
  it('plays each game on its own tuning, says which play the shared table, and leaves the tunings as they were', () => {
    const own = { ...DEFAULT_TUNING, bar: { ...DEFAULT_TUNING.bar, talk: 7 } }
    const out = series({ farm: null, quest: null, cyberpunk: own }, 24, 1)
    expect(out.games.farm.shared).toBe(true)
    expect(out.games.cyberpunk.shared).toBe(false)
    expect(out.games.cyberpunk.tuning.bar.talk).toBe(7)
    expect(out.games.quest.tuning.bar.talk).toBe(DEFAULT_TUNING.bar.talk)
    // The band all three play inside, for the charts to draw behind each game's line (pillars.md, B2).
    expect(out.band).toEqual(PACE_BAND)
    for (const game of ['farm', 'quest', 'cyberpunk'] as const) {
      expect(Object.keys(out.games[game].tiers)).toContain('devoted')
      expect(out.games[game].tiers.devoted.friend).toBeGreaterThan(0)
      expect(out.games[game].bars.length).toBeGreaterThan(0)
      expect(TUNINGS[game].bar.talk).toBe(DEFAULT_TUNING.bar.talk)
    }
  }, 120_000)
})
