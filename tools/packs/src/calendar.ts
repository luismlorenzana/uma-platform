// What each game calls its year, read from the canon's own table: `games/<game>/hub.md`, the rows of the calendar. The days
// and lengths Life plays by are its own; this gives them their names, and the festivals their dates.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Game } from '@luismlorenzana/uma-engine'
import { calendarOf, calendarProblems, PARTS, type Calendar } from '@luismlorenzana/uma-life'
import type { Homes } from './homes.ts'

const bold = (text: string) => [...text.matchAll(/\*\*([^*]+)\*\*/g)].map((match) => match[1]!)
const upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

export function calendarFrom(game: Game, page: string): Calendar {
  const plain = calendarOf(game), rows = page.split('\n').filter((line) => line.startsWith('| **'))
  const row = (name: RegExp) => { const cells = rows.find((line) => name.test(line.split('|')[1]!))?.split('|'); return cells?.slice(2).join('|').trim() ?? '' }
  const seasons = bold(row(/The seasons/)), parts = bold(row(/The day/))
  const named = seasons.length === plain.seasons.length ? seasons as unknown as Calendar['seasons'] : plain.seasons
  // "Aldenmark's Crown Day (Greenwake 12), the Tourney of Five (Highsun 15) and …": a name, then its season and day. What
  // follows a comma inside a name describes it.
  const festivals = [...row(/big festivals/).matchAll(/([^()]+)\((\p{L}+) (\d+)\)/gu)].map(([, before, season, day]) => ({
    name: upper(before!.replace(/^[\s,]*(?:and\s+)?/, '').split(',')[0]!.trim()), season: named.indexOf(season!), day: Number(day),
  }))
  if (festivals.length !== plain.festivals.length || festivals.some(({ season }, i) => season !== i)) throw new Error(`${game}: the canon's calendar doesn't give one big festival a season`)
  const calendar: Calendar = {
    ...plain, seasons: named,
    parts: parts.length === PARTS.length ? { first: parts[0]!, second: parts[1]!, evening: parts[2]! } : plain.parts,
    festivals: festivals.map((festival, i) => ({ id: plain.festivals[i]!.id, ...festival })),
  }
  const problems = calendarProblems(game, calendar)
  if (problems.length) throw new Error(`${game}: the calendar ${problems.join(', and ')}`)
  return calendar
}
export const readCanonCalendar = (game: Game, homes: Homes): Calendar => calendarFrom(game, readFileSync(join(homes.canon, 'games', game, 'hub.md'), 'utf8').replace(/\r\n/g, '\n'))
