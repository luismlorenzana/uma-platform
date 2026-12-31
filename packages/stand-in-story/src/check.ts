// The checker: every piece exists, every choice leads somewhere, every token resolves, the lines hold as far as a machine
// can see, and voice.md's numbers are met. A person still reads it: see docs/reading.md.
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { GAMES, type Game, type Step } from './contracts.ts'
import { askedOf, BARK, BESIDE, LAW_KINDS, worldOf } from './asked.ts'
import { beats, PACE, TIERS, type Beat } from './beats.ts'
import { CHAPTERS, CHATS, RECORD, type ChapterBeat } from './campaign.ts'
import type { Book } from './books.ts'
import { DAY_MOODS, NEWS, type Days } from './days.ts'
import { FAIR_PICKS, FAIR_STALLS, fairLines, type Fair } from './fairs.ts'
import { before, flatRuns, longest, measure, repeats, words, type Measures } from './measure.ts'
import { walk, type ParsedPiece } from './parse.ts'
import { VOICED, type Voiced } from './tempers.ts'
import { ALLIES, CAST_TOKENS, TOKENS, tokensIn } from './tokens.ts'

import type { AlbumCard } from './album.ts'

export interface Road {
  dateAlbum?: ReadonlyMap<string, AlbumCard>
  game: Game; book: Book; pieces: ParsedPiece[]; days?: Days
  /** Another temperament's version of some of the pieces. */
  voices?: Partial<Record<Voiced, ParsedPiece[]>>
  /** One chapter for each kind of chapter there is, and the chats between them. */
  campaign?: ParsedPiece[]
  /** Foes', towns' and tellers' lines. */
  world?: ParsedPiece[]
  /** The festivals that have stalls and a dusk of their own. */
  fairs?: Fair[]
}
export interface Finding { game: Game; piece: string; rule: string; detail: string }

/** voice.md's targets, by book. Shares are 0–1. */
export const TARGETS: Record<Game, { narration: [number, number]; line: [number, number]; short: number }> = {
  farm: { narration: [0.5, 0.65], line: [10, 14], short: 0.25 },
  quest: { narration: [0.4, 0.5], line: [8, 12], short: 1 / 3 },
  cyberpunk: { narration: [0.25, 0.35], line: [7, 11], short: 0.4 },
}
export const MOST_I_CAN = 0.02
export const MOST_REPEATS = 5   // voice.md allows ten across a wave. One road is smaller than a wave

// The "never" list and voice.md's habits, as words a machine can find. Each has a reason a writer can act on.
const NEVER: [RegExp, string][] = [
  [/\b(girls?|girlish|kids?|child|children|childhood|teen\w*|young|younger|youth\w*|schoolgirl|little one|innocent)\b/i, 'a youth word'],
  [/\b(aged?|years old|birthday number)\b/i, 'a counted age'],
  [/\b(naked|nude|nudity|breasts?|nipples?|thighs?|groin|moan\w*|climax\w*|orgasm\w*|sex|sexy|panting)\b/i, 'anatomy, nudity or an act'],
  [/\b(handcuff\w*|tied up|tie me|tie you|blindfold\w*)\b/i, 'restraint'],
  [/\byour (hair|beard|chest|height|build|skin|coat|shirt|boots|dress)\b/i, "the player's body or clothes"],
  [/\b(jealous\w*|my rival|the only one for)\b/i, 'a jealous line'],
  [/\b(canon|franchise|stand-in|bar is full|romance bar)\b/i, "the writers' or the game's words"],
]
/** Her romance bar has a name on the game's screens. Nobody in a story says it (the canon's `pages/duality.md`). */
const BAR: Readonly<Record<Game, RegExp>> = { farm: /(?<![A-Za-z])Sparks?(?![a-z])/, quest: /(?<![A-Za-z])Vows?(?![a-z])/, cyberpunk: /(?<![A-Za-z])Morale(?![a-z])/ }
const HE = /\b(he|him|his|himself)\b/i
/** The Heroine's own past is hers. These claim one: "my" when she says it, "her" when anyone else does. */
const CLAIMS = (hers: boolean) => new RegExp(`\\b${hers ? 'my' : 'her'} (${KIN})\\b`, 'i')
const KIN = 'mother|father|mum|dad|parents|sister|brother|aunt|uncle|grandmother|grandfather|family|husband|wife|ex'

