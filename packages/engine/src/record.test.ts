import { describe, expect, it } from 'vitest'
import { ENDING, fillSides, GAMES, isWhole, joinRecords, litSides, readRecord, readSides, SIDES, TRUE_ENDING, trueEnding, unlitRecord, type SharedRecord, type StoryState } from './index.js'

const at = (n: number) => `2027-01-0${n}T10:00:00.000Z`
const whole = (): SharedRecord => GAMES.reduce((r, game) => fillSides(r, game, { heart: 1, deed: 1 }, at(1)), unlitRecord())
const story = (...scenes: string[]) => ({ played: scenes.map((scene) => ({ scene })), facts: {} }) as unknown as StoryState

describe('the record the three games share', () => {
  it('only ever fills up, and a side that has lit stays lit', () => {
    const half = fillSides(unlitRecord(), 'farm', { heart: 0.5 }, at(1)), lit = fillSides(half, 'farm', { heart: 1, deed: 0.2 }, at(2))
    expect(half.sides.farm).toEqual({ heart: { progress: 0.5 }, deed: { progress: 0 } })
    expect(lit.sides.farm).toEqual({ heart: { progress: 1, lit: at(2) }, deed: { progress: 0.2 } })
    // A new game starts from nothing, and takes nothing away. The same record comes back, so nobody writes it for nothing.
    expect(fillSides(lit, 'farm', { heart: 0, deed: 0.1 }, at(3))).toBe(lit)
    expect(fillSides(lit, 'farm', { heart: 1 }, at(3))).toBe(lit)
    // One game never touches another's.
    expect(fillSides(lit, 'quest', { deed: 1 }, at(3)).sides.farm).toBe(lit.sides.farm)
  })
  it('means the same however late, often or out of order the reports come', () => {
    const reports = [['farm', { heart: 0.4 }], ['quest', { deed: 1 }], ['farm', { heart: 0.9, deed: 0.1 }], ['quest', { heart: 0.3 }]] as const
    const after = (order: typeof reports[number][]) => order.reduce((r, [game, said]) => fillSides(r, game, said, at(1)), unlitRecord())
    const once = after([...reports])
    expect(after([...reports].reverse())).toEqual(once); expect(after([...reports, ...reports])).toEqual(once)
    expect(joinRecords(after(reports.slice(0, 2) as never), after(reports.slice(2) as never))).toEqual(once)
  })
  it('keeps the first time a side lit when two devices say so', () => {
    const early = fillSides(unlitRecord(), 'cyberpunk', { deed: 1 }, at(1)), late = fillSides(unlitRecord(), 'cyberpunk', { deed: 1 }, at(4))
    expect(joinRecords(late, early).sides.cyberpunk.deed.lit).toBe(at(1))
  })
  it('takes a report of its own two sides and nothing else', () => {
    expect(readSides({ heart: 0.5 })).toEqual({ heart: 0.5 }); expect(readSides({ heart: 0, deed: 1 })).toEqual({ heart: 0, deed: 1 })
    for (const wrong of [null, [], {}, 'x', { heart: 2 }, { heart: -0.1 }, { heart: '1' }, { heart: Number.NaN }, { soul: 1 }, { heart: 1, more: 0 }]) expect(readSides(wrong)).toBeNull()
  })
  it('opens what was kept, and what it can’t read is unlit with nothing else lost', () => {
    expect(readRecord(JSON.parse(JSON.stringify(whole())))).toEqual(whole())
    expect(readRecord(null)).toEqual(unlitRecord())
    expect(readRecord({ sides: { farm: { heart: { progress: 1, lit: 'soon' }, deed: { progress: 9 } }, quest: { deed: { progress: 0.5, lit: at(1) } } } }).sides).toMatchObject({ farm: { heart: { progress: 1 }, deed: { progress: 0 } }, quest: { heart: { progress: 0 }, deed: { progress: 0.5 } } })
  })
  it('opens the true ending after the game’s own, and only when all six are lit', () => {
    expect([litSides(whole()), isWhole(whole())]).toEqual([6, true])
    expect(trueEnding(whole(), story(ENDING))).toBe('open')
    expect(trueEnding(whole(), story())).toBe('waits'); expect(trueEnding(whole(), undefined)).toBe('waits')
    expect(trueEnding(whole(), story(ENDING, TRUE_ENDING))).toBe('seen')
    for (const game of GAMES) for (const side of SIDES) {
      const five = whole()
      five.sides[game] = { ...five.sides[game], [side]: { progress: 0.99 } }
      expect(trueEnding(five, story(ENDING)), `${game} ${side}`).toBe('waits')
    }
  })
})
