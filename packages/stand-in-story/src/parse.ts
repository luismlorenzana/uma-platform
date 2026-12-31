// The road format: plain text a writer can read aloud, compiled to the contract's scenes. docs in README.md.
//
//   # met | A gross of bulbs          a piece and its title
//   @place lantern-house               where it happens ("here" if left out)
//   @does tolls                        on a Quest law, the kind of Law it does (a header line, like @place)
//   Narration, one paragraph a line.
//   her [shy]: A spoken line, with a mood if it needs one.
//   ? ladder                           a choice, then its options, their replies indented by two
//   - hold | Hold the ladder.
//     her: Thank you.
//   @if piece/opening-2 = played       a condition, its steps indented; @else if there is one
//   - hold [hand] | Hold the ladder.    how you say it, on an answer in a talk: Life reads it
//   % he = Geoffrey the pigeon         who a "he" in this piece is; any other % line is a note
//   @note It rained. | She wants the ladder back.    the journal's line, and one thread home · @door ends a date's night
//   @show splash her bloom · @battle opening · @earn tier/friend · @sound music/tender, effect/door.close, quiet

import { MOODS, SOUND, WAYS, type ArtSlot, type Mood, type Option, type Scene, type Step, type Way } from './contracts.ts'

/** `he` names who a "he" in this piece is, from a "% he = …" note: the checker wants to know it isn't the player. */
export interface ParsedPiece { id: string; title: string; line: number; file: string; he?: string; scene: Scene & { id: string; /** A Quest law's kind (`@does`). */ does?: string } }

export class RoadError extends Error {
  constructor(file: string, line: number, message: string) { super(`${file}:${line} ${message}`) }
}

interface Row { depth: number; text: string; line: number }

const SAY = /^([a-z][a-z0-9-]*)(?: \[([a-z-]+)\])?: (.+)$/
const OPTION = /^- ([a-z0-9-]+)(?: \[([a-z-]+)\])? \| (.+)$/

export function parseRoad(text: string, file: string, cast: ReadonlySet<string>): ParsedPiece[] {
  const pieces: ParsedPiece[] = []
  let rows: Row[] = []
  let head: { id: string; title: string; line: number; he?: string } | undefined
  const close = () => {
    if (!head) return
    let place = 'here', does: string | undefined
    // The header lines, in either order: where it happens, and what a law does.
    for (let first = rows[0]; first?.depth === 0 && /^@(?:place|does) /.test(first.text); first = rows[0]) {
      const [, key, value] = /^@(place|does) (.+)$/.exec(first.text)!
      if (key === 'place') place = value!.trim(); else does = value!.trim()
      rows.shift()
    }
    const steps = parseSteps(rows, file, cast)
    if (!steps.length) throw new RoadError(file, head.line, `${head.id} is empty`)
    pieces.push({ ...head, file, scene: { id: head.id, title: head.title, place, cast: castOf(steps), steps, ...(does && { does }) } })
  }
  text.split(/\r?\n/).forEach((raw, index) => {
    const line = index + 1
    const he = /^% he = (.+)$/.exec(raw)
    if (he && head) { head.he = he[1]!.trim(); return }
    if (!raw.trim() || raw.startsWith('%')) return
    const title = /^# (\S+) \| (.+)$/.exec(raw)
    if (title) { close(); head = { id: title[1]!, title: title[2]!.trim(), line }; rows = []; return }
    if (raw.startsWith('#')) throw new RoadError(file, line, 'a piece needs "# id | Title"')
    if (!head) throw new RoadError(file, line, 'text before the first piece')
    const indent = raw.length - raw.trimStart().length
    if (indent % 2) throw new RoadError(file, line, 'indent by two spaces')
    rows.push({ depth: indent / 2, text: raw.trim(), line })
  })
  close()
  return pieces
}