/** Each book's own names, from the canon's names register (uma-canon/registers/names.json): in the folder UMA_CANON names,
 * else in the uma-canon beside this checkout or above it. Without the canon (as in CI) there's nothing to check names against. */
export function nameOwners(): Record<string, string[]> {
  const register = (canon: string) => join(canon, 'registers', 'names.json')
  let at = process.env.UMA_CANON ? register(resolve(process.env.UMA_CANON)) : ''
  for (let dir = dirname(fileURLToPath(import.meta.url)); !at; dir = dirname(dir)) {
    if (existsSync(register(join(dirname(dir), 'uma-canon')))) at = register(join(dirname(dir), 'uma-canon'))
    else if (dirname(dir) === dir) return {}
  }
  return existsSync(at) ? (JSON.parse(readFileSync(at, 'utf8')) as { owners: Record<string, string[]> }).owners : {}
}
/** Whose names are whose, as the canon's register calls the games. */
export const OWNER: Readonly<Record<Game, string>> = { farm: 'farm', quest: 'quest', cyberpunk: 'cyber' }

export function checkRoad(road: Road, owners: Record<string, string[]> = nameOwners(), festivals?: ReadonlySet<string>): { findings: Finding[]; measures: Measures; repeated: { phrase: string; count: number }[] } {
  const { game, book, pieces } = road
  const findings: Finding[] = []
  const add = (piece: string, rule: string, detail: string) => findings.push({ game, piece, rule, detail })
  const sheet = beats(game)
  const byId = new Map(pieces.map((piece) => [piece.id, piece]))
  const wanted = new Map([...sheet, ...askedOf(game)].map((beat) => [beat.id, beat]))

  for (const beat of sheet) if (!byId.has(beat.id)) add(beat.id, 'missing', beat.does)
  const seen = new Set<string>()
  for (const piece of pieces) {
    if (seen.has(piece.id)) add(piece.id, 'twice', 'the same piece is written twice')
    seen.add(piece.id)
    const beat = wanted.get(piece.id)
    if (!beat) { add(piece.id, 'unknown', "isn't on the beat sheet"); continue }
    if (piece.scene.does !== undefined) add(piece.id, 'does', 'only a law names what it does')
    checkPiece(piece, beat, book, byId, add)
  }

  // The first ten minutes (docs/ecosystem/roadmap.md): a choice inside the first minute, a fight inside three.
  const [first, second] = [byId.get('opening-1'), byId.get('opening-2')]
  if (first && second) {
    const choice = before(first.scene.steps, 'choice'), fight = longest(first.scene.steps) + before(second.scene.steps, 'battle')
    if (choice > PACE.choice) add('opening-1', 'pace', `${choice} words before the first choice, not ${PACE.choice} at most`)
    if (fight > PACE.fight) add('opening-2', 'pace', `${fight} words before the first fight, not ${PACE.fight} at most`)
  }

  checkVoices(road, wanted, add)
  checkCampaign(road, add)
  checkWorld(road, add)

  const foreign = Object.entries(owners).filter(([owner]) => owner !== OWNER[game]).flatMap(([, list]) => list)
  const written = [...pieces, ...VOICED.flatMap((temper) => road.voices?.[temper] ?? []), ...road.campaign ?? [], ...road.world ?? []]
  for (const piece of written) for (const step of walk(piece.scene.steps)) for (const text of textsOf(step)) {
    for (const name of foreign) if (new RegExp(`(?<![A-Za-z])${name}s?(?![a-z])`).test(text)) add(piece.id, 'name', `"${name}" belongs to another book`)
  }

  if (road.days) checkDays(road.days, foreign, add)
  checkFairs(game, road.fairs ?? [], foreign, add, festivals)

  findings.push(...measured(game, book, pieces, 'the road'))
  const scenes = pieces.map((piece) => piece.scene.steps)
  return { findings, measures: measure(scenes), repeated: repeats(scenes, MOST_REPEATS) }
}

