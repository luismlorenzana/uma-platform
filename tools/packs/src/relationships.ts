import { DATE_LOOKS, readScene, type Game, type Piece, type Scene, type Step, type DateCard } from '@luismlorenzana/uma-engine'
import { DATE_KINDS } from '../../../packages/life/src/tuning.ts'
import { grantSteps, type Agreement } from './books/milestones.ts'
import type { CheckedFile } from './books.ts'
import { parseRoad, walk } from '../../../packages/stand-in-story/src/parse.ts'
import { parseDays } from '../../../packages/stand-in-story/src/days.ts'
import { authoredScene, roadId } from './books/pieces.ts'

export const branches = ['together', 'invite', 'night', 'not-tonight', 'morning'] as const

/** An invitation has one decision. Her answer belongs inside its arm and must finish before Life changes stage. */
export function invitation(scene: Scene) {
  const asks = [...walk(scene.steps)].filter(step => 'choice' in step)
  const ask = asks[0]
  if (asks.length !== 1 || !ask || !scene.steps.includes(ask) || ask.options.length !== 2) throw Error('Ambiguous invitation')
  for (const answer of ['stay', 'not-tonight']) {
    const arm = ask.options.find(option => option.id === answer)
    const reply = arm?.then?.find(step => 'say' in step)
    if (!reply || !('say' in reply) || reply.say !== 'her') throw Error('Missing invitation reply')
    const result = readScene(scene, { [ask.choice]: answer })
    const position = result.beats.findIndex(beat => beat.kind === 'choice' && beat.picked === answer)
    const first = result.beats[position + 1]
    const voiced = result.beats.slice(position + 1).find(beat => beat.kind === 'say')
    if (!voiced || voiced.line !== reply.line) throw Error('Invitation reply lost in playback')
    if (!result.whole || position < 0 || !first || (first.kind !== 'say' && first.kind !== 'narrate')) throw Error('Missing first reply')
  }
  return ask
}

export interface RoadInput {
  owner: string
  roads: readonly string[]
  lines: readonly string[]
}

export function relationship(input: RoadInput, people: ReadonlySet<string>) {
  const { owner, roads, lines } = input
  if (!people.has(owner)) throw Error('Unregistered relationship owner')
  const pieces = new Map<string, Piece>()
  const add = (key: string, piece: Piece) => {
    if (pieces.has(key)) throw Error('Duplicate relationship address')
    pieces.set(key, piece)
  }
  for (const text of roads) {
    const rows = parseRoad(text, 'relationship', new Set(['her', owner]))
    if (!rows.length) throw Error('Empty road')
    for (const { id, scene } of rows) {
      const { id: local, ...data } = scene
      if (local !== id || !/^[a-z0-9-]+(?:\/[a-z0-9-]+)*$/.test(id)) throw Error('Invalid scene address')
      data.cast = [...new Set(data.cast.map(actor => actor === 'her' ? owner : actor))]
      const at = roadId(owner, id)
      const day = /^date\/[1-7]\/(together|invite|night|not-tonight|morning)$/.exec(id)
      if (id.startsWith('date/') && !day) throw Error('Invalid date address')
      if (day?.[1] === 'invite') invitation(data)
      if (day?.[1] === 'night') {
        const close = data.steps.at(-1)
        if (!close || !('door' in close) || [...walk(data.steps)].filter(step => 'door' in step).length !== 1)
          throw Error('Missing or misplaced night boundary')
        data.time = 'night'
      } else if ([...walk(data.steps)].some(step => 'door' in step)) throw Error('Door outside a night')
      if (id.startsWith('perk/') || id.startsWith('battle/')) {
        const line = data.steps[0]
        if (data.steps.length !== 1 || !line || !('say' in line)) throw Error('Expected one personal line')
        add(id, { id: at, kind: 'line', source: 'authored', data: line })
      } else add(id, authoredScene(at, data))
    }
  }
  for (const text of lines) {
    const days = parseDays(text, 'relationship')
    if (days.news.length || !days.tells.length) throw Error('Expected personal mood records')
    for (const { id, data } of days.tells) add(id, { id: roadId(owner, id), kind: 'tell', source: 'authored', data })
  }
  return pieces
}


/** Native dates contain more than the outing. Bind one contiguous, reviewed run to the existing activity, never the invitation. */
export function cut(source: unknown, pointers: readonly string[]) {
  const root = pointers[0]?.split('/').slice(0, -1).join('/')
  if (!root || !/^\/body\/(?:events\/\d+|dates\/[a-z0-9-]+)\/steps$/.test(root)) throw Error('Missing native activity')
  let previous = -1
  return pointers.map(pointer => {
    const index = Number(pointer.slice(root.length + 1))
    if (!Number.isSafeInteger(index) || index < 0 || pointer !== root + '/' + index || (previous >= 0 && index !== previous + 1))
      throw Error('Redirected or reordered activity')
    previous = index
    let value: unknown = source
    for (const field of pointer.substring(1).split('/')) {
      if (!value || typeof value !== 'object' || !Object.hasOwn(value, field)) throw Error('Absent native record')
      value = (value as Record<string, unknown>)[field]
    }
    if (!value || typeof value !== 'object' || !('op' in value)) throw Error('Invalid activity')
    return value
  })
}

