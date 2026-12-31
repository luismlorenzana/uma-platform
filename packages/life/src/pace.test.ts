// One relationship pace (docs/ecosystem/pillars.md, B2): the band as data, and the check each game's tests run on its tuneLife numbers.
import { describe, expect, it } from 'vitest'
import { barBand, fillsInBand, outingDay, PACE_BAND, PACE_FILLS, paceInBand, TUNINGS, DEFAULT_TUNING, tuneLife, type TuningOverrides } from './index.js'

/** What Quest and Cyberpunk passed to tuneLife on 31 December, when the owner set the band. */
const QUEST_31_DECEMBER: TuningOverrides = { bar: { talk: 5, hand: 5, eat: 10, outing: 10, introduce: 5, road: 5, lands: 5, supper: 10, out: 10, festival: 15, birthday: 15, notTonight: 5 } }
const CYBERPUNK_31_DECEMBER: TuningOverrides = { bar: { talk: 5, eat: 10, supper: 15, hand: 15, outing: 30 } }
const FARM_31_DECEMBER: TuningOverrides = { bar: { eat: 25, supper: 30, festival: 30 } }

describe('one relationship pace', () => {
  it('is the owner’s band, and any two fills inside it are within a third of each other', () => {
    expect(PACE_BAND.tiers.devoted).toEqual({ friend: [2, 3], trusted: [8, 10], dating: [10, 12], 'true-love': [15, 17] })
    expect(PACE_BAND.tiers.social).toEqual({ friend: [2, 3], trusted: [10, 13], dating: [13, 17], 'true-love': [22, 26] })
    expect(PACE_BAND.bars).toEqual({ week: [35, 45], weekAfter: 7, ceiling: 60, ceilingAfter: 3 })
    for (const fill of PACE_FILLS) {
      const [low, high] = PACE_BAND.fills[fill]
      expect(low * 3, fill).toBeGreaterThanOrEqual(high * 2)
      expect(DEFAULT_TUNING.bar[fill], fill).toBeGreaterThanOrEqual(low); expect(DEFAULT_TUNING.bar[fill], fill).toBeLessThanOrEqual(high)
    }
    // What Uma Design draws behind her five's line: nothing on the first outing, the ceiling in the first week, then the band.
    expect([3, 6, 9].map((day) => barBand(day))).toEqual([null, [0, 60], [35, 45]])
    expect([0, 1, 2].map((i) => outingDay(i))).toEqual([3, 6, 9])
  })
  it('passes on the shared table and on the Farm’s numbers, and leaves the tuning as it was', () => {
    const before = TUNINGS.farm
    expect(paceInBand({}, 'farm')).toEqual([])
    expect(paceInBand(FARM_31_DECEMBER, 'farm')).toEqual([])
    expect(TUNINGS.farm).toEqual(before)
    tuneLife('farm', FARM_31_DECEMBER)
    paceInBand(QUEST_31_DECEMBER, 'farm')
    expect(TUNINGS.farm.bar.eat).toBe(25)
    tuneLife('farm')
  }, 60_000)
  it('fails on Quest’s numbers of 31 December, naming its fills at half the others’ and its five’s bar', () => {
    const misses = paceInBand(QUEST_31_DECEMBER, 'quest')
    expect(misses.map((m) => m.measure)).toEqual(['fill.talk', 'fill.eat', 'fill.festival', 'bars.week'])
    expect(misses[0]).toEqual({ measure: 'fill.talk', value: 5, band: [9, 13], line: 'A talk fills 5, where the band is 9 to 13' })
    expect(misses[3]!.value).toBeLessThan(30)
  }, 60_000)
  it('fails on Cyberpunk’s numbers of 31 December, naming its fills and its first outings over 60', () => {
    const misses = paceInBand(CYBERPUNK_31_DECEMBER, 'cyberpunk')
    expect(misses.map((m) => m.measure)).toEqual(['fill.talk', 'fill.eat', 'bars.day-6', 'bars.day-9'])
    expect(misses.slice(2).map((m) => m.value)).toEqual([70, 90])
    expect(misses[2]!.line).toBe("Her five's bar before the big outing on day 6 is 70, where the band is 0 to 60")
  }, 60_000)
  it('checks the fills without playing a day', () => {
    expect(fillsInBand({})).toEqual([])
    expect(fillsInBand({ bar: { festival: 40 } }).map((m) => m.measure)).toEqual(['fill.festival'])
  })
})
