// The checker: every piece exists, every choice leads somewhere, every token resolves, the lines hold as far as a machine
// can see, and voice.md's numbers are met. A person still reads it: see docs/reading.md.
import { readFileSync } from 'node:fs'
import { GAMES, type Game, type Step } from './contracts.ts'
import { beats, friendBeats, PACE, TIERS, type Beat } from './beats.ts'
import type { Book } from './books.ts'
import { DAY_MOODS, NEWS, type Days } from './days.ts'
import { before, flatRuns, longest, measure, repeats, words, type Measures } from './measure.ts'
import { walk, type ParsedPiece } from './parse.ts'
import { VOICED, type Voiced } from './tempers.ts'
import { TOKENS, tokensIn } from './tokens.ts'

export interface Road { game: Game; book: Book; pieces: ParsedPiece[]; voices?: Partial<Record<Voiced, ParsedPiece[]>>; friends?: ParsedPiece[]; days?: Days; friendDays?: Days }
export interface Finding { game: Game; piece: string; rule: string; detail: string }

/** voice.md's targets, by book. Shares are 0–1. */
export const TARGETS: Record<Game, { narration: [number, number]; line: [number, number]; short: number }> = {
  farm: { narration: [0.5, 0.65], line: [10, 14], short: 0.25 },
  quest: { narration: [0.4, 0.5], line: [8, 12], short: 1 / 3 },
  cyberpunk: { narration: [0.25, 0.35], line: [7, 11], short: 0.4 },
}
export const MOST_I_CAN = 0.02
export const MOST_REPEATS = 5   // voice.md allows ten across a wave. One road is smaller than a wave

