// A whole golden folder of invented text, with every kind of piece a game reads. The words mean nothing: they have the lengths,
// the shares and the shapes the checker asks for, so the checker and the compiler run on all of it with no story in this repo.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { askedOf, BARK, BESIDE, worldOf } from '../src/asked.ts'
import { beats, type Beat } from '../src/beats.ts'
import { CHAPTERS, CHATS, RECORD, type ChapterBeat } from '../src/campaign.ts'
import { voicesOwn } from '../src/check.ts'
import type { Game } from '../src/contracts.ts'
import { DAY_MOODS, NEWS } from '../src/days.ts'
import { FAIR_PICKS, FAIR_STALLS } from '../src/fairs.ts'
import type { FoeEntry, Registers } from '../src/registers.ts'
import { TEMPERS, VOICED } from '../src/tempers.ts'

/** How each book talks: the lengths of her lines in turn, and how much is told. Inside voice.md's numbers. */
const TALK: Record<Game, { lines: number[]; told: number }> = {
  farm: { lines: [5, 19, 7, 16], told: 0.57 }, quest: { lines: [5, 16, 4, 13], told: 0.45 }, cyberpunk: { lines: [4, 13, 5, 12], told: 0.3 },
}
const START = ['b', 'd', 'f', 'k', 'l', 'm', 'n', 'p', 'r', 't', 'v', 'z'], MIDDLE = ['a', 'e', 'i', 'o', 'u'], END = ['lo', 'mi', 'ru', 'ta', 'vo', 'ne', 'ka']
const WORDS = START.flatMap((a) => MIDDLE.flatMap((b) => END.map((c) => a + b + c)))

/** Words that mean nothing, the same ones every time. */
function teller(game: Game, seed: number) {
  let state = seed * 7919 + 17
  const word = () => { state = (state * 48271) % 2147483647; return WORDS[state % WORDS.length]! }
  const some = (count: number, first = '') => { const list = Array.from({ length: count }, word); if (first) list[0] = first; return `${list.join(' ').replace(/^./, (c) => c.toUpperCase())}.` }
  const { lines, told } = TALK[game]
  /** Narration and speech, turn about, to a number of words. */
  const passage = (count: number, who = ['her']): string[] => {
    const out: string[] = []
    for (let i = 0, left = count; left > 0; i++) {
      const line = Math.min(lines[i % lines.length]!, left), narrate = Math.min(Math.round(line * told / (1 - told)), Math.max(0, left - line))
      if (narrate > 1) out.push(some(narrate))
      out.push(`${who[i % who.length]}: ${some(line)}`)
      left -= line + Math.max(0, narrate)
    }
    return out
  }
  return { some, passage }
}

/** A big festival of each game, by the id Life gives it. */
export const FESTIVAL: Record<Game, string> = { farm: 'lantern-night', quest: 'tourney-of-five', cyberpunk: 'charter-day' }
const inside = (rows: readonly string[]) => rows.map((row) => `  ${row}`)
type Extra = { who?: string[]; battle?: string; seed: number }

/** One piece that does what its beat asks, about halfway between its fewest words and its most. */
function piece(game: Game, beat: Pick<Beat, 'id' | 'words' | 'choice' | 'notYet' | 'battle' | 'earns'>, { who, battle = 'opening', seed }: Extra): string {
  const { some, passage } = teller(game, seed), [least, most] = beat.words, count = Math.round((least + most) / 2)
  const head = `# ${beat.id} | ${some(2)}`
  if (beat.id.startsWith('perk/') || beat.id.startsWith('battle/')) return [head, `${beat.id === BESIDE ? 'neighbour' : 'her'}: ${some(count)}`].join('\n')
  const rows: string[] = [], reply = 12
  const answers = beat.id.endsWith('/invite') ? ['stay', 'not-tonight'] : beat.notYet ? ['yes', 'not-yet'] : ['one', 'other']
  // The first choice and the first fight both come early, as the pace wants.
  const start = Math.min(60, Math.round(count / 3))
  rows.push(...passage(start, who))
  if (beat.choice || beat.id.startsWith('talk/')) {
    rows.push('? answer')
    answers.forEach((id, i) => rows.push(`- ${id}${beat.id.startsWith('talk/') ? ` [${['listen', 'tease'][i]}]` : ''} | ${some(3)}`,
      ...inside([...passage(reply, who), ...(beat.notYet && i === 0 ? [`@earn tier/${beat.earns}`] : [])])))
  }
  if (beat.battle) rows.push(`@battle ${battle}`)
  rows.push(...passage(Math.max(5, count - start - (beat.choice ? reply : 0)), who))
  if (beat.earns && !beat.notYet) rows.push(`@earn tier/${beat.earns}`)
  return [head, ...rows].join('\n')
}

