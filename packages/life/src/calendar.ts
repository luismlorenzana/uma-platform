import type { Game } from '@luismlorenzana/uma-engine'

/** A day is two parts of visits, then one evening (LF1). Each game has its own words for them. */
export const PARTS = ['first', 'second', 'evening'] as const
export type DayPart = (typeof PARTS)[number]

export const SEASONS_A_YEAR = 4
export const DAYS_A_SEASON = 30
export const DAYS_A_YEAR = SEASONS_A_YEAR * DAYS_A_SEASON

export interface Festival {
  id: string
  name: string
  season: number
  day: number
  /** Its day is mine until the book's session names one. */
  standIn?: true
}
export interface Calendar {
  seasons: readonly [string, string, string, string]
  parts: Readonly<Record<DayPart, string>>
  /** The days of the week, by name. Each game keeps its own length (LF5). */
  weekdays: readonly string[]
  /** The weekday nobody works, if there is one. */
  rest?: number
  festivals: readonly Festival[]
}

/** Three calendars, one shape: four seasons of thirty days (UC33). */
export const CALENDARS: Readonly<Record<Game, Calendar>> = {
  farm: {
    seasons: ['Spring', 'Summer', 'Autumn', 'Winter'], parts: { first: 'Morning', second: 'Afternoon', evening: 'Evening' },
    weekdays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], rest: 6,
    festivals: [
      { id: 'glasshouse-parade', name: 'The Glasshouse Parade', season: 0, day: 7, standIn: true },
      { id: 'silverfloat-fair', name: 'The Silverfloat Fair', season: 1, day: 14, standIn: true },
      { id: 'lantern-night', name: 'Lantern night', season: 2, day: 21, standIn: true },
      { id: 'the-slide', name: 'The Slide', season: 3, day: 12, standIn: true },
    ],
  },
  quest: {
    seasons: ['Greenwake', 'Highsun', 'Goldfall', 'Deepfrost'], parts: { first: 'Dawnbell', second: 'Highbell', evening: 'Starbell' },
    weekdays: ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Rest'], rest: 5,
    festivals: [
      { id: 'crown-day', name: 'Crown Day', season: 0, day: 6, standIn: true },
      { id: 'tourney-of-five', name: 'The Tourney of Five', season: 1, day: 15 },
      { id: 'harvest-oath', name: 'The Harvest Oath', season: 2, day: 20 },
      { id: 'veilnight', name: 'Veilnight', season: 3, day: 30 },
    ],
  },
  cyberpunk: {
    seasons: ['Keel', 'Signal', 'Longlight', 'Farwake'], parts: { first: 'Duty watch', second: 'Free watch', evening: 'Night' },
    weekdays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    festivals: [
      { id: 'charter-day', name: 'The Charter Table', season: 0, day: 1 },
      { id: 'dead-air', name: 'Dead Air', season: 1, day: 16, standIn: true },
      { id: 'long-watch', name: 'The Long Watch', season: 2, day: 15, standIn: true },
      { id: 'last-light', name: 'Last Light', season: 3, day: 29, standIn: true },
    ],
  },
}

/** A day of the save as the player reads it. Everything counts from 1, except `season` and `weekday`, which index a list. */
export interface CalendarDate { year: number; season: number; day: number; week: number; weekday: number }

/** Day 1 is the first day of the first season of year 1. Weeks run on through the seasons. */
export function dateOf(game: Game, day: number): CalendarDate {
  if (!Number.isInteger(day) || day < 1) throw new RangeError(`Day ${day} isn't on the calendar`)
  const at = day - 1
  const week = CALENDARS[game].weekdays.length
  return {
    year: Math.floor(at / DAYS_A_YEAR) + 1,
    season: Math.floor((at % DAYS_A_YEAR) / DAYS_A_SEASON),
    day: (at % DAYS_A_SEASON) + 1,
    week: Math.floor(at / week) + 1,
    weekday: at % week,
  }
}
export function festivalOn(game: Game, day: number): Festival | undefined {
  const at = dateOf(game, day)
  return CALENDARS[game].festivals.find((f) => f.season === at.season && f.day === at.day)
}
/** Uma Cyberpunk puts in twice a week: shore leave in the free watch, and back by morning. Stand-in names. */
export const PORTS = ['Tidewell', 'Ninepenny', 'Saltlight', 'Farrow Dock', 'Long Quay'] as const
const PORT_DAYS: readonly number[] = [2, 5]
export function portOn(game: Game, day: number): string | undefined {
  const at = dateOf(game, day), n = PORT_DAYS.indexOf(at.weekday)
  return game !== 'cyberpunk' || n < 0 ? undefined : PORTS[(at.week * PORT_DAYS.length + n) % PORTS.length]
}
/** The next one from this day on, and how many days off it is. */
export function nextFestival(game: Game, day: number): { festival: Festival; inDays: number } {
  for (let n = 0; ; n++) { const festival = festivalOn(game, day + n); if (festival) return { festival, inDays: n } }
}