/** voice.md's numbers, over a whole road. */
function measured(game: Game, book: Book, pieces: readonly ParsedPiece[], where: string, looser = 0): Finding[] {
  const found: Finding[] = []
  const add = (detail: string) => found.push({ game, piece: where, rule: 'voice', detail })
  const scenes = pieces.map((piece) => piece.scene.steps), measures = measure(scenes), target = TARGETS[game]
  const percent = (value: number) => `${(value * 100).toFixed(1)}%`
  if (measures.narration < target.narration[0] || measures.narration > target.narration[1]) add(`narration is ${percent(measures.narration)}, not ${percent(target.narration[0])}–${percent(target.narration[1])}`)
  // One woman may say less than her book does on average, or more. All of them together may not.
  const [least, most] = [target.line[0] - looser, target.line[1] + looser / 2]
  if (measures.line < least || measures.line > most) add(`the average spoken line is ${measures.line.toFixed(1)} words, not ${least}–${most}`)
  if (measures.short < target.short) add(`${percent(measures.short)} of spoken lines are eight words or fewer, not ${percent(target.short)}`)
  if (measures.iCan > MOST_I_CAN) add(`${percent(measures.iCan)} of lines open "I can"`)
  for (const { phrase, count } of repeats(scenes, MOST_REPEATS)) if (count > 10 || !book.refrains?.includes(phrase)) add(`"${phrase}" is said ${count} times`)
  return found
}

type Add = (piece: string, rule: string, detail: string) => void
/** `more` is the tokens this kind of piece may use besides the road's. */
function checkPiece(piece: ParsedPiece, beat: Beat, book: Book, byId: Map<string, ParsedPiece>, add: Add, more: readonly string[] = []) {
  const { steps, place } = piece.scene
  const all = [...walk(steps)]
  const count = longest(steps)
  if (count < beat.words[0] || count > beat.words[1]) add(piece.id, 'length', `${count} words, not ${beat.words.join('–')}`)
  if (place !== 'here' && !book.places.some((entry) => entry.id === place)) add(piece.id, 'place', `no place called ${place}`)

  // The engine plays an effect with the next line, so one after the last line is never heard.
  if ('sound' in steps.at(-1)!) add(piece.id, 'sound', 'a sound after the last line is never heard')
  if (beat.battle && !all.some((step) => 'battle' in step)) add(piece.id, 'battle', 'the first fight is missing')
  // A fight has room for one line at a time, and the game goes by who says it.
  if (beat.asked && beat.part === 'battle') {
    const [only] = steps
    if (steps.length !== 1 || !only || !('say' in only)) add(piece.id, 'line', 'is one line, and somebody says it')
    else if (beat.id === BESIDE ? only.say === 'her' : only.say !== 'her') add(piece.id, 'line', beat.id === BESIDE ? 'is said by whoever takes the second rig, and never by her' : 'is hers to say')
  }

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
        if (!((TOKENS as readonly string[]).includes(plain) || more.includes(word!)) || (verbs.length && (plain !== 'they' || verbs.length !== 2))) add(piece.id, 'token', `{${token}} isn't a token`)
      }
      if (/[{}]/.test(text.replace(/\{[^{}]*\}/g, ''))) add(piece.id, 'token', `an open bracket in "${text}"`)
      // The first verb in an agreement token is always the one the player sees.
      const verb = /\{they\} (?:is|was|has|does|doesn't|isn't|wasn't|hasn't|likes|looks|wants|needs|knows|thinks|makes|says|gets|goes|walks)\b|\{they\}['’]s\b/i.exec(text.replace(/\{they\|([^{}|]+)\|[^{}|]+\}/gi, '{they} $1'))
      if (verb) add(piece.id, 'token', `"${verb[0]}" doesn't agree with they`)
      for (const [pattern, why] of NEVER) { const hit = pattern.exec(text); if (hit) add(piece.id, 'lines', `"${hit[0]}": ${why}`) }
      const he = HE.exec(text)
      if (he && !piece.he) add(piece.id, 'lines', `"${he[0]}" could point at the player. Say who with "% he = …"`)
      const claim = CLAIMS('say' in step && step.say === 'her').exec(text)
      if (claim) add(piece.id, 'claims', `"${claim[0]}" says something only her own story may say`)
    }
    if ('show' in step && step.show?.kind !== 'splash') add(piece.id, 'art', 'a road only asks for a full picture of her')
    if ('when' in step) checkWhen(piece, step, byId, add)
  }
  // A night ends at the threshold, and nothing else does. Nothing is written past it.
  const door = steps.findIndex((step) => 'door' in step)
  if (all.some((step) => 'door' in step) && (door < 0 || !beat.id.endsWith('/night'))) add(piece.id, 'door', 'only a date’s night closes the door, and never inside an answer')
  else if (door >= 0 && steps.slice(door + 1).some((step) => !('earn' in step || 'note' in step))) add(piece.id, 'door', 'goes on after the door closes')
  for (const run of flatRuns(steps)) add(piece.id, 'rhythm', `three lines the same length: ${run}`)
}

