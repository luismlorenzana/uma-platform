// docs/pieces.md is what the story lane writes from, so it names every piece the checker knows, and no other.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'
import { askedOf, worldOf } from '../src/asked.ts'
import { beats } from '../src/beats.ts'
import { CHAPTERS, CHATS, RECORD, type Per } from '../src/campaign.ts'
import { GAMES, type Game } from '../src/contracts.ts'
import { DAY_MOODS } from '../src/days.ts'

const page = readFileSync(fileURLToPath(new URL('../docs/pieces.md', import.meta.url)), 'utf8').replace(/\r\n/g, '\n')
const named = [...page.matchAll(/`([a-z0-9<>/-]+)`/g)].map((match) => match[1]!)
const SLOT: Record<string, string> = { n: '\\d+', tier: '[a-z-]+', id: '[a-z-]+', mood: '[a-z-]+', rank: '[a-z]+', action: '[a-z]+', when: '[a-z-]+', idea: '[a-z]+', what: '[a-z-]+', festival: '[a-z-]+', manner: '[a-z]+', kind: '[a-z]+' }
const patterns = [...new Set(named)].map((name) => ({ name, matches: new RegExp(`^${name.replace(/<([a-z]+)>/g, (_, slot: string) => SLOT[slot] ?? '\\0')}$`) }))

const idsOf = (game: Game) => [
  ...beats(game).map(({ id }) => id).filter((id) => !id.startsWith('battle/')), ...askedOf(game).map(({ id }) => id), ...worldOf(game).map(({ id }) => id),
  ...DAY_MOODS.map((mood) => `tell/${mood}`), 'news/1', ...Object.keys(CHATS[game]).map((kind) => `chat/${kind}/1`), ...RECORD.map(({ id }) => `record/${id}`), 'fair/a-festival',
]

it.each(GAMES)('names every piece of %s', (game) => {
  expect(idsOf(game).filter((id) => !patterns.some(({ matches }) => matches.test(id)))).toEqual([])
})

it('names no piece the checker doesn’t know', () => {
  const ids = GAMES.flatMap(idsOf)
  const kinds = /^(talk|meal|gift|out|date|season|festival|tell|after|battle|chat|foe|news|thing|street|hint|town|teller|law|brief|board|road|ship)\/.*<n>$/
  // The ids a pack gives them, rather than the ones they're written under.
  const packed = new Set(['foe/<slot>/<what>/<n>', 'foe/<rank>/<what>/<n>'])
  expect(patterns.filter(({ name, matches }) => kinds.test(name) && !packed.has(name) && !ids.some((id) => matches.test(id))).map(({ name }) => name)).toEqual([])
})

it.each(GAMES)('documents the opening word ranges that the checker enforces in %s', (game) => {
  for (const { id, words } of beats(game).filter(({ part }) => part === 'opening')) {
    const row = page.split('\n').find((line) => line.startsWith(`| \`${id}\` |`))
    expect(row?.split('|')[2]?.trim(), id).toBe(words.join('–'))
  }
})

it.each(GAMES)('lists the chapters of %s, under whoever they belong to', (game) => {
  const column = GAMES.indexOf(game) + 1, row: Record<Exclude<Per, 'heroine'>, string> = { game: 'The game', party: 'Each party', home: 'Each home', pair: 'Each pair of parties' }
  for (const per of ['game', 'party', 'home', 'pair'] as const) {
    const cells = page.split('\n').find((line) => line.startsWith(`| **${row[per]}**`))!.split('|').slice(1)
    expect([...cells[column]!.matchAll(/`([a-z0-9-]+)`/g)].map((match) => match[1]).sort(), per).toEqual(CHAPTERS[game].filter((chapter) => chapter.per === per).map(({ id }) => id).sort())
  }
})
