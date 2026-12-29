import { expect, it } from 'vitest'
import { DAYS_A_SEASON } from './calendar.js'
import { today } from './wardrobe.js'

it('follows the calendar, repeats after winter and ignores missing state', () => {
  expect(today(undefined, 'a')).toBeUndefined()
  expect([0, 1, 2, 3, 4].map(n => today({ day: 1 + n * DAYS_A_SEASON }, 'a')))
    .toEqual(['spring', 'summer', 'fall', 'winter', 'spring'])
})

it('changes just the participant, respects the selected card and clears at the end', () => {
  const evening = { as: 'date', with: ['a'], date: 2, stage: 'date' }
  const state = { day: 31, evening, cast: { a: { work: 'shop', dates: [
    { n: 1, place: 'shop' }, { n: 2, look: 'swimwear' }, { n: 3, kind: 'dance' },
  ] } } }
  expect(today(state, 'a')).toBe('swimwear')
  expect(today(state, 'b')).toBe('summer')
  evening.date = 1
  expect(today(state, 'a')).toBe('workwear')
  evening.date = 3
  expect(today(state, 'a')).toBe('outing')
  evening.stage = 'night'
  expect(today(state, 'a')).toBe('pajamas')
  evening.stage = 'done'
  expect(today(state, 'a')).toBe('summer')
})
