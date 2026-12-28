import { type Chapter, type Earned, type Piece, type Step } from '@luismlorenzana/uma-engine'
import { join } from 'node:path'
import type { BookContext, Released } from '../books.ts'
import { readJson } from '../homes.ts'
import { authoredChapter, authoredScene, manuscript, note, roadId, sceneCast, scenePlace } from './pieces.ts'

type FrequencyStep =
  | { narrate: string }
  | { line: { speaker: string; text: string } }
  | { battle: string }
  | { choice: string; options: { id: string; label: string; then: FrequencyStep[] }[] }
  | { when: string; then: FrequencyStep[] }

interface FrequencyScene {
  id: string
  place?: string
  steps: FrequencyStep[]
  perk?: string
  yes?: string
}
interface FrequencyPage {
  id: string
  title: string
  kind: string
  act: Chapter['act'] | 'home'
  party?: number | null
  system?: string
  owner?: string
  place?: string
  cast: string[]
  after: string[]
  scenes: FrequencyScene[]
  operation?: { foes?: string[] }
}

const GAME_KINDS: Readonly<Record<string, string>> = {
  'first-watch': 'first-day', reveal: 'reveal', concord: 'finale-1', hush: 'finale-2', lark: 'ending', 'true-ending': 'true-ending',
}
const PARTY_KINDS: Readonly<Record<string, string>> = {
  'party-chat': 'chat', reunion: 'gathering', strike: 'strike', collared: 'freed', lieutenant: 'lieutenant', day: 'aboard',
}
const PAIR_KINDS = ['boarding', 'crossing', 'expedition', 'homecoming']

function pairRegister(context: BookContext) {
  const path = join(context.homes.story, 'books/cyberpunk/book/registers/parties.json')
  const { parties } = readJson<{ parties: { number: number; pair: string }[] }>(path)
  const pairs = [...new Set([...parties].sort((a, b) => a.number - b.number).map(({ pair }) => pair))]
  return new Map(pairs.map((pair, i) => [pair, i + 1]))
}

