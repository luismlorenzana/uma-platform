import type { Chapter, Earned, Piece, Step } from '@luismlorenzana/uma-engine'
import { join } from 'node:path'
import type { BookContext, Released } from '../books.ts'
import { readJson } from '../homes.ts'
import { authoredChapter, authoredScene, manuscript, note, roadId, sceneCast, scenePlace } from './pieces.ts'

interface QuestOption { id: string; label: string; then?: QuestStep[]; flag?: string | null }
type QuestStep =
  | { narrate: string }
  | { speaker: string; text: string }
  | { choice: string; prompt?: string; options: QuestOption[] }
  | { when: string; then: QuestStep[] }
  | { battle: 'road' | 'objective' }

type ChapterStep = QuestStep
  | { op: 'narrate'; text: string }
  | { op: 'speak'; speaker: string; text: string }
  | { op: 'choice'; form: { key: string }; prompt: string; options: QuestOption[] }
  | { op: 'branch'; condition: string; then: QuestStep[] }
  | { op: 'action'; command: string }

/** Register the book's native instructions before resolving answer references across packed scenes.
 * The book has a generic battle action; a chapter's road and fight slots have distinct encounters. */
function instructions(list: ChapterStep[], kind: string): QuestStep[] | undefined {
  const out: QuestStep[] = []
  for (const row of list) {
    if (!('op' in row)) out.push(row)
    else if (row.op === 'narrate') out.push({ narrate: row.text })
    else if (row.op === 'speak') out.push({ speaker: row.speaker, text: row.text })
    else if (row.op === 'choice' && row.form?.key) out.push({ choice: row.form.key, prompt: row.prompt, options: row.options })
    else if (row.op === 'branch') out.push({ when: row.condition, then: row.then })
    else if (row.op === 'action' && row.command === 'battle' && (kind === 'road' || kind === 'fight'))
      out.push({ battle: kind === 'road' ? 'road' : 'objective' })
    else return undefined
  }
  return out
}

interface QuestChapter extends Pick<Chapter, 'title' | 'act' | 'after' | 'cast' | 'foes' | 'journal' | 'thread'> {
  id: string
  steps: { kind: Chapter['steps'][number]['kind']; scene: string; steps: ChapterStep[] }[]
}
interface RoadScene { place: string; steps: QuestStep[] }
interface QuestRoad {
  key: string
  title: string
  town: string
  road: Record<string, QuestStep[]>
  dates: { any?: RoadScene; work?: RoadScene; married?: RoadScene }
  wedding?: RoadScene
  home?: RoadScene
  defence?: RoadScene
  ending?: RoadScene
  perks: { rank: string; name: string; line: string }[]
}

interface Answer { scene: string; choice: string }
function answers(rows: readonly QuestStep[], scene: string, out: Map<string, Answer>): void {
  for (const step of rows) {
    if ('when' in step) answers(step.then, scene, out)
    if (!('choice' in step)) continue
    for (const option of step.options) {
      if (out.has(option.id)) throw new Error(`${scene}: duplicate Quest answer ${option.id}`)
      out.set(option.id, { scene, choice: step.choice })
      answers(option.then ?? [], scene, out)
    }
  }
}

/** One unbound voice anywhere in a branch holds the whole unit. Keep speaker turns out of narration. */
function voicesReady(rows: readonly QuestStep[], context: BookContext, speaker: (id: string) => string): boolean {
  let ready = true
  for (const step of rows) {
    if ('speaker' in step) {
      const id = speaker(step.speaker)
      if (id === 'player' || (id !== 'her' && !context.byId.has(`person/${id}`))) {
        context.unread(id === 'player' ? 'Quest player attribution' : 'Quest speakers without a person register entry')
        ready = false
      }
    } else if ('choice' in step) {
      for (const option of step.options) {
        if (option.flag != null) { context.unread('Quest option flag awaiting binding'); ready = false }
        if (!voicesReady(option.then ?? [], context, speaker)) ready = false
      }
    } else if ('when' in step) {
      if (!voicesReady(step.then, context, speaker)) ready = false
    } else if (!('narrate' in step) && !('battle' in step)) {
      context.unread('Quest native step awaiting mapping')
      ready = false
    }
  }
  return ready
}

