import { isId, type Game, type Library } from '@luismlorenzana/uma-engine'

/** A day is two parts of visits, then one evening. Each game has its own words for them. */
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
  /** One of the smaller ones: a whole day too, and nobody has a scene for it. */
  small?: true
}
/** What a festival has: seven stalls, and the one thing everybody does at dusk. `{her}` is who you're with, `{met}` is who you ran into
 * by yourself, and `{a}` and `{b}` in a pick are two women who are there. */
export interface Fairground {
  stalls: readonly (readonly [name: string, together: string, alone: string])[]
  dusk: { go: string; line: string; ask: string; picks: readonly string[]; then: string }
}
/** The year labels and the starting count. The game records the save day when a second count begins. */
export interface CalendarYears {
  before: string
  /** The second label, empty for a calendar with one named count. */
  after: string
  /** The first named year is one plus this offset. */
  offset?: number
  afterWhen?: string
  /** An elapsed count is shown beside the plain year. A prefix goes immediately before the number. */
  format?: 'since' | 'prefix'
}
declare module '@luismlorenzana/uma-engine' {
  // One in a pack: `calendar/year`. And one for each festival that has its own fair: `fair/<festival>`.
  interface PieceKinds { calendar: Calendar; fair: Fairground }
}
/** A game's year, as its pack names it. */
export interface Calendar {
  seasons: readonly [string, string, string, string]
  parts: Readonly<Record<DayPart, string>>
  /** The days of the week, by name. Each game keeps its own length. */
  weekdays: readonly string[]
  /** The weekday nobody works, if there is one. */
  rest?: number
  festivals: readonly Festival[]
  years?: CalendarYears
  /** Uma Cyberpunk: where the ship puts in, in turn. */
  ports?: readonly string[]
}

const PLAIN_PORTS = ['The first port', 'The second port', 'The third port']
/** Three calendars, one shape: four seasons of thirty days. In plain words, until a pack says what each game calls them. */
const PLAIN: Readonly<Record<Game, Calendar>> = {
  farm: {
    seasons: ['Spring', 'Summer', 'Autumn', 'Winter'], parts: { first: 'Morning', second: 'Afternoon', evening: 'Evening' },
    weekdays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], rest: 6,
    festivals: [
      { id: 'glasshouse-parade', name: 'The spring festival', season: 0, day: 22 }, { id: 'silverfloat-fair', name: 'The summer festival', season: 1, day: 13 },
      { id: 'bright-basket-cup', name: 'The autumn festival', season: 2, day: 24 }, { id: 'lantern-night', name: 'The winter festival', season: 3, day: 19 },
    ],
  },
  quest: {
    seasons: ['Spring', 'Summer', 'Autumn', 'Winter'], parts: { first: 'Morning', second: 'Afternoon', evening: 'Evening' },
    weekdays: ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Rest'], rest: 5,
    festivals: [
      { id: 'crown-day', name: 'The spring festival', season: 0, day: 12 }, { id: 'tourney-of-five', name: 'The summer festival', season: 1, day: 15 },
      { id: 'harvest-oath', name: 'The autumn festival', season: 2, day: 20 }, { id: 'veilnight', name: 'The winter festival', season: 3, day: 30 },
    ],
  },
  cyberpunk: {
    seasons: ['First season', 'Second season', 'Third season', 'Fourth season'], parts: { first: 'Duty watch', second: 'Free watch', evening: 'Night' },
    weekdays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    festivals: [
      { id: 'charter-day', name: 'The first festival', season: 0, day: 1 }, { id: 'open-channel', name: 'The second festival', season: 1, day: 16 },
      { id: 'long-watch', name: 'The third festival', season: 2, day: 15 }, { id: 'engines-down', name: 'The fourth festival', season: 3, day: 29 },
    ],
  },
}
const years: Record<Game, Calendar> = { ...PLAIN }
/** A game's calendar. A page plays one game on one pack, so it's settled once, before anything plays. */
export const calendarOf = (game: Game): Calendar => years[game]
export const CALENDAR_PIECE = 'calendar/year'

/** Whether a festival has a name, an id and a day of the year. */
export const onADay = (f: Festival): boolean => isId(f.id) && typeof f.name === 'string' && !!f.name.trim() && Number.isInteger(f.season) && f.season >= 0 && f.season < SEASONS_A_YEAR && Number.isInteger(f.day) && f.day > 0 && f.day <= DAYS_A_SEASON

function validYears(years: CalendarYears | undefined): boolean {
  return years === undefined || (
    typeof years?.before === 'string' && !!years.before.trim() && typeof years.after === 'string' &&
    (years.offset === undefined || (Number.isSafeInteger(years.offset) && years.offset >= 0)) &&
    (years.afterWhen === undefined || (typeof years.afterWhen === 'string' && !!years.afterWhen.trim() && !!years.after.trim())) &&
    (years.format === undefined || years.format === 'since' || years.format === 'prefix')
  )
}