/** Everybody a chapter may give a line to. */
const speakers = ({ per, foes = [] }: ChapterBeat) => ['her', 'ally1', ...(per === 'pair' ? ['sister', 'sister2'] : []), ...foes, ...(foes.includes('queen') ? ['queen2'] : [])]
const tokens = (chapter: ChapterBeat) => [...(chapter.per === 'party' || chapter.per === 'pair' ? ['party'] : []), ...(chapter.per === 'game' ? [] : ['home']), ...(chapter.per === 'pair' ? ['sisterparty'] : []), ...(chapter.foes ?? [])].map((token) => `{${token}}`).join(' ')

/** Every file of a golden folder, by its path in it. */
export function invented(game: Game): Record<string, string> {
  let seed = 1
  const next = () => ({ seed: seed++ }), road = [...beats(game), ...askedOf(game)]
  const { some } = teller(game, 9001)
  const chapters = CHAPTERS[game].flatMap((chapter) => [
    `# chapter/${chapter.id} | ${some(2)}\n${some(6)}\nNot far from ${tokens(chapter) || 'here'}.`,
    ...chapter.scenes.map((scene) => {
      const text = piece(game, { id: `chapter/${chapter.id}/${scene.id}`, words: scene.words, ...(scene.choice && { choice: true }), ...(scene.battle && { battle: true }) }, { who: speakers(chapter), ...(scene.battle && { battle: scene.battle }), ...next() })
      // The choice comes back later, as the canon wants it to.
      return scene.id === 'end' ? `${text}\n@if choice/chapter/${chapter.id}/choice/answer = one\n  ${some(7)}` : text
    }),
  ])
  const chats = Object.entries(CHATS[game]).flatMap(([kind, count]) => Array.from({ length: count }, (_, i) => piece(game, { id: `chat/${kind}/${i + 1}`, words: [30, 170] }, { who: kind !== 'five' ? ['a', 'b'] : ['her', 'ally1', 'ally2', 'ally3', 'ally4'], ...next() })))
  // Told, with somebody from the book in it, and a question about what the game's own first chapter asked.
  const first = CHAPTERS[game].find(({ per, scenes }) => per === 'game' && scenes.some(({ choice }) => choice))!, asks = first.scenes.find(({ choice }) => choice)!
  const record = RECORD.map(({ id, words }) => piece(game, { id: `record/${id}`, words }, { who: ['neighbour'], ...next() }).replace('\n', '\n@place assembly\n') + `\n@if choice/chapter/${first.id}/${asks.id}/answer = one\n  ${some(7)}`)
  const fair = [`# fair/${FESTIVAL[game]}`, ...Array.from({ length: FAIR_STALLS }, (_, i) => `- ${some(2).slice(0, -1)} ${i + 1} | {her} ${some(6)} | {met} ${some(7)}`), `go: ${some(3)}`, `line: ${some(20)}`, `ask: ${some(5)}`, ...Array.from({ length: FAIR_PICKS }, (_, i) => `pick: ${i ? some(4) : `{a} ${some(2)}`}`), `then: ${some(18)}`]
  const world = worldOf(game).map(({ id, words }) => {
    const { some } = teller(game, next().seed), count = Math.round((words[0] + words[1]) / 2)
    return `# ${id} | ${some(2)}\n${id.startsWith('foe/') ? 'foe: ' : BARK.test(id) ? 'her: ' : id.startsWith('teller/') ? '{who} ' : ''}${some(id.startsWith('teller/') ? count - 1 : count)}`
  })
  const days = [
    ...DAY_MOODS.map((mood) => `# tell/${mood}\n- ${some(6)}\n- ${some(7)}\nwhy: ${some(8)}\ntold: ${some(9)}`),
    ...Array.from({ length: NEWS }, (_, i) => `# news/${i + 1} | ${some(3)} ${i + 1}\n{a} ${some(5)}\n{b} ${some(6)}\n${some(7)}\n{b} ${some(4)}`),
  ]
  return {
    'book.json': JSON.stringify({
      schemaVersion: 1, game, name: `Invented ${game}`, narrator: 'An invented narrator', player: 'the player', seasons: ['one', 'two', 'three', 'four'],
      cast: [{ id: 'neighbour', name: 'An invented neighbour', who: 'For the tests' }], places: [{ id: 'assembly', name: 'An invented hall' }],
      silent: { her: 'Testa', name: 'Ash', work: 'the workshop', home: 'assembly', allies: { ally1: 'Aya', ally2: 'Bea', ally3: 'Cleo', ally4: 'Dot' } },
      dates: ['contest', 'hands', 'walk', 'night-out', 'contest', 'dance', 'walk'],
    }),
    '1-road.road': road.map((beat) => piece(game, beat, next())).join('\n\n'),
    '9-days.lines': days.join('\n\n'),
    ...Object.fromEntries(VOICED.map((temper) => [`voices/${temper}.road`, road.filter(({ id }) => voicesOwn(game).includes(id)).map((beat) => piece(game, beat, next())).join('\n\n')])),
    'campaign/chapters.road': chapters.join('\n\n'),
    'campaign/chats.road': chats.join('\n\n'),
    'campaign/record.road': record.join('\n\n'),
    'fairs.lines': fair.join('\n'),
    'world/lines.road': world.join('\n\n'),
  }
}