function parseSteps(rows: Row[], file: string, cast: ReadonlySet<string>): Step[] {
  const steps: Step[] = []
  const depth = rows[0]?.depth ?? 0
  let at = 0
  const block = (): Row[] => {
    const from = at
    while (at < rows.length && rows[at]!.depth > depth) at++
    return rows.slice(from, at)
  }
  while (at < rows.length) {
    const row = rows[at]!
    if (row.depth !== depth) throw new RoadError(file, row.line, 'indented under nothing')
    const fail = (message: string): never => { throw new RoadError(file, row.line, message) }
    at++

    if (row.text.startsWith('? ')) {
      const options: Option[] = []
      while (at < rows.length && rows[at]!.depth === depth && rows[at]!.text.startsWith('- ')) {
        const option = OPTION.exec(rows[at]!.text)
        if (!option) throw new RoadError(file, rows[at]!.line, 'an option needs "- id | What the player does."')
        const way = option[2]
        if (way && !(WAYS as readonly string[]).includes(way)) throw new RoadError(file, rows[at]!.line, `no way called "${way}": ${WAYS.join(', ')}`)
        at++
        options.push({ id: option[1]!, label: option[3]!, ...(way && { way: way as Way }), then: parseSteps(block(), file, cast) })
      }
      steps.push({ choice: row.text.slice(2).trim(), options })
      continue
    }
    if (row.text.startsWith('@')) {
      const [word, ...rest] = row.text.slice(1).split(' ')
      const value = rest.join(' ')
      if (word === 'if') {
        const test = /^(\S+) = (\S+)$/.exec(value)
        if (!test) return fail('@if needs "what = value"')
        const step: Extract<Step, { when: string }> = { when: test[1]!, is: test[2]!, then: parseSteps(block(), file, cast) }
        if (at < rows.length && rows[at]!.depth === depth && rows[at]!.text === '@else') { at++; step.else = parseSteps(block(), file, cast) }
        steps.push(step)
      } else if (word === 'show') {
        const [kind, subject, look] = rest
        if (!kind || !subject) return fail('@show needs a kind and a subject')
        steps.push({ show: { kind: kind as ArtSlot['kind'], subject, ...(look ? { look } : {}) } })
      } else if (word === 'sound') {
        if (!SOUND.test(value)) return fail(`no sound called "${value}": it's music/, place/, effect/ or ui/ and a name, or quiet`)
        steps.push({ sound: value as Extract<Step, { sound: unknown }>['sound'] })
      } else if (word === 'battle' && value) steps.push({ battle: value })
      else if (word === 'earn' && value) steps.push({ earn: value as Extract<Step, { earn: unknown }>['earn'] })
      else if (word === 'door' && !value) steps.push({ door: true })
      else if (word === 'note' && value) { const [note, thread] = value.split(' | '); steps.push({ note: note!, ...(thread && { thread }) }) }
      else fail(`unknown direction @${word}`)
      continue
    }
    if (row.text.startsWith('- ')) fail('an option outside a choice')
    const say = SAY.exec(row.text)
    if (say) {
      const [, who, mood, line] = say
      if (!cast.has(who!)) fail(`"${who}" isn't in this book's cast`)
      if (mood && !(MOODS as readonly string[]).includes(mood)) fail(`no mood called "${mood}"`)
      steps.push({ say: who!, line: line!, ...(mood ? { mood: mood as Mood } : {}) })
      continue
    }
    // A line that lost its line break: "She waits. her: Well?"
    const glued = /(?:^|[.!?…*] )([a-z][a-z0-9-]*)(?: \[[a-z-]+\])?: /.exec(row.text)
    if (glued && cast.has(glued[1]!)) fail(`"${glued[1]}:" is stuck inside a narration`)
    steps.push({ narrate: row.text })
  }
  return steps
}

/** Every step, in order, branches included. */
export function* walk(steps: readonly Step[]): Generator<Step> {
  for (const step of steps) {
    yield step
    if ('choice' in step) for (const option of step.options) yield* walk(option.then ?? [])
    if ('when' in step) { yield* walk(step.then); yield* walk(step.else ?? []) }
  }
}

function castOf(steps: readonly Step[]): string[] {
  return [...new Set([...walk(steps)].flatMap((step) => ('say' in step ? [step.say] : [])))]
}