/** What's wrong with a pack's calendar. A week of another length would move every day in a save. */
export function calendarProblems(game: Game, year: Calendar): string[] {
  const plain = PLAIN[game], said = (list: unknown, count: number) => Array.isArray(list) && list.length === count && list.every((name) => typeof name === 'string' && !!name.trim())
  return [
    ...(said(year?.seasons, SEASONS_A_YEAR) ? [] : ['needs four seasons']), ...(said(year?.weekdays, plain.weekdays.length) ? [] : [`needs ${plain.weekdays.length} days in a week`]),
    ...(PARTS.every((part) => typeof year?.parts?.[part] === 'string') ? [] : ['needs a name for each part of the day']), ...(year?.rest === plain.rest ? [] : ['has another day of rest']),
    ...(year?.ports === undefined || said(year.ports, year.ports.length) ? [] : ['has a port with no name']),
    ...(validYears(year?.years) ? [] : ['has an invalid year count']),
    ...(Array.isArray(year?.festivals) && year.festivals.length > 0 && year.festivals.every(onADay) ? [] : ['has a festival on no day']),
    ...(Array.isArray(year?.festivals) && new Set(year.festivals.map((f) => f.season * DAYS_A_SEASON + f.day)).size < year.festivals.length ? ['has two festivals on one day'] : []),
  ]
}
/** Takes a game's calendar from its pack, or its plain one back when the pack has none that fits. */
export function keepCalendar(game: Game, year?: Calendar): void {
  years[game] = year && !calendarProblems(game, year).length ? year : PLAIN[game]
}
export async function readCalendar(game: Game, library: Library): Promise<void> {
  keepCalendar(game, (await library.find(CALENDAR_PIECE, 'calendar'))?.data)
}

/** A day of the save as the player reads it. Everything counts from 1, except `season` and `weekday`, which index a list. */
export interface CalendarDate { year: number; season: number; day: number; week: number; weekday: number }

/** Day 1 is the first day of the first season of year 1. Weeks run on through the seasons. */
export function dateOf(game: Game, day: number): CalendarDate {
  if (!Number.isInteger(day) || day < 1) throw new RangeError(`Day ${day} isn't on the calendar`)
  const at = day - 1
  const week = years[game].weekdays.length
  return {
    year: Math.floor(at / DAYS_A_YEAR) + 1,
    season: Math.floor((at % DAYS_A_YEAR) / DAYS_A_SEASON),
    day: (at % DAYS_A_SEASON) + 1,
    week: Math.floor(at / week) + 1,
    weekday: at % week,
  }
}
/** The year as the pack names it. A story change starts year one on its saved day. */
export function calendarYearLabel(game: Game, day: number, changedOn?: number): string {
  const { year } = dateOf(game, day), count = calendarOf(game).years
  if (!count) return `Year ${year}`
  if (count.after && changedOn !== undefined && Number.isSafeInteger(changedOn) && changedOn > 0 && day >= changedOn) {
    return `${count.after} · ${1 + Math.floor((day - changedOn) / DAYS_A_YEAR)}`
  }
  const namedYear = year + (count.offset ?? 0)
  if (count.format === 'since') return `Year ${year} · ${namedYear} ${namedYear === 1 ? 'year' : 'years'} since ${count.before}`
  if (count.format === 'prefix') return `${count.before} ${namedYear}`
  return `${count.before} · ${namedYear}`
}
/** The festival on a day of the save. `kept` is the days this save has come to keep (`LifeState.days`). */
export function festivalOn(game: Game, day: number, kept: readonly Festival[] = []): Festival | undefined {
  const at = dateOf(game, day), here = (f: Festival) => f.season === at.season && f.day === at.day
  return years[game].festivals.find(here) ?? kept.find(here)
}
const PORT_DAYS: readonly number[] = [2, 5]
/** Uma Cyberpunk puts in twice a week: shore leave in the free watch, and back by morning. */
export function portOn(game: Game, day: number): string | undefined {
  const at = dateOf(game, day), n = PORT_DAYS.indexOf(at.weekday), ports = years[game].ports ?? PLAIN_PORTS
  return game !== 'cyberpunk' || n < 0 ? undefined : ports[(at.week * PORT_DAYS.length + n) % ports.length]
}
/** The next one from this day on, and how many days off it is. */
export function nextFestival(game: Game, day: number, kept: readonly Festival[] = []): { festival: Festival; inDays: number } {
  for (let n = 0; ; n++) { const festival = festivalOn(game, day + n, kept); if (festival) return { festival, inDays: n } }
}