/** Another temperament's version is the same scene to everybody else, so nothing that asks about it later can tell. */
function checkVoices({ game, book, pieces, voices = {} }: Road, sheet: ReadonlyMap<string, Beat>, report: Add) {
  const theirs = new Map(pieces.map((piece) => [piece.id, piece]))
  const shape = (piece: ParsedPiece) => [...walk(piece.scene.steps)].flatMap((step) => ('choice' in step ? [`? ${step.choice}: ${step.options.map((option) => option.id).join(', ')}`] : 'earn' in step ? [step.earn] : 'battle' in step ? ['a fight'] : [])).join(' · ')
  const said = (piece: ParsedPiece) => [...walk(piece.scene.steps)].flatMap((step) => ('say' in step && step.say === 'her' && words(step.line).length > 3 ? [words(step.line).join(' ').toLowerCase()] : []))
  const heard = new Map(pieces.flatMap((piece) => said(piece).map((line) => [line, 'bold'] as [string, string])))
  for (const temper of VOICED) {
    const seen = new Set<string>()
    for (const piece of voices[temper] ?? []) {
      const add: Add = (_, rule, detail) => report(`${temper}/${piece.id}`, rule, detail)
      const beat = sheet.get(piece.id), everyones = theirs.get(piece.id)
      if (seen.has(piece.id)) add('', 'twice', 'the same piece is written twice')
      seen.add(piece.id)
      if (!beat || !everyones) { add('', 'unknown', beat ? "the road hasn't got this piece" : "isn't on the beat sheet"); continue }
      checkPiece(piece, beat, book, theirs, add)
      if (shape(piece) !== shape(everyones)) add('', 'shape', `it goes "${shape(piece)}", and everyone else's goes "${shape(everyones)}"`)
      if (piece.id === BESIDE && piece.scene.cast.join() !== everyones.scene.cast.join()) add('', 'shape', `${piece.scene.cast.join()} says it, and in everyone else's it's ${everyones.scene.cast.join()}`)
      if (piece.scene.place !== everyones.scene.place) add('', 'shape', `it's set in ${piece.scene.place}, and everyone else's in ${everyones.scene.place}`)
      for (const line of said(piece)) {
        const other = heard.get(line)
        if (other && other !== temper) add('', 'voice', `${other} says a line of hers word for word`)
        heard.set(line, temper)
      }
    }
    // A file of hers is short, and its one-line pieces have no narration to share, so only its scenes are measured.
    const scenes = (voices[temper] ?? []).filter(({ id }) => !/^(?:perk|battle)\//.test(id))
    if (scenes.length) for (const { rule, detail } of measured(game, book, scenes, '', 5)) report(`the ${temper} voice`, rule, detail)
  }
}

const plain = (id: string, does: string, words: [number, number], more: Partial<Beat> = {}): Beat => ({ id, part: 'ending', does, words, ...more })

/** The campaign: a chapter is a card and its scenes. What's there has to be whole, and what isn't is only counted. */
function checkCampaign({ game, book, campaign = [] }: Road, add: Add) {
  const all = new Map(campaign.map((piece) => [piece.id, piece])), known = new Set<string>()
  const whose = (id: string) => CHAPTERS[game].find((chapter) => chapter.id === id.split('/')[1])?.per
  const check = (id: string, beat: Beat) => { const piece = all.get(id); known.add(id); if (piece) { checkPiece(piece, beat, book, all, add, CAST_TOKENS); sayNoBar(game, piece, add) } }
  for (const chapter of CHAPTERS[game]) {
    const card = all.get(`chapter/${chapter.id}`), parts = chapter.scenes.map((scene) => `chapter/${chapter.id}/${scene.id}`)
    known.add(`chapter/${chapter.id}`)
    if (card) {
      if (card.scene.steps.length !== 2 || !card.scene.steps.every((step) => 'narrate' in step)) add(card.id, 'card', 'a chapter needs two lines: what the journal says, and one thread home')
      for (const part of parts) if (!all.has(part)) add(part, 'missing', 'the chapter has a card, so it needs all its scenes')
    } else if (parts.some((part) => all.has(part))) add(`chapter/${chapter.id}`, 'missing', 'the chapter has scenes, so it needs its card')
    chapter.scenes.forEach((scene, i) => {
      const id = parts[i]!, piece = all.get(id)
      check(id, plain(id, scene.does, scene.words, { ...(scene.choice && { choice: true }), ...(scene.battle && { battle: true }) }))
      if (!piece) return
      const fights = [...walk(piece.scene.steps)].flatMap((step) => ('battle' in step ? [step.battle] : []))
      if (scene.battle ? fights.join() !== scene.battle : fights.length) add(id, 'battle', scene.battle ? `needs one fight, called ${scene.battle}` : 'has a fight its chapter doesn’t')
    })
    for (const piece of [card, ...parts.map((part) => all.get(part))]) if (piece) {
      checkCast(piece, chapter, add)
      // Everybody plays these, so a chapter can't know how close anyone is, or ask about somebody else's chapter.
      for (const step of walk(piece.scene.steps)) if ('when' in step && !(step.when.startsWith('choice/chapter/') && whose(step.when.slice(7)) === chapter.per)) add(piece.id, 'when', `"${step.when}": a chapter only asks about choices, in chapters that are the same people's`)
    }
  }
  for (const [kind, count] of Object.entries(CHATS[game])) for (let n = 1; n <= count; n++) {
    const id = `chat/${kind}/${n}`, piece = all.get(id)
    check(id, plain(id, 'A few lines between them. Free, and it turns once', [30, 170]))
    if (piece) for (const step of walk(piece.scene.steps)) if ('when' in step || 'battle' in step) add(id, 'chat', 'a chat asks about nothing and has no fight')
    if (kind !== 'five' && piece) for (const who of ['a', 'b']) if (!piece.scene.cast.includes(who)) add(id, 'cast', `${who} never speaks`)
  }
  for (const beat of RECORD) {
    const id = `record/${beat.id}`, piece = all.get(id)
    check(id, plain(id, beat.does, beat.words))
    if (!piece) continue
    if (piece.scene.place === 'here') add(id, 'place', 'needs a @place: nobody’s with you, so "here" is nowhere')
    const steps = [...walk(piece.scene.steps)], nobody = ['her', 'work', ...ALLIES, ...CAST_TOKENS] as readonly string[]
    for (const word of new Set([...piece.scene.cast, ...steps.flatMap((step) => textsOf(step).flatMap(tokensIn))])) if (nobody.includes(word)) add(id, 'cast', `${word} isn't here`)
    for (const step of steps) {
      if ('battle' in step) add(id, 'battle', 'has a fight, and it’s a beat between two things')
      if ('when' in step && !(step.when.startsWith('choice/chapter/') && whose(step.when.slice(7)) === 'game')) add(id, 'when', `"${step.when}": it only asks about choices in the game's own chapters`)
      for (const text of textsOf(step)) if (/\bprisms?\b/i.test(text)) add(id, 'lines', 'names the record, and nobody inside a world does')
    }
  }
  for (const { id } of campaign) if (!known.has(id)) add(id, 'unknown', "isn't on the campaign's sheet")
  if (all.size !== campaign.length) add('the campaign', 'twice', 'a piece is written twice')
}
/** Who and what a chapter may name depends on whose it is: only a pair has a sister party, and only some have a foe. */
function checkCast(piece: ParsedPiece, { per, foes = [] }: ChapterBeat, add: Add) {
  const may = new Set<string>([
    ...(per === 'party' || per === 'pair' ? ['party'] : []), ...(per === 'game' ? [] : ['home']), ...(per === 'pair' ? ['sister', 'sister2', 'sisterparty', ...(foes.includes('lieutenant') ? ['lieutenant2'] : [])] : []),
    ...foes, ...(foes.includes('queen') ? ['queen2'] : []),
  ])
  const used = new Set([...piece.scene.cast, ...[...walk(piece.scene.steps)].flatMap((step) => textsOf(step).flatMap(tokensIn))])
  for (const word of used) if ((CAST_TOKENS as readonly string[]).includes(word) && !may.has(word)) add(piece.id, 'cast', `${word} isn't in a chapter like this`)
}
function sayNoBar(game: Game, piece: ParsedPiece, add: Add) {
  for (const step of walk(piece.scene.steps)) for (const text of textsOf(step)) if (BAR[game].test(text)) add(piece.id, 'bar', 'names her romance bar: no scene does')
}

function checkWorld({ game, book, world = [] }: Road, add: Add) {
  const sheet = new Map(worldOf(game).map((beat) => [beat.id, beat])), seen = new Set<string>()
  for (const piece of world) {
    const beat = sheet.get(piece.id)
    if (seen.has(piece.id)) add(piece.id, 'twice', 'the same piece is written twice')
    seen.add(piece.id)
    if (!beat) { add(piece.id, 'unknown', "isn't a line any game asked for"); continue }
    checkPiece(piece, plain(beat.id, beat.does, beat.words), book, new Map(), add, piece.id.startsWith('foe/') ? ['foe', 'home'] : piece.id.startsWith('teller/') ? ['home', 'who', 'whom'] : ['home'])
    sayNoBar(game, piece, add)
    // There's no Heroine here to be named. On the road one of the five says her bark, and the game picks which, so she's
    // the one who may speak, and still nobody names her.
    const hers = ['her', 'work', ...ALLIES] as readonly string[], bark = BARK.test(piece.id), [only] = piece.scene.steps
    for (const word of new Set([...(bark ? [] : piece.scene.cast), ...[...walk(piece.scene.steps)].flatMap((step) => textsOf(step).flatMap(tokensIn))])) if (hers.includes(word)) add(piece.id, 'cast', `${word} isn't here`)
    const one = piece.scene.steps.length === 1
    if (piece.id.startsWith('foe/') && !(one && 'say' in only! && only.say === 'foe')) add(piece.id, 'line', 'is one line, and "foe" says it')
    if (bark && !(one && 'say' in only! && only.say === 'her')) add(piece.id, 'line', 'is one line, and "her" says it: whichever of the five has that Manner')
    // The fight shows its first line and nothing after it. The road's talker is told the same way, with what she says in quotes,
    // and so are the castle's moments.
    if (/^(?:teller|thing|hint|road\/(?:talker|castle))\//.test(piece.id) && !(one && 'narrate' in only!)) add(piece.id, 'line', 'is one line, told by nobody')
    // A Quest law may name the kind of Law it does, and nothing else names a kind (uma-platform#467).
    const { does } = piece.scene
    if (does !== undefined && !/^law\/\d+$/.test(piece.id)) add(piece.id, 'does', 'only a law names what it does')
    else if (does !== undefined && !(LAW_KINDS as readonly string[]).includes(does)) add(piece.id, 'does', `"${does}" isn't a kind of Law: ${LAW_KINDS.join(', ')}`)
  }
}

/** What isn't written yet, by kind and count. Never by its words: this is read in public. */
export interface Missing { kind: string; have: number; of: number; /** The road's own pieces: without one, the check fails. */ needed?: true }
export function missing(road: Road): Missing[] {
  const { game } = road, count = (have: Iterable<{ id: string }>, ids: readonly string[]) => { const there = new Set([...have].map(({ id }) => id)); return ids.filter((id) => there.has(id)).length }
  const row = (kind: string, have: Iterable<{ id: string }>, ids: readonly string[], needed = false): Missing => ({ kind, have: count(have, ids), of: ids.length, ...(needed && { needed: true as const }) })
  const asked = askedOf(game), world = worldOf(game), chapters = CHAPTERS[game]
  const answers = road.pieces.filter(({ id }) => id.startsWith('talk/')).flatMap((piece) => [...walk(piece.scene.steps)].flatMap((step) => ('choice' in step ? step.options : [])))
  return [
    row('the road', road.pieces, beats(game).map(({ id }) => id), true),
    row('moods and news', [...road.days?.tells ?? [], ...road.days?.news ?? []], [...DAY_MOODS.map((mood) => `tell/${mood}`), ...Array.from({ length: NEWS }, (_, i) => `news/${i + 1}`)], true),
    ...VOICED.map((temper) => row(`the ${temper} temperament`, road.voices?.[temper] ?? [], voicesOwn(game))),
    { kind: 'talk answers with a way', have: answers.filter((option) => option.way).length, of: answers.length },
    row('her lines in a fight', road.pieces, asked.filter(({ part }) => part === 'battle').map(({ id }) => id)),
    ...(asked.some(({ id }) => id === 'reckoning') ? [row('her reckoning', road.pieces, ['reckoning'])] : []),
    row('campaign chapters', road.campaign ?? [], chapters.map(({ id }) => `chapter/${id}`)),
    row('campaign scenes', road.campaign ?? [], chapters.flatMap(({ id, scenes }) => scenes.map((scene) => `chapter/${id}/${scene.id}`))),
    row('chats', road.campaign ?? [], Object.entries(CHATS[game]).flatMap(([kind, n]) => Array.from({ length: n }, (_, i) => `chat/${kind}/${i + 1}`))),
    row('the record’s scenes', road.campaign ?? [], RECORD.map(({ id }) => `record/${id}`)),
    row('foes’ lines', road.world ?? [], world.filter(({ id }) => id.startsWith('foe/')).map(({ id }) => id)),
    row('towns, roads, tellers and briefs', road.world ?? [], world.filter(({ id }) => !id.startsWith('foe/')).map(({ id }) => id)),
  ]
}
/** Where a temperament shows most: the spine, her invitations, and what she says in a fight. The rest borrows bold's. */
export const voicesOwn = (game: Game): string[] => ['met', 'friend-1', 'friend-2', 'friend-3', 'trusted', 'courtship', 'true-love', 'ending', ...Array.from({ length: 7 }, (_, i) => `date/${i + 1}/invite`), ...TIERS.slice(1).map((tier) => `perk/${tier}`),
  ...askedOf(game).filter(({ part }) => part === 'battle').map(({ id }) => id)]

/** The small lines: all of them there, short enough for a morning page, and inside the same lines as the scenes. */
function checkDays(days: Days, foreign: readonly string[], add: (piece: string, rule: string, detail: string) => void) {
  for (const mood of DAY_MOODS) if (days.tells.filter((tell) => tell.id === `tell/${mood}`).length !== 1) add(`tell/${mood}`, 'missing', 'one for each mood')
  for (let n = 1; n <= NEWS; n++) if (days.news.filter((news) => news.id === `news/${n}`).length !== 1) add(`news/${n}`, 'missing', 'one of each')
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
    const he = HE.exec(text)
    if (he) add(id, 'lines', `"${he[0]}" could point at the player`)
    const claim = CLAIMS(false).exec(text) ?? CLAIMS(true).exec(text)
    if (claim) add(id, 'claims', `"${claim[0]}" says something only her own story may say`)
    for (const name of foreign) if (new RegExp(`(?<![A-Za-z])${name}s?(?![a-z])`).test(text)) add(id, 'name', `"${name}" belongs to another book`)
  }
  for (const { id, data } of days.news) for (const who of ['{a}', '{b}']) if (!data.days.join(' ').includes(who)) add(id, 'token', `${who} is never in it`)
}

/** The festivals' own stalls and dusk: Life puts them on the screen as they are, so they're whole or they aren't there. */
function checkFairs(game: Game, fairs: readonly Fair[], foreign: readonly string[], add: Add, festivals?: ReadonlySet<string>) {
  const seen = new Set<string>()
  for (const fair of fairs) {
    const { id, data: { stalls, dusk } } = fair
    if (festivals && !festivals.has(id.slice('fair/'.length))) add(id, 'festival', 'is for no festival in this game’s calendar')
    if (seen.has(id)) add(id, 'twice', 'the same festival is written twice')
    seen.add(id)
    if (stalls.length !== FAIR_STALLS) add(id, 'missing', `${stalls.length} stalls, not ${FAIR_STALLS}`)
    if (dusk.picks.length !== FAIR_PICKS) add(id, 'missing', `${dusk.picks.length} answers at dusk, not ${FAIR_PICKS}`)
    if (new Set(stalls.map(([name]) => name)).size !== stalls.length) add(id, 'twice', 'two stalls have one name')
    if (new Set(dusk.picks).size !== dusk.picks.length) add(id, 'choice', 'two answers at dusk are the same')
    for (const [name, , alone] of stalls) if (!alone.includes('{met}')) add(id, 'token', `{met} is never at ${name}`)
    for (const { text, most, tokens } of fairLines(fair)) {
      if (words(text).length > most) add(id, 'length', `"${text}" is over ${most} words`)
      for (const token of tokensIn(text)) if (!tokens.includes(token)) add(id, 'token', `{${token}} isn't filled here`)
      if (/[{}]/.test(text.replace(/\{[^{}]*\}/g, ''))) add(id, 'token', `an open bracket in "${text}"`)
      for (const [pattern, why] of NEVER) { const hit = pattern.exec(text); if (hit) add(id, 'lines', `"${hit[0]}": ${why}`) }
      const he = HE.exec(text), claim = CLAIMS(false).exec(text) ?? CLAIMS(true).exec(text)
      if (he) add(id, 'lines', `"${he[0]}" could point at the player`)
      if (claim) add(id, 'claims', `"${claim[0]}" says something only her own story may say`)
      if (BAR[game].test(text)) add(id, 'bar', 'names her romance bar: no line does')
      for (const name of foreign) if (new RegExp(`(?<![A-Za-z])${name}s?(?![a-z])`).test(text)) add(id, 'name', `"${name}" belongs to another book`)
    }
  }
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
  if ('note' in step) return [step.note, ...(step.thread ? [step.thread] : [])]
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
