// What each game calls its year, read from the canon's own table: `games/<game>/hub.md`, the rows of the calendar. The days
// and lengths Life plays by are its own. The table gives them names, dates for the festivals and the way years are counted.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Game } from '@luismlorenzana/uma-engine'
import { calendarOf, calendarProblems, PARTS, type Calendar, type CalendarYears, type Festival } from '@luismlorenzana/uma-life'
import type { Homes } from './homes.ts'

const bold = (text: string) => [...text.matchAll(/\*\*([^*]+)\*\*/g)].map((match) => match[1]!)
const upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
const slug = (text: string) => text.toLowerCase().replaceAll(/[’']/g, '').replaceAll(/[^a-z0-9]+/g, '-').replaceAll(/^-|-$/g, '')
/** Days of the year for homes whose table names them and leaves the date to the game: `[season, day]`, clear of the canon's own. */
const HOME_DAYS: readonly (readonly [season: number, day: number])[] = [[0, 9], [1, 4], [2, 16], [3, 6], [3, 27]]

const NUMBERS = [
  ['one', 'first'], ['two', 'second'], ['three', 'third'], ['four', 'fourth'], ['five', 'fifth'],
  ['six', 'sixth'], ['seven', 'seventh'], ['eight', 'eighth'], ['nine', 'ninth'], ['ten', 'tenth'],
]

function yearNumber(word: string): number {
  const numeral = /^([1-9]\d*)(?:st|nd|rd|th)?$/i.exec(word)?.[1]
  if (numeral) {
    const n = Number(numeral)
    return Number.isSafeInteger(n) ? n : 0
  }
  return NUMBERS.findIndex((pair) => pair.includes(word.toLowerCase())) + 1
}

function yearCount(game: Game, text: string, firstSeason: string): CalendarYears {
  const line = text.replace(/\|\s*$/, '').trim()
  const quoted = /^([^:]+):\s*["“]([^"”]+)["”](.*)$/u.exec(line)
  if (quoted) {
    const [, intro = '', example = '', ending = ''] = quoted
    const elapsed = /^(\w+) years? since (.+)$/iu.exec(example)
    const from = /\bfrom (.+)$/iu.exec(intro)?.[1]
    if (elapsed && from && !ending.trim() && from === elapsed[2]) {
      const start = yearNumber(elapsed[1]!)
      if (start) return { before: from, after: '', offset: start - 1, format: 'since' }
    }
    const era = /^the (\w+) year of (.+)$/iu.exec(example)
    const reset = /^\.\s*When (.+),\s+[^,.]*?\b(?:starts|begins|resets)\b[^,.]*?\b(\w+) year of ([^,]+?)\.?$/iu.exec(ending.trim())
    if (from && era && reset && yearNumber(reset[2]!) === 1) {
      const start = yearNumber(era[1]!)
      if (start) return { before: era[2]!, after: reset[3]!, offset: start - 1, afterWhen: reset[1]! }
    }
  }
  const dated = /^[^:]+:\s*(.+?)\s+(\d+),\s*(.+?)\s+(\d+)$/u.exec(line)
  if (dated && dated[1] === firstSeason && Number(dated[2]) === 1) {
    const start = yearNumber(dated[4]!)
    if (start) return { before: dated[3]!, after: '', offset: start - 1, format: 'prefix' }
  }
  throw new Error(`${game}: cannot read the years row in games/${game}/hub.md`)
}

export function calendarFrom(game: Game, page: string): Calendar {
  const plain = calendarOf(game), rows = page.split('\n').filter((line) => line.startsWith('| **'))
  const row = (name: RegExp) => { const cells = rows.find((line) => name.test(line.split('|')[1]!))?.split('|'); return cells?.slice(2).join('|').trim() ?? '' }
  const seasons = bold(row(/The seasons/)), parts = bold(row(/The day/))
  const named = seasons.length === plain.seasons.length ? seasons as unknown as Calendar['seasons'] : plain.seasons
  // "Somebody's Hat Day (Bud 2), the Race of Five (Leaf 9) and …": a name, then its season and day. What
  // follows a comma inside a name describes it.
  const dated = (text: string) => [...text.matchAll(/([^()]+)\((\p{L}+) (\d+)\)/gu)].map(([, before, season, day]) => ({
    name: upper(before!.replace(/^[^:]*:\s/, '').replace(/^[\s,;]*(?:and\s+)?/, '').split(',')[0]!.trim()), season: named.indexOf(season!), day: Number(day),
  }))
  const big = dated(row(/big festivals/))
  if (big.length !== plain.festivals.length || big.some(({ season }, i) => season !== i)) throw new Error(`${game}: the canon's calendar doesn't give one big festival a season`)
  const festivals: Festival[] = big.map((festival, i) => ({ id: plain.festivals[i]!.id, ...festival }))
  const add = (days: readonly Omit<Festival, 'id'>[]) => {
    for (const { name, season, day } of days) {
      if (season < 0) throw new Error(`${game}: ${name} is in a season the canon's calendar doesn't have`)
      // One of the homes' days can be a big festival already.
      if (!festivals.some((f) => f.season === season && f.day === day)) festivals.push({ id: slug(name), name, season, day, small: true })
    }
  }
  add(dated(row(/smaller ones/)))
  // "One for each kingdom: Somewhere's (Leaf 6)": the row's own name says whose day it is.
  const homes = rows.find((line) => /\*\*The \w+ Days\*\*/.test(line.split('|')[1]!)), called = homes && bold(homes.split('|')[1]!)[0]!.replace(/^The /, '').replace(/s$/, '')
  if (homes && called) {
    const text = homes.split('|').slice(2).join('|'), days = dated(text)
    if (days.length) add(days.map((d) => ({ ...d, name: /['’]s?$/.test(d.name) ? `${d.name} ${called}` : d.name })))
    // With no dates, the game sets them. The names are whatever's called a Day.
    else add([...text.matchAll(/(\p{Lu}[\p{L}’']+ Day)\b/gu)].slice(0, HOME_DAYS.length).map(([, name], i) => ({ name: name!, season: HOME_DAYS[i]![0], day: HOME_DAYS[i]![1] })))
  }
  const years = yearCount(game, row(/^\s*\*\*The years\*\*\s*$/), named[0])
  const calendar: Calendar = { ...plain, seasons: named, parts: parts.length === PARTS.length ? { first: parts[0]!, second: parts[1]!, evening: parts[2]! } : plain.parts, festivals, years }
  const problems = calendarProblems(game, calendar)
  if (problems.length) throw new Error(`${game}: the calendar ${problems.join(', and ')}`)
  return calendar
}
export const readCanonCalendar = (game: Game, homes: Homes): Calendar => calendarFrom(game, readFileSync(join(homes.canon, 'games', game, 'hub.md'), 'utf8').replace(/\r\n/g, '\n'))