export function writeGolden(folder: string, files: Record<string, string>): string {
  for (const [name, text] of Object.entries(files)) { mkdirSync(join(folder, name, '..'), { recursive: true }); writeFileSync(join(folder, name), text) }
  return folder
}

/** Two hundred people who don't exist, in the canon's shape: five homes, four pairs in each, forty parties, ninety foes. */
export function inventedRegisters(): Registers {
  const upTo = (count: number) => Array.from({ length: count }, (_, i) => i + 1), id = (n: number, i: number) => `actor-${n}-${i}`
  const foes: FoeEntry[] = [
    ...upTo(40).map((n) => ({ slot: `under-${n}`, name: `Under ${n}`, rank: 'lieutenant' as const })), ...upTo(40).map((n) => ({ slot: `mid-${n}`, name: `Mid ${n}`, rank: 'herald' as const, title: 'of the middle' })),
    ...upTo(10).map((n) => ({ slot: `top-${n}`, name: `Top ${n}`, rank: 'queen' as const })),
  ]
  return {
    people: upTo(40).flatMap((n) => upTo(5).map((i) => ({ id: id(n, i), name: `Invented ${n} ${i}`, party: n, home: `home-${Math.ceil(n / 8)}`, work: `the works ${n}`, temper: TEMPERS[i - 1]! }))),
    parties: upTo(40).map((n) => ({ n, name: `Party ${n}`, members: upTo(5).map((i) => id(n, i)), pair: Math.ceil(n / 2), lieutenant: `under-${n}` })),
    pairs: upTo(20).map((n) => ({ n, home: `home-${Math.ceil(n / 4)}`, herald: `mid-${n}` })),
    homes: upTo(5).map((n) => ({ id: `home-${n}`, name: `Home ${n}`, herald: `mid-${20 + n}`, queens: [`top-${n}`, `top-${n + 5}`] })),
    foes, last: ['top-1', 'top-2'],
  }
}
