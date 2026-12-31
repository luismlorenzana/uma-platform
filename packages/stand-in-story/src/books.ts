// What's particular to each book: who and where its golden road may name, and what a token says when her data is silent.
// The book itself is private: `book.json` in each game's golden folder (uma-story/golden/<game>/), never in git.
import type { DateKind, Game } from './contracts.ts'
import { ALLIES, type Ally } from './tokens.ts'

export interface Book {
  game: Game
  name: string
  narrator: string
  player: string
  seasons: [string, string, string, string]
  /** Everyone who speaks. `her` and `ally1`–`ally4` are Heroines; the rest are this pack's own people. */
  cast: { id: string; name: string; who: string; /** Where this pack's own person works: a spot on the game's Life map. */ work?: string }[]
  places: { id: string; name: string }[]
  /** Read when her data has nothing. Her work comes with its article: "the clinic". */
  silent: { her: string; name: string; work: string; home: string; allies: Record<Ally, string> }
  /** A line that's meant to come back. It may be said up to ten times, voice.md's own ceiling. */
  refrains?: string[]
  /** The kind of each of the seven dates, for the calendar (Life's seven kinds). */
  dates: DateKind[]
}

const her = { id: 'her', name: '{her}', who: 'The Heroine' }
const allies = ALLIES.map((id) => ({ id, name: `{${id}}`, who: 'One of the four she gathers with, from the roster’s party list' }))

/** A book from its `book.json`: the road's own people and places. The Heroine and her four allies come first, always. */
export function readBook(game: Game, json: string, source = 'book.json'): Book {
  const raw = JSON.parse(json) as Partial<Book> & { schemaVersion?: number }
  const fail = (what: string) => { throw new Error(`${source}: ${what}`) }
  if (raw.schemaVersion !== 1) fail('schemaVersion must be 1')
  if (raw.game !== game) fail(`is for ${String(raw.game)}, not ${game}`)
  for (const key of ['name', 'narrator', 'player'] as const) if (typeof raw[key] !== 'string') fail(`needs ${key}`)
  if (!Array.isArray(raw.seasons) || raw.seasons.length !== 4) fail('needs four seasons')
  if (!Array.isArray(raw.cast) || !Array.isArray(raw.places)) fail('needs cast and places')
  if (!Array.isArray(raw.dates) || raw.dates.length !== 7) fail('needs the seven dates’ kinds')
  const silent = raw.silent
  if (!silent || !ALLIES.every((ally) => typeof silent.allies?.[ally] === 'string')) fail('needs silent, with a name for each ally')
  const own = raw.cast!.filter((entry) => entry.id !== 'her' && !(ALLIES as readonly string[]).includes(entry.id))
  for (const { id, work } of own) if (work !== undefined && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(work)) fail(`${id}'s work must be a spot's id, not "${work}"`)
  return { ...(raw as Book), game, cast: [her, ...own, ...allies] }
}