// UC48's "never" list and voice.md's habits, as words a machine can find. Each has a reason a writer can act on.
const NEVER: [RegExp, string][] = [
  [/\b(girls?|girlish|kids?|child|children|childhood|teen\w*|young|younger|youth\w*|schoolgirl|little one|innocent)\b/i, 'a youth word (UC10, UC48)'],
  [/\b(aged?|years old|birthday number)\b/i, 'a counted age (UC48)'],
  [/\b(naked|nude|nudity|breasts?|nipples?|thighs?|groin|moan\w*|climax\w*|orgasm\w*|sex|sexy|panting)\b/i, 'anatomy, nudity or an act (UC48)'],
  [/\b(handcuff\w*|tied up|tie me|tie you|blindfold\w*)\b/i, 'restraint (UC48)'],
  [/\byour (hair|beard|chest|height|build|skin|coat|shirt|boots|dress)\b/i, "the player's body or clothes (UC35)"],
  [/\b(jealous\w*|my rival|the only one for)\b/i, 'a jealous line (UC63)'],
  [/\b(canon|franchise|stand-in|bar is full|romance bar)\b/i, "the writers' or the game's words (UC9, UC34)"],
]
/** Nothing in the friendship road may be read as romance. A reader checks the rest. */
const ROMANCE = /\b(kiss\w*|lips|in love|love you|my love|darling|sweetheart|blush\w*|flirt\w*|courting|court you|romance|romantic|bedroom|undress\w*|swimsuit|swimwear|bare shoulder|strap|beautiful|gorgeous|handsome|cuddl\w*|marry|on a date|our date|heartbeat|breathless|holds? your hand|hand in hand|pyjamas|nightdress|nightclothes|(your|her) bed|bedtime|walk(ed|s)? (me|you) home|goodnight at (her|your|the) door|at her door|giving you one|on (her|your) knees|what you're getting into|(show|shows|showing) (you|me) (hers|mine|yours)|long moment)\b/i
/** Faces that read as courting. */
const COURTING = ['tender', 'loving', 'flustered', 'shy']
const HE = /\b(he|him|his|himself)\b/i
/** The Heroine's own past is hers (UC62). These claim one: "my" when she says it, "her" when anyone else does. */
const CLAIMS = (hers: boolean) => new RegExp(`\\b${hers ? 'my' : 'her'} (${KIN})\\b`, 'i')
const KIN = 'mother|father|mum|dad|parents|sister|brother|aunt|uncle|grandmother|grandfather|family|husband|wife|ex'

const names = JSON.parse(readFileSync(new URL('../../../docs/canon/names.json', import.meta.url), 'utf8')) as { owners: Record<string, string[]> }
const OWNER: Record<Game, string> = { farm: 'farm', quest: 'quest', cyberpunk: 'cyber' }

export function checkRoad(road: Road): { findings: Finding[]; measures: Measures; repeated: { phrase: string; count: number }[] } {
  const { game, book, pieces } = road
  const findings: Finding[] = []
  const add = (piece: string, rule: string, detail: string) => findings.push({ game, piece, rule, detail })
  const sheet = beats(game)
  const byId = new Map(pieces.map((piece) => [piece.id, piece]))
  const wanted = new Map(sheet.map((beat) => [beat.id, beat]))

  for (const beat of sheet) if (!byId.has(beat.id)) add(beat.id, 'missing', beat.does)
  const seen = new Set<string>()
  for (const piece of pieces) {
    if (seen.has(piece.id)) add(piece.id, 'twice', 'the same piece is written twice')
    seen.add(piece.id)
    const beat = wanted.get(piece.id)
    if (!beat) { add(piece.id, 'unknown', "isn't on the beat sheet"); continue }
    checkPiece(piece, beat, book, byId, add)
  }

  // The first ten minutes (docs/ecosystem/program.md): a choice inside the first minute, a fight inside three.
  const [first, second] = [byId.get('opening-1'), byId.get('opening-2')]
  if (first && second) {
    const choice = before(first.scene.steps, 'choice'), fight = longest(first.scene.steps) + before(second.scene.steps, 'battle')
    if (choice > PACE.choice) add('opening-1', 'pace', `${choice} words before the first choice, not ${PACE.choice} at most`)
    if (fight > PACE.fight) add('opening-2', 'pace', `${fight} words before the first fight, not ${PACE.fight} at most`)
  }

  const foreign = Object.entries(names.owners).filter(([owner]) => owner !== OWNER[game]).flatMap(([, list]) => list)
  for (const piece of [...pieces, ...road.friends ?? [], ...VOICED.flatMap((temper) => road.voices?.[temper] ?? [])]) for (const step of walk(piece.scene.steps)) for (const text of textsOf(step)) {
    for (const name of foreign) if (new RegExp(`(?<![A-Za-z])${name}s?(?![a-z])`).test(text)) add(piece.id, 'name', `"${name}" belongs to another book (UC13)`)
  }

  if (road.friends) {
    checkFriends(road, add)
    if (road.friendDays) checkDays(road.friendDays, foreign, (id, rule, detail) => add(`friends/${id}`, rule, detail), true)
    findings.push(...measured(game, book, road.friends, 'the friendship road'))
    checkVoices(road, add)
    for (const temper of VOICED) if (road.voices?.[temper]?.length) findings.push(...measured(game, book, road.voices[temper], `the ${temper} voice`, 5))
  }
  if (road.days) checkDays(road.days, foreign, add)

  findings.push(...measured(game, book, pieces, 'the road'))
  const scenes = pieces.map((piece) => piece.scene.steps)
  return { findings, measures: measure(scenes), repeated: repeats(scenes, MOST_REPEATS) }
}

/** voice.md's numbers, over a whole road. */
function measured(game: Game, book: Book, pieces: readonly ParsedPiece[], where: string, looser = 0): Finding[] {
  const found: Finding[] = []
  const add = (detail: string) => found.push({ game, piece: where, rule: 'voice', detail })
  const scenes = pieces.map((piece) => piece.scene.steps), measures = measure(scenes), target = TARGETS[game]
  // One woman may say less than her book does on average, or more. All of them together may not.
  const [least, most] = [target.line[0] - looser, target.line[1] + looser / 2]
  const percent = (value: number) => `${(value * 100).toFixed(1)}%`
  if (measures.narration < target.narration[0] || measures.narration > target.narration[1]) add(`narration is ${percent(measures.narration)}, not ${percent(target.narration[0])}–${percent(target.narration[1])}`)
  if (measures.line < least || measures.line > most) add(`the average spoken line is ${measures.line.toFixed(1)} words, not ${least}–${most}`)
  if (measures.short < target.short) add(`${percent(measures.short)} of spoken lines are eight words or fewer, not ${percent(target.short)}`)
  if (measures.iCan > MOST_I_CAN) add(`${percent(measures.iCan)} of lines open "I can"`)
  for (const { phrase, count } of repeats(scenes, MOST_REPEATS)) if (count > 10 || !book.refrains?.includes(phrase)) add(`"${phrase}" is said ${count} times`)
  return found
}

/** A temperament's version of a friendship scene. It's the same scene to everyone else, so nothing that asks about it later can tell. */
function checkVoices({ game, book, pieces, friends = [], voices = {} }: Road, report: (piece: string, rule: string, detail: string) => void) {
  const sheet = new Map(friendBeats(game).map((beat) => [beat.id, beat])), theirs = new Map(friends.map((piece) => [piece.id, piece]))
  const known = new Map([...pieces.filter((piece) => /^(opening-\d|gathering)$/.test(piece.id)), ...friends].map((piece) => [piece.id, piece]))
  const shape = (piece: ParsedPiece) => [...walk(piece.scene.steps)].flatMap((step) => ('choice' in step ? [`? ${step.choice}: ${step.options.map((option) => option.id).join(', ')}`] : 'earn' in step ? [step.earn] : [])).join(' · ')
  const said = (piece: ParsedPiece) => [...walk(piece.scene.steps)].flatMap((step) => ('say' in step && step.say === 'her' && words(step.line).length > 3 ? [words(step.line).join(' ').toLowerCase()] : []))
  const heard = new Map(friends.flatMap((piece) => said(piece).map((line) => [line, 'bold'] as [string, string])))
  for (const temper of VOICED) for (const piece of voices[temper] ?? []) {
    const add = (_: string, rule: string, detail: string) => report(`${temper}/${piece.id}`, rule, detail)
    const beat = sheet.get(piece.id), everyones = theirs.get(piece.id)
    if (!beat || !everyones) { add(piece.id, 'unknown', "isn't on the friendship road's beat sheet"); continue }
    checkPiece(piece, beat, book, known, add)
    checkRomance(piece, add)
    if (shape(piece) !== shape(everyones)) add(piece.id, 'shape', `its choices are "${shape(piece)}", and everyone else's are "${shape(everyones)}"`)
    if (piece.scene.place !== everyones.scene.place) add(piece.id, 'shape', `it's set in ${piece.scene.place}, and everyone else's in ${everyones.scene.place}`)
    for (const line of said(piece)) {
      if (heard.has(line)) add(piece.id, 'voice', `${heard.get(line)} says "${line}" too`)
      heard.set(line, temper)
    }
  }
}

/** Nothing in a friendship scene may be read as romance. */
function checkRomance(piece: ParsedPiece, add: (piece: string, rule: string, detail: string) => void) {
  for (const step of walk(piece.scene.steps)) if ('say' in step && COURTING.includes(step.mood ?? '')) add(piece.id, 'romance', `[${step.mood}] has no place on this road`)
    else if ('when' in step && step.when === 'tier' && ['dating', 'true-love'].includes(step.is ?? '')) add(piece.id, 'romance', `${step.is} is a tier this road never reaches`)
  for (const step of walk(piece.scene.steps)) for (const text of textsOf(step)) { const hit = ROMANCE.exec(text); if (hit) add(piece.id, 'romance', `"${hit[0]}" has no place on this road`) }
}

function checkFriends({ game, book, pieces, friends = [] }: Road, report: (piece: string, rule: string, detail: string) => void) {
  const add = (piece: string, rule: string, detail: string) => report(`friends/${piece}`, rule, detail)
  const sheet = friendBeats(game), openings = pieces.filter((piece) => /^(opening-\d|gathering)$/.test(piece.id))
  const byId = new Map([...openings, ...friends].map((piece) => [piece.id, piece]))
  for (const beat of sheet) if (friends.filter((piece) => piece.id === beat.id).length !== 1) add(beat.id, 'missing', beat.does)
  for (const piece of friends) {
    const beat = sheet.find((entry) => entry.id === piece.id)
    if (!beat) { add(piece.id, 'unknown', "isn't on the friendship road's beat sheet"); continue }
    checkPiece(piece, beat, book, byId, add)
    checkRomance(piece, add)
  }
}

function checkPiece(piece: ParsedPiece, beat: Beat, book: Book, byId: Map<string, ParsedPiece>, add: (piece: string, rule: string, detail: string) => void) {
  const { steps, place } = piece.scene
  const all = [...walk(steps)]
  const count = longest(steps)
  if (count < beat.words[0] || count > beat.words[1]) add(piece.id, 'length', `${count} words, not ${beat.words.join('–')}`)
  if (place !== 'here' && !book.places.some((entry) => entry.id === place)) add(piece.id, 'place', `no place called ${place}`)

  // The engine plays an effect with the next line, so one after the last line is never heard.
  if ('sound' in steps.at(-1)!) add(piece.id, 'sound', 'a sound after the last line is never heard')
  if (beat.battle && !all.some((step) => 'battle' in step)) add(piece.id, 'battle', 'the first fight is missing')

  // Choices: every option is a different thing to do, and every one is answered.
  const choices = all.filter((step) => 'choice' in step)
  if (beat.choice && !choices.length) add(piece.id, 'choice', 'the player has nothing to answer')
  if (new Set(choices.map((step) => step.choice)).size !== choices.length) add(piece.id, 'choice', 'two choices share an id')
  for (const step of choices) {
    if (step.options.length < 2 || step.options.length > 4) add(piece.id, 'choice', `${step.choice} has ${step.options.length} options`)
    if (new Set(step.options.map((option) => option.id)).size !== step.options.length) add(piece.id, 'choice', `${step.choice} has two options with one id`)
    const answers = step.options.map((option) => JSON.stringify(option.then ?? []))
    if (new Set(answers).size !== answers.length) add(piece.id, 'choice', `two answers in ${step.choice} are the same`)
    for (const option of step.options) {
      if (!option.then?.some((entry) => 'say' in entry || 'narrate' in entry)) add(piece.id, 'choice', `${step.choice}/${option.id} leads nowhere`)
      if (words(option.label).length > 12) add(piece.id, 'choice', `"${option.label}" is too long to be something a person says`)
    }
  }
  if (beat.notYet) {
    const door = choices.find((step) => step.options.some((option) => option.id === 'not-yet'))
    if (!door) add(piece.id, 'consent', 'no "not-yet" to answer with')
    for (const option of door?.options ?? []) {
      const earns = [...walk(option.then ?? [])].some((step) => 'earn' in step)
      if (option.id === 'not-yet' && earns) add(piece.id, 'consent', '"not-yet" earns the tier')
      if (option.id !== 'not-yet' && !earns) add(piece.id, 'consent', `${option.id} says yes and earns nothing`)
    }
    if (steps.some((step) => 'earn' in step)) add(piece.id, 'consent', 'the tier is earned whatever the player says')
  }
  if (beat.id.endsWith('/invite')) {
    const ids = choices.flatMap((step) => step.options.map((option) => option.id))
    if (!ids.includes('stay') || !ids.includes('not-tonight')) add(piece.id, 'consent', 'an invitation needs "stay" and "not-tonight"')
  }

  // What it earns, and nothing else.
  const earned = all.flatMap((step) => ('earn' in step ? [step.earn] : []))
  const expected = beat.earns ? (`tier/${beat.earns}` as const) : undefined
  if (expected && !earned.includes(expected)) add(piece.id, 'earn', `never earns ${expected}`)
  for (const value of earned) if (value !== expected) add(piece.id, 'earn', `earns ${value}, which isn't its beat`)

  for (const step of all) {
    for (const text of textsOf(step)) {
      for (const token of tokensIn(text)) {
        const [word, ...verbs] = token.split('|')
        const plain = word!.charAt(0).toLowerCase() + word!.slice(1)
        if (!(TOKENS as readonly string[]).includes(plain) || (verbs.length && (plain !== 'they' || verbs.length !== 2))) add(piece.id, 'token', `{${token}} isn't a token`)
      }
      if (/[{}]/.test(text.replace(/\{[^{}]*\}/g, ''))) add(piece.id, 'token', `an open bracket in "${text}"`)
      // A bare {they} takes a verb that reads the same for they, she and he. Otherwise it's {they|walk|walks}.
      const verb = /\{they\} (are|were|have|do|don't|is|was|has|does|like|look|want|need|know|think|make|say|get|go)\b/i.exec(text) ?? /\{they\}'(re|s|ve)\b/i.exec(text)
      if (verb) add(piece.id, 'token', `"${verb[0]}" breaks for some pronouns`)
      for (const [pattern, why] of NEVER) { const hit = pattern.exec(text); if (hit) add(piece.id, 'lines', `"${hit[0]}": ${why}`) }
      const he = HE.exec(text)
      if (he && !piece.he) add(piece.id, 'lines', `"${he[0]}" could point at the player (UC35). Say who with "% he = …"`)
      const claim = CLAIMS('say' in step && step.say === 'her').exec(text)
      if (claim) add(piece.id, 'claims', `"${claim[0]}" says something only her own story may say (UC62)`)
    }
    if ('show' in step && step.show?.kind !== 'splash') add(piece.id, 'art', 'a road only asks for a full picture of her')
    if ('when' in step) checkWhen(piece, step, byId, add)
  }
  for (const run of flatRuns(steps)) add(piece.id, 'rhythm', `three lines the same length: ${run}`)
}

/** The small lines: all of them there, short enough for a morning page, and inside the same lines as the scenes. */
function checkDays(days: Days, foreign: readonly string[], add: (piece: string, rule: string, detail: string) => void, friends = false) {
  for (const mood of DAY_MOODS) if (days.tells.filter((tell) => tell.id === `tell/${mood}`).length !== 1) add(`tell/${mood}`, 'missing', 'one for each mood')
  if (!friends) for (let n = 1; n <= NEWS; n++) if (days.news.filter((news) => news.id === `news/${n}`).length !== 1) add(`news/${n}`, 'missing', 'one of each')
  const titles = days.news.map((news) => news.data.title)
  for (const title of new Set(titles)) if (titles.indexOf(title) !== titles.lastIndexOf(title)) add('news', 'twice', `two stories are called "${title}"`)
  const lines = [
    ...days.tells.flatMap(({ id, data }) => [...data.see.map((text) => ({ id, text, most: 18 })), { id, text: data.why, most: 20 }, { id, text: data.told, most: 24 }].map((row) => ({ ...row, tokens: [] as string[] }))),
    ...days.news.flatMap(({ id, data }) => data.days.map((text) => ({ id, text, most: 20, tokens: ['a', 'b'] }))),
  ]
  for (const { id, text, most, tokens } of lines) {
    if (words(text).length > most) add(id, 'length', `"${text}" is over ${most} words`)
    for (const token of tokensIn(text)) if (!tokens.includes(token)) add(id, 'token', `{${token}} isn't filled here`)
    for (const [pattern, why] of NEVER) { const hit = pattern.exec(text); if (hit) add(id, 'lines', `"${hit[0]}": ${why}`) }
    const love = friends && ROMANCE.exec(text)
    if (love) add(id, 'romance', `"${love[0]}" has no place on this road`)
    const he = HE.exec(text)
    if (he) add(id, 'lines', `"${he[0]}" could point at the player (UC35)`)
    const claim = CLAIMS(false).exec(text) ?? CLAIMS(true).exec(text)
    if (claim) add(id, 'claims', `"${claim[0]}" says something only her own story may say (UC62)`)
    for (const name of foreign) if (new RegExp(`(?<![A-Za-z])${name}s?(?![a-z])`).test(text)) add(id, 'name', `"${name}" belongs to another book (UC13)`)
  }
  for (const { id, data } of days.news) for (const who of ['{a}', '{b}']) if (!data.days.join(' ').includes(who)) add(id, 'token', `${who} is never in it`)
}

function checkWhen(piece: ParsedPiece, step: Extract<Step, { when: string }>, byId: Map<string, ParsedPiece>, add: (piece: string, rule: string, detail: string) => void) {
  const [kind, ...rest] = step.when.split('/')
  if (step.when === 'tier') { if (!(TIERS as readonly string[]).includes(step.is ?? '')) add(piece.id, 'when', `tier ${step.is}`); return }
  if (kind === 'piece') {
    if (!byId.has(rest.join('/')) || step.is !== 'played') add(piece.id, 'when', `${step.when} = ${step.is} can never be true`)
    return
  }
  if (kind === 'choice') {
    const choice = rest.pop()
    const target = byId.get(rest.join('/'))
    const found = target && [...walk(target.scene.steps)].some((entry) => 'choice' in entry && entry.choice === choice && entry.options.some((option) => option.id === step.is))
    if (!found) add(piece.id, 'when', `${step.when} = ${step.is} can never be true`)
    return
  }
  add(piece.id, 'when', `"${step.when}" isn't something the game knows`)
}

function textsOf(step: Step): string[] {
  if ('say' in step) return [step.line]
  if ('narrate' in step) return [step.narrate]
  if ('choice' in step) return step.options.map((option) => option.label)
  return []
}

/** No two roads share a line: they share the beats and nothing else. */
export function sharedLines(roads: readonly Road[]): Finding[] {
  const where = new Map<string, string>()
  const findings: Finding[] = []
  for (const { game, pieces } of roads) for (const piece of pieces) for (const step of walk(piece.scene.steps)) for (const text of textsOf(step)) {
    if (words(text).length < 5) continue
    const key = text.toLowerCase()
    const other = where.get(key)
    if (other && !other.startsWith(game)) findings.push({ game, piece: piece.id, rule: 'shared', detail: `"${text}" is also in ${other}` })
    where.set(key, `${game} ${piece.id}`)
  }
  return findings
}

export { GAMES, TIERS }