export function cyberpunk(released: readonly Released[], context: BookContext): Piece[] {
  const pages = released.map((file) => {
    if (!/(?:^|\/)stories\/frequency\/[^/]+\.json$/.test(file.path)) throw new Error('Cyberpunk receipts must use the current stories/frequency edition')
    return { page: manuscript<FrequencyPage>(file), file }
  })
  const pairKeys = pages.some(({ page }) => !page.owner) ? pairRegister(context) : new Map<string, number>()
  function key(raw: string, page?: FrequencyPage): string | undefined {
    if (page?.owner) return roadId(page.owner, page.kind)
    const game = GAME_KINDS[page?.kind ?? raw] ?? (raw.endsWith('-call') ? 'reveal' : undefined)
    if (game) return `story/${game}`
    const [, party, kind] = /^p(\d+)-(.+)$/.exec(raw) ?? []
    const partyKind = kind && PARTY_KINDS[page?.kind ?? (kind === 'chat' ? 'party-chat' : kind)]
    if (party && partyKind) return `party/${party}/${partyKind}`
    const [, capital, part] = /^(.+)-(capital|node)$/.exec(raw) ?? []
    if (capital && part) return `home/${page?.system ?? capital}/${part}`
    for (const suffix of PAIR_KINDS) if (raw.endsWith(`-${suffix}`)) {
      const pair = pairKeys.get(raw.slice(0, -suffix.length - 1))
      if (pair) return `pair/${pair}/${suffix}`
    }
    return undefined
  }

  const out: Piece[] = [], registered = new Map(pages.map(({ page }) => [page.id, key(page.id, page)]))
  function converted(page: FrequencyPage, blocks: readonly { scene: FrequencyScene; id: string; battle: string }[], base?: Chapter) {
    const marks = new Map<string, { choice: string; scene: string }>()
    const scan = (list: readonly FrequencyStep[], scene: string): void => {
      for (const step of list) if ('choice' in step) for (const option of step.options) {
        if (marks.has(option.id)) throw new Error(`${page.id}: duplicate Frequency response ${option.id}`)
        marks.set(option.id, { choice: step.choice, scene })
        scan(option.then, scene)
      }
    }
    for (const { scene, id } of blocks) scan(scene.steps, id)
    function emit(list: readonly FrequencyStep[], at: string, battle: string): Step[] {
      return list.map((step): Step => {
        if ('narrate' in step) return step
        if ('line' in step) {
          const { speaker, text } = step.line
          if (speaker === 'captain') { context.unread('Cyberpunk player attribution'); return { narrate: text } }
          const enemy = (page.operation?.foes ?? []).indexOf(speaker)
          const say = context.byId.has(`person/${speaker}`) || enemy < 0 ? speaker : base?.foes[enemy] ?? speaker
          if (say !== 'her' && !context.byId.has(`person/${say}`)) {
            context.unread('Cyberpunk speakers without a person register entry')
            return { narrate: text }
          }
          return { say, line: text }
        }
        if ('when' in step) {
          const asked = marks.get(step.when)
          if (!asked) throw new Error(`${page.id}: no Frequency answer ${step.when}`)
          return { when: asked.scene === at ? asked.choice : `${asked.scene}#${asked.choice}`, is: step.when, then: emit(step.then, at, battle) }
        }
        if ('choice' in step) return { choice: step.choice, options: step.options.map(({ id, label, then }) => ({ id, label, then: emit(then, at, battle) })) }
        if ('battle' in step) return { battle }
        throw new Error(`${page.id}: unrecognized Frequency step`)
      })
    }
    const scenes = new Map<string, Piece<'scene'>>()
    for (const { scene, id, battle } of blocks) {
      const played = emit(scene.steps, id, battle), prior = scenes.get(id)
      const place = scene.place ?? page.place
      const where = place && context.byId.has(`place/${place}`) ? place : scenePlace(context, id)
      if (place && place !== 'here' && place !== where) context.unread('Cyberpunk scene location')
      if (prior) { prior.data.steps.push(...played); prior.data.cast = sceneCast(prior.data.cast, played) }
      else scenes.set(id, authoredScene(id, { title: page.title, place: where, cast: sceneCast(page.cast.filter((who) => context.byId.has(`person/${who}`)), played), steps: played }))
    }
    return scenes
  }

  const chapters = new Set(registered.values())
  const dependency = (raw: string): string[] => {
    const id = registered.get(raw) ?? key(raw)
    if (!id) {
      const [, owner] = /^(?:soul-)?(soul-[a-z0-9-]+)-(?:errand|callback|home)$/.exec(raw) ?? []
      if (owner) return [roadId(owner, 'opening-2')]
      throw new Error(`Cyberpunk Frequency has no mapping for prerequisite ${raw}`)
    }
    if (id.startsWith('heroine/')) return [id.replace(/\/(?:errand|callback|home)$/, '/opening-2')]
    const [, party] = /^party\/(\d+)\/gathering$/.exec(id) ?? []
    if (!party || chapters.has(id)) return [id]
    return (context.registers?.parties.find(({ n }) => n === Number(party))?.members ?? []).map((who) => roadId(who, 'gathering'))
  }

  for (const { page, file } of pages) {
    const id = registered.get(page.id)
    if (!id || !page.scenes.length) throw new Error(`${file.path}: unsupported Frequency page or empty scenes`)
    if (page.owner) {
      const who = page.owner
      const at = (part: string) => roadId(who, part)
      if (page.kind === 'road') {
        const names: Record<string, string> = {
          met: 'met', friend: 'friend-1', trusted: 'trusted', dating: 'courtship', aboard: 'date/1/together',
          watch: 'date/2/together', port: 'date/3/together', proposal: 'true-love', home: 'ending',
        }
        const earns: Record<string, Earned> = { met: 'tier/met', friend: 'tier/friend', trusted: 'tier/trusted', dating: 'tier/dating' }
        for (const scene of page.scenes) {
          const part = names[scene.id]
          if (!part) { context.unread('Cyberpunk married scenes'); continue }
          const sceneId = at(part)
          if (scene.id === 'port') { context.unread('Cyberpunk shore leave date gate'); continue }
          if (scene.id === 'home') { context.unread('Cyberpunk ending prerequisites'); continue }
          if (part.startsWith('date/')) {
            const last = scene.steps.at(-1), invitationLine = scene.steps.at(-2)
            const stay = last && 'choice' in last ? last.options.find(({ id }) => id === 'a') : undefined
            const leave = last && 'choice' in last ? last.options.find(({ id }) => id === 'b') : undefined
            const owns = (step: FrequencyStep | undefined): step is Extract<FrequencyStep, { line: object }> => !!step && 'line' in step && step.line.speaker === who
            if (!last || !('choice' in last) || !owns(invitationLine) || !stay || stay.then.length < 3 ||
                !leave || !owns(stay.then.at(-1)) || !owns(leave.then[0])) {
              throw new Error(`${file.path}: Cyberpunk date has no author-marked stay and leave branches`)
            }
            const date = sceneId.replace('/together', '')
            const bits = [
              { id: sceneId, steps: scene.steps.slice(0, -2) },
              { id: `${date}/invite`, steps: [invitationLine, { choice: last.choice, options: [
                { id: 'stay', label: stay.label, then: [] }, { id: 'not-tonight', label: leave.label, then: [] },
              ] }] },
              { id: `${date}/night`, steps: stay.then.slice(0, 1) },
              { id: `${date}/morning`, steps: stay.then.slice(1) },
              { id: `${date}/not-tonight`, steps: leave.then },
            ] satisfies { id: string; steps: FrequencyStep[] }[]
            const scenes = converted(page, bits.map(({ id, steps }) => ({ id, scene: { ...scene, steps }, battle: 'opening' })))
            const night = scenes.get(`${date}/night`)!
            night.data.time = 'night'
            night.data.steps.push({ door: true })
            out.push({
              id: date, kind: 'date', source: 'authored',
              data: { title: page.title, place: scenes.get(sceneId)!.data.place, ...(scene.id === 'aboard' && { anyDay: true }), ...(scene.id === 'watch' && { work: true }) },
            }, ...scenes.values())
            continue
          }
          if (scene.id === 'proposal') {
            // A yes here sets up the wedding. The proposal alone cannot raise the marriage tier.
            context.unread('Cyberpunk tier rewards awaiting consent mapping')
            continue
          }
          const played = converted(page, [{ scene, id: sceneId, battle: `${sceneId}/objective` }]).get(sceneId)!
          const earn = earns[scene.id]
          if (earn === 'tier/dating') {
            const offer = played.data.steps.find((step) => 'choice' in step)
            const agreed = offer?.options.find(({ id }) => id === scene.yes)
            if (!agreed) { context.unread('Cyberpunk tier rewards awaiting consent mapping'); continue }
            agreed.then = [...agreed.then ?? [], { earn }]
          } else if (earn) played.data.steps.push({ earn })
          out.push(played)
        }
      } else {
        const slot = page.kind === 'errand' ? at('opening-1') : page.kind === 'callback' ? at('opening-2') : id
        out.push(...converted(page, page.scenes.map((scene) => ({ scene, id: slot, battle: 'opening' }))).values())
      }
      continue
    }

    const base = context.chapter(id)
    const works = page.scenes.some(({ steps }) => steps.some((step) => 'battle' in step))
    let encountered = false
    const parts = page.scenes.map((scene) => {
      const fight = scene.steps.some((step) => 'battle' in step)
      const kind = !works ? 'scene' : fight ? 'fight' : encountered ? 'end' : 'hook'
      if (fight) encountered = true
      return { kind, scene, id: `${id}/${kind}`, battle: `${id}/objective` } as const
    })
    const unique = new Map(parts.map(({ kind, id }) => [id, { kind, scene: id }]))
    const scenes = converted(page, parts, base)
    const last = [...scenes.values()].at(-1)!
    if (base?.journal) last.data.steps.push(note(base.journal, base.thread))
    out.push(authoredChapter(id, {
      act: typeof page.act === 'number' ? page.act : base?.act ?? 0,
      title: page.title, after: page.after.flatMap(dependency), cast: page.cast.filter((who) => context.byId.has(`person/${who}`)),
      foes: base?.foes ?? [], journal: base?.journal ?? '', thread: base?.thread ?? '', steps: [...unique.values()],
    }), ...scenes.values())
    if (/^party\/\d+\/gathering$/.test(id)) for (const who of page.cast) {
      const isHer = context.registers?.people.some(({ id }) => id === who)
      if (isHer) out.push(authoredScene(roadId(who, 'gathering'), last.data))
    }
  }
  return out
}