function putSteps(rows: readonly QuestStep[], scene: string, options: {
  marks: ReadonlyMap<string, Answer>; battle: (slot: string) => string; speaker: (id: string) => string;
}): Step[] {
  const { marks, battle, speaker } = options
  return rows.map((step): Step => {
    if ('narrate' in step) return { narrate: step.narrate }
    if ('speaker' in step) return { say: speaker(step.speaker), line: step.text }
    if ('choice' in step) return { choice: step.choice, ...(step.prompt !== undefined && { prompt: step.prompt }), options: step.options.map(({ id, label, then }) => ({
      id, label, ...(then && { then: putSteps(then, scene, options) }),
    })) }
    if ('when' in step) {
      const answer = marks.get(step.when)
      if (!answer) throw new Error(`${scene}: no Quest option with id ${step.when}`)
      return { when: answer.scene === scene ? answer.choice : `${answer.scene}#${answer.choice}`, is: step.when, then: putSteps(step.then, scene, options) }
    }
    if ('battle' in step) return { battle: battle(step.battle) }
    throw new Error(`${scene}: unrecognized Quest step`)
  })
}

function chapterKeys(context: BookContext, chapters: readonly QuestChapter[]): Map<string, string> {
  if (!chapters.some((chapter) => [chapter.id, ...chapter.after].some((key) => key.startsWith('pair/')))) return new Map()
  const folder = join(context.homes.story, 'books/quest/book/registers/parties.json')
  const { parties } = readJson<{ parties: { number: number; pair: string }[] }>(folder)
  return new Map([...new Set([...parties].sort((a, b) => a.number - b.number).map(({ pair }) => pair))].map((pair, i) => [pair, String(i + 1)]))
}

