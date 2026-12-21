import type { Game } from '@luismlorenzana/uma-engine'

/** A day is two parts of two visits each, then one evening (LF1). Each game has its own words for them. */
export const PARTS = ['first', 'second', 'evening'] as const
export type DayPart = (typeof PARTS)[number]
export const VISITS_A_PART = 2

export const SEASONS_A_YEAR = 4
export const DAYS_A_SEASON = 30

export interface Calendar {
  seasons: readonly [string, string, string, string]
  parts: Readonly<Record<DayPart, string>>
  /** Days in a week: each game keeps its own length (LF5). */
  week: number
}

/** Three calendars, one shape: four seasons of thirty days (UC33). */
export const CALENDARS: Readonly<Record<Game, Calendar>> = {
  farm: { seasons: ['Spring', 'Summer', 'Autumn', 'Winter'], parts: { first: 'Morning', second: 'Afternoon', evening: 'Evening' }, week: 7 },
  quest: { seasons: ['Greenwake', 'Highsun', 'Goldfall', 'Deepfrost'], parts: { first: 'Dawnbell', second: 'Highbell', evening: 'Starbell' }, week: 6 },
  cyberpunk: { seasons: ['Keel', 'Signal', 'Longlight', 'Farwake'], parts: { first: 'Duty watch', second: 'Free watch', evening: 'Night' }, week: 7 },
}

/** A day of the save as the player reads it. Everything counts from 1, except `season` and `weekday`, which index a list. */
export interface CalendarDate { year: number; season: number; day: number; week: number; weekday: number }

/** Day 1 is the first day of the first season of year 1. Weeks run on through the seasons. */
export function dateOf(game: Game, day: number): CalendarDate {
  if (!Number.isInteger(day) || day < 1) throw new RangeError(`Day ${day} isn't on the calendar`)
  const at = day - 1
  const yearLength = SEASONS_A_YEAR * DAYS_A_SEASON
  const week = CALENDARS[game].week
  return {
    year: Math.floor(at / yearLength) + 1,
    season: Math.floor((at % yearLength) / DAYS_A_SEASON),
    day: (at % DAYS_A_SEASON) + 1,
    week: Math.floor(at / week) + 1,
    weekday: at % week,
  }
}
