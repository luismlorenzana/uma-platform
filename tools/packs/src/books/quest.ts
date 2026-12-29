import type { Chapter, Earned, Piece, Step } from '@luismlorenzana/uma-engine'
import { join } from 'node:path'
import type { BookContext, Released } from '../books.ts'
import { readJson } from '../homes.ts'
import { authoredChapter, authoredScene, manuscript, note, roadId, sceneCast, scenePlace } from './pieces.ts'

interface QuestOption { id: string; label: string; then?: QuestStep[] }
type QuestStep =
  | { narrate: string }
  | { speaker: string; text: string }
  | { choice: string; options: QuestOption[] }
  | { when: string; then: QuestStep[] }
  | { battle: 'road' | 'objective' }

interface QuestChapter extends Pick<Chapter, 'title' | 'act' | 'after' | 'cast' | 'foes' | 'journal' | 'thread'> {
  id: string
  steps: { kind: Chapter['steps'][number]['kind']; scene: string; steps: QuestStep[] }[]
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
      for (const option of step.options) if (!voicesReady(option.then ?? [], context, speaker)) ready = false
    } else if ('when' in step && !voicesReady(step.then, context, speaker)) ready = false
  }
  return ready
}

function putSteps(rows: readonly QuestStep[], scene: string, options: {
  marks: ReadonlyMap<string, Answer>; battle: (slot: string) => string; speaker: (id: string) => string;
}): Step[] {
  const { marks, battle, speaker } = options
  return rows.map((step): Step => {
    if ('narrate' in step) return step
    if ('speaker' in step) return { say: speaker(step.speaker), line: step.text }
    if ('choice' in step) return { choice: step.choice, options: step.options.map(({ id, label, then }) => ({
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
    if (/(?:^|\/)text\/chapters\/[^/]+\.json$/.test(file.path)) chapters.push(manuscript<QuestChapter>(file))
    else if (/(?:^|\/)text\/roads\/[^/]+\.json$/.test(file.path)) roads.push(manuscript<QuestRoad>(file))
    else throw new Error(`Quest receipt uses an unknown file pattern: ${file.path}`)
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
    const { title, act, journal, thread, steps, foes } = chapter
    const cast = chapter.cast.filter((who) => context.byId.has(`person/${who}`))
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
    const slots = [['any', 1], ['work', 2], ['married', 3]] as const
    for (const [kind, n] of slots) {
      const date = road.dates[kind]
      if (!date) continue
      if (kind === 'married') { context.unread('Quest married-date gate'); continue }
      if (!ready(date.place, date.steps)) continue
      const last = date.steps.at(-1), invitation = date.steps.at(-2)
      const stay = last && 'choice' in last ? last.options.find(({ id }) => id === 'stay') : undefined
      const leave = last && 'choice' in last ? last.options.find(({ id }) => id === 'leave') : undefined
      const declined = leave?.then
      const owns = (step: QuestStep | undefined): step is Extract<QuestStep, { speaker: string }> => !!step && 'speaker' in step && step.speaker === who
      if (!last || !('choice' in last) || last.options.length !== 2 || date.steps.length < 3 || !owns(invitation) || !stay?.then || stay.then.length < 3 ||
          !leave || !declined?.length || !owns(stay.then.at(-1)) || !owns(declined[0])) {
        context.unread('Quest date invitation or outcomes')
        continue
      }
      const together = make(`date/${n}/together`, date.place, date.steps.slice(0, -2))
      const ask = make(`date/${n}/invite`, date.place, [invitation, { choice: last.choice, options: last.options.map(({ id, label }) => ({
        id: id === 'leave' ? 'not-tonight' : id, label,
      })) }])
      const night = make(`date/${n}/night`, date.place, stay.then.slice(0, -2))
      night.data.time = 'night'
      night.data.steps.push({ door: true })
      const morning = make(`date/${n}/morning`, date.place, stay.then.slice(-2))
      const decline = make(`date/${n}/not-tonight`, date.place, declined)
      out.push({
        id: at(`date/${n}`), kind: 'date', source: 'authored',
        data: { title: road.title, place: together.data.place, ...(kind === 'any' && { anyDay: true }), ...(kind === 'work' && { work: true }) },
      }, together, ask, night, morning, decline)
    }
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