export function quest(released: readonly Released[], context: BookContext): Piece[] {
  const chapters: QuestChapter[] = [], roads: QuestRoad[] = []
  for (const file of released) {
    const body = manuscript<QuestRoad | QuestChapter>(file)
    const { header } = JSON.parse(file.text) as { header?: { owner: string; id: string } }
    if (header && header.id !== file.id) throw new Error('Quest receipt and envelope disagree')
    if (/(?:^|\/)text\/chapters\/[^/]+\.json$/.test(file.path)) {
      if (!('steps' in body) || !Array.isArray(body.steps)) throw new Error('Invalid Quest chapter')
      chapters.push(body)
    } else if (/(?:^|\/)text\/(roads|heroines)\/[^/]+\.json$/.test(file.path)) {
      const profile = file.path.includes('/heroines/')
      if (!('dates' in body)) throw new Error('Invalid Quest personal record')
      if (header && (!header.owner || !file.path.endsWith('/' + header.owner + '.json') || !context.byId.has(`person/${header.owner}`)))
        throw new Error('Quest receipt and personal file disagree')
      if (profile) {
        // A profile outlines the road. Its date notes and perk names are not scenes or playable lines.
        if (!header || !body.dates || !Array.isArray(body.perks)) throw new Error('Invalid Quest profile')
        context.unread('Quest profile awaiting field bindings')
      } else {
        if (header && header.owner !== body.key) throw new Error('Quest road belongs to a different owner')
        roads.push(body)
      }
    } else throw new Error('Quest receipt uses an unknown file pattern')
  }
  const pairKeys = chapterKeys(context, chapters)
  const idOf = (id: string): string => {
    const [, pair, kind] = /^pair\/([^/]+)\/([^/]+)$/.exec(id) ?? []
    if (!pair) return id
    const order = pairKeys.get(pair) ?? (/^[1-9]\d*$/.test(pair) ? pair : undefined)
    if (!order) throw new Error(`Quest party register has no pair for ${id}`)
    return `pair/${order}/${kind}`
  }
  const present = new Set(chapters.map(({ id }) => idOf(id)))
  const afterIds = (id: string): string[] => {
    if (/^heroine\/[^/]+\/opening$/.test(id)) return [`${id}-2`]
    const slot = idOf(id)
    const [, party] = /^party\/(\d+)\/gathering$/.exec(slot) ?? []
    if (!party || present.has(slot)) return [slot]
    return (context.registers?.parties.find(({ n }) => n === Number(party))?.members ?? []).map((who) => roadId(who, 'gathering'))
  }
  const out: Piece[] = []
  for (const chapter of chapters) {
    const { title, act, journal, thread, foes } = chapter
    const steps = chapter.steps.flatMap((row) => {
      const list = instructions(row.steps, row.kind)
      return list ? [{ ...row, steps: list }] : []
    })
    if (steps.length !== chapter.steps.length) {
      context.unread('Quest chapter instructions awaiting mapping')
      continue
    }
    if (chapter.cast.some(who => !context.byId.has(`person/${who}`))) {
      context.unread('Quest unregistered cast')
      continue
    }
    const cast = chapter.cast
    const id = idOf(chapter.id)
    const [, heroine] = /^heroine\/([^/]+)\/opening$/.exec(id) ?? []
    const base = context.chapter(id)
    const roles = new Map(foes.map((role, i) => [role, base?.foes[i] ?? role]))
    const speaker = (who: string) => roles.get(who) ?? who
    if (!voicesReady(steps.flatMap((row) => row.steps), context, speaker)) continue
    const packed = steps.map(({ kind, scene }) => heroine ? `${id}-${kind === 'hook' ? 1 : 2}` : `${id}/${scene.slice(chapter.id.length + 1)}`)
    const marks = new Map<string, Answer>()
    steps.forEach(({ steps }, index) => answers(steps, packed[index]!, marks))
    const scenes = new Map<string, Piece<'scene'>>()
    steps.forEach(({ steps: list }, index) => {
      const scene = packed[index]!, prior = scenes.get(scene)
      const played = putSteps(list, scene, { marks, speaker, battle: (slot) => heroine ? 'opening' : `${id}/${slot}` })
      if (prior) { prior.data.steps.push(...played); prior.data.cast = sceneCast(prior.data.cast, played) }
      else scenes.set(scene, authoredScene(scene, { title, cast: sceneCast(cast, played), place: scenePlace(context, scene), steps: played }))
    })
    const last = [...scenes.values()].at(-1)
    if (!last) throw new Error(`${id}: Quest chapter has no scenes`)
    last.data.steps.push(note(journal, thread))
    out.push(...scenes.values())
    if (heroine) continue
    out.push(authoredChapter(id, { title, act, cast, journal, thread, foes: [...roles.values()], after: chapter.after.flatMap(afterIds), steps: steps.map(({ kind }, i) => ({ kind, scene: packed[i]! })) }))
    if (/^party\/\d+\/gathering$/.test(id)) {
      if (cast.length !== 5) throw new Error(`${id}: Quest gathering needs its five party members`)
      for (const who of cast) out.push(authoredScene(roadId(who, 'gathering'), last.data))
    }
  }

  const tiers: Record<string, [string, Earned]> = {
    met: ['met', 'tier/met'], friend: ['friend-1', 'tier/friend'], trusted: ['trusted', 'tier/trusted'],
    dating: ['courtship', 'tier/dating'],
  }
  const perks: Record<string, string> = { early: 'friend', middle: 'trusted', romance: 'dating', top: 'true-love' }
  for (const road of roads) {
    if (!context.byId.has(`person/${road.key}`)) throw new Error('Quest road has no registered owner')
    const who = road.key, at = (part: string) => roadId(who, part)
    function ready(place: string, list: QuestStep[]): boolean {
      const known = place === 'here' || context.byId.has(`place/${place}`)
      if (!known) context.unread('Quest road location')
      return voicesReady(list, context, (id) => id) && known
    }
    function make(part: string, place: string, list: QuestStep[]): Piece<'scene'> {
      const id = at(part), marks = new Map<string, Answer>()
      answers(list, id, marks)
      const played = putSteps(list, id, { marks, speaker: (id) => id, battle: (slot) => `${id}/${slot}` })
      const where = context.byId.has(`place/${place}`) ? place : scenePlace(context, id)
      return authoredScene(id, { title: road.title, place: where, cast: sceneCast([who], played), steps: played })
    }
    for (const [rank, list] of Object.entries(road.road)) {
      const tier = tiers[rank]
      if (tier) {
        if (!ready(road.town, list)) continue
        const scene = make(tier[0], road.town, list)
        const earn = tier[1], played = scene.data.steps
        if (earn === 'tier/dating') {
          const offers = played.filter((step) => 'choice' in step)
          const options = offers[0]?.options ?? []
          const yes = options.filter((option) => option.id === 'yes' || option.id === 'accept')
          if (offers.length !== 1 || options.length !== 2 || yes.length !== 1) {
            context.unread('Quest tier reward awaiting consent mapping')
            continue
          }
          const agreed = yes[0]!
          agreed.then = [...agreed.then ?? [], { earn }]
        } else played.push({ earn })
        out.push(scene)
      } else context.unread(rank === 'love' ? 'Quest wedding tier prerequisites' : 'Quest road tier')
    }
    // The road's date list lacks approved card keys and an explicit cut for the next morning.
    // A plausible final pair of steps cannot establish either. Keep every existing complete card.
    context.unread('Quest date awaiting binding and boundaries', Object.keys(road.dates).length)
    if (road.ending) context.unread('Quest ending prerequisites')
    for (const side of ['wedding', 'home', 'defence'] as const) if (road[side]) context.unread(`Quest ${side}`)
    for (const { rank, line } of road.perks) {
      const part = perks[rank]
      if (part) out.push({ id: at(`perk/${part}`), kind: 'line', source: 'authored', data: { say: who, line } })
      else context.unread('Quest perk rank')
    }
  }
  return out
}