export function meeting(rows: readonly unknown[], owner: string, title: string) {
  const steps: Step[] = []
  for (const row of rows) {
    if (!row || typeof row !== 'object' || !('op' in row)) throw Error('Missing native step')
    if (row.op === 'action' && 'command' in row && row.command === 'place') {
      if (!('args' in row) || !row.args || typeof row.args !== 'object' || !('place' in row.args) ||
          typeof row.args.place !== 'string' || !row.args.place) throw Error('Unbound native place')
      continue
    }
    if (row.op === 'action' && 'command' in row && row.command === 'play') throw Error('Split play outcomes before release')
    if (!('text' in row) || typeof row.text !== 'string' || !row.text.trim()) throw Error('Unbound native step')
    if (row.op === 'narrate') steps.push({ narrate: row.text })
    else if (row.op === 'speak' && 'speaker' in row && row.speaker === owner) steps.push({ say: 'her', line: row.text })
    else throw Error('Unverified native speaker')
  }
  if (!steps.length) throw Error('Empty activity')
  return { title, place: 'here', cast: [owner], steps } satisfies Scene
}

/** Preview both native outcomes. Do not assign a win to watching, skipping or a game with no result signal. */
export function activityOutcomes(rows: readonly unknown[], owner: string, title: string) {
  const plays = rows.filter(row => row && typeof row === 'object' && 'op' in row && row.op === 'action' &&
    'command' in row && row.command === 'play')
  const play = plays[0]
  if (!plays.length) return { together: meeting(rows, owner, title) }
  if (plays.length !== 1 || !play || typeof play !== 'object' || !('args' in play) || !play.args ||
      typeof play.args !== 'object' || !('play' in play.args)) throw Error('Ambiguous game transition')
  const { game, prompt, good, miss } = play.args.play as Record<string, unknown>
  if (typeof game !== 'string' || !game || typeof prompt !== 'string' || !prompt.trim()) throw Error('Invalid native game')
  const at = rows.indexOf(play)
  const together = meeting(rows.slice(0, at), owner, title)
  const reaction = (arm: unknown): Scene => {
    if (!Array.isArray(arm) || !arm.length) throw Error('Missing play reply')
    const steps: Step[] = arm.map(row => {
      if ((row?.say !== owner && row?.say !== 'her') || typeof row.line !== 'string' || !row.line.trim())
        throw Error('Unverified result voice')
      return { say: 'her', line: row.line }
    })
    if (at + 1 < rows.length) steps.push(...meeting(rows.slice(at + 1), owner, title).steps)
    return { title, cast: [owner], place: 'here', steps }
  }
  return { together, play: { game, prompt, good: reaction(good), miss: reaction(miss) } }
}

/** A road never borrows a different owner's invitation or a stand-in continuation. */
export function completeDates(owner: string, pieces: Map<string, Piece>, cards: ReadonlyMap<number, DateCard>) {
  if (cards.size !== 7) throw Error('Expected seven bound cards')
  for (let n = 1; n <= 7; n++) {
    const key = 'date/' + n
    const card = cards.get(n)
    if (!card?.title?.trim() || !card.dateLook) throw Error('Unreviewed date look or title')
    for (const suffix of branches) {
      const id = key + '/' + suffix
      const row = pieces.get(id)
      if (!row || row.kind !== 'scene' || row.id !== roadId(owner, id) || row.source !== 'authored') throw Error('Broken date join')
    }
    if (pieces.has(key)) throw Error('Duplicate date slot')
    pieces.set(key, { id: roadId(owner, key), kind: 'date', source: 'authored', data: card })
  }
}
/** Only a complete, hash-checked, Review-bound relationship is readable by the release compiler.
 * No lookup in the draft packets. The reviewed copy carries the actual selected activity and eligibility. */
export function reviewedRoad(file: CheckedFile, game: Game, cast: ReadonlyMap<string, number>) {
  const { header, body, schemaVersion } = JSON.parse(file.text)
  if (schemaVersion !== 1 || !header || !body || header.status !== 'current' || header.kind !== 'relationship' ||
      header.id !== file.id || header.act !== 'bonds' || body.game !== game || header.owner !== body.owner ||
      !cast.has(header.owner) || cast.get(header.owner) !== header.party || file.selector) throw Error('Relationship scope mismatch')
  const owner: string = header.owner
  if (!/^[a-z0-9-]+$/.test(owner) || !Number.isInteger(header.party) || header.party < 1 || header.party > 40)
    throw Error('Missing relationship seat')
  if (file.physical !== game + '/book/text/relationships/' + owner + '.json' ||
      !Array.isArray(body.roads) || !body.roads.length || !Array.isArray(body.lines) ||
      ![...body.roads, ...body.lines].every(text => typeof text === 'string' && text.trim()) ||
      !Array.isArray(body.dates) || body.dates.length !== 7) throw Error('Incomplete relationship edition')
  const requested = new Map<string, Agreement>()
  if (!Array.isArray(body.agreements)) throw Error('Review must specify the decision boundaries')
  for (const { scene, choice, yes, later } of body.agreements) {
    if (requested.has(scene) || ![scene, choice, yes, later].every(key => typeof key === 'string' && key.trim())) throw Error('Duplicate or incomplete branch')
    requested.set(scene, { choice, yes, later })
  }
  const compiled = grantSteps(relationship({ owner, roads: body.roads, lines: body.lines }, new Set(cast.keys())), requested)
  const seen = new Set<string>(), cards = new Map<number, DateCard>()
  for (const { n, activity, card } of body.dates) {
    if (!Number.isInteger(n) || n < 1 || n > 7 || cards.has(n) || !activity || typeof activity !== 'string' ||
      seen.has(activity) || !card || !DATE_KINDS.includes(card.kind) || !DATE_LOOKS.includes(card.dateLook) ||
      typeof card.title !== 'string' || !card.title.trim() || !card.place) throw Error('Activity needs its reviewed card')
    seen.add(activity)
    cards.set(n, card)
  }
  completeDates(owner, compiled, cards)
  return [...compiled.values()]
}
