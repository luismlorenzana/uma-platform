import { MOODS, type Chapter, type Earned, type Mood, type Piece, type Step } from '@luismlorenzana/uma-engine'
import { join } from 'node:path'
import { CALENDAR_PIECE, type Calendar } from '@luismlorenzana/uma-life'
import type { BookContext, Released } from '../books.ts'
import { readIfThere, readJson } from '../homes.ts'
import { authoredChapter, authoredScene, manuscript, note, roadId, sceneCast, scenePlace } from './pieces.ts'

interface FarmNativeOption { id: string | null; label: string; flag: string | null; then: FarmStep[] }
interface FarmOption { text: string; flag?: string; answer?: string; then?: FarmStep[] }
interface FarmStep {
  op?: 'narrate' | 'speak' | 'action' | 'branch' | 'choice'
  text?: string
  speaker?: string
  command?: 'place' | 'battle' | 'thought' | 'wait' | 'bloom' | 'charm' | 'play'
  args?: FarmStep
  condition?: string
  prompt?: string | null
  options?: FarmNativeOption[]
  narrate?: string
  thought?: string
  say?: string
  name?: string
  line?: string
  emote?: string
  place?: string
  choice?: FarmOption[]
  when?: string
  then?: FarmStep[]
  else?: FarmStep[]
  battle?: { kind: 'ordinary' | 'objective' | 'boss'; place: string }
  wait?: number
  bloom?: unknown
  charm?: unknown
  play?: unknown
}
interface FarmPlanRow {
  id: string
  kind: string
  act: Chapter['act']
  team?: number | null
  pair?: number | null
  city?: string | null
  leads: string[]
  cast: string[] | 'all'
  needs: string[]
  enemies: string[]
}
interface FarmChapter {
  id: string
  title: string
  journal: string
  threadHome?: { line?: string }
  scenes: { id: string; beat: string; place: string; steps: FarmStep[] }[]
}
interface FarmHome {
  soulId: string
  name: string
  events: { id: string; steps: FarmStep[] }[]
  bible: { perks: Record<string, string>; giftLines?: Record<string, string[]>; chats?: { friend?: string[]; partner?: string[]; spouse?: string[] } }
}

function chapterIds(rows: readonly FarmPlanRow[]) {
  const streets = new Map<string, number>()
  return new Map(rows.map((row) => {
    const { id, team, pair, city, leads, kind } = row
    if (kind === 'bloom' || kind === 'reckoning') {
      if (!leads[0]) throw new Error(`Farm plan: no Heroine for ${id}`)
      return [id, roadId(leads[0], kind)]
    }
    if (['crossing', 'free', 'homecoming'].includes(kind) && pair) return [id, `pair/${pair}/${kind}`]
    if (['arrive', 'street', 'op', 'base', 'node'].includes(kind) && city) {
      if (kind !== 'street') return [id, `home/${city}/${kind}`]
      const next = (streets.get(city) ?? 0) + 1
      streets.set(city, next)
      return [id, `home/${city}/street-${next}`]
    }
    if (kind === 'gathering' && team) return [id, `party/${team}/chat`]
    if (team) return [id, `party/${team}/${kind}`]
    return [id, `story/${kind === 'court' ? 'finale' : kind}`]
  }))
}

const bookRegister = (context: BookContext, file: string) => join(context.homes.story, 'books/farm/book/registers', file)

function farmBindings(context: BookContext, out: Piece[]) {
  const additional = new Set<string>()
  const places = readIfThere<{ places: { id: string; name: string }[] }>(bookRegister(context, 'places.json'))?.places ?? []
  const names = new Map(places.map(({ id, name }) => [id, name]))
  const { slots } = readIfThere<{ slots: { id: string; canon: string }[] }>(bookRegister(context, 'enemies.json')) ?? { slots: [] }
  const foes = new Map(slots.map(({ id, canon }) => [id, canon]))
  const add = (id: string, kind: 'place' | 'person', name: string | undefined) => {
    const key = `${kind}/${id}`
    if (name && !context.byId.has(key) && !additional.has(key)) {
      additional.add(key)
      out.push({ id: key, kind, source: 'authored', data: { name } })
    }
  }
  return {
    place: (id: string) => { add(id, 'place', names.get(id)); return id },
    foe: (id: string) => foes.get(id) ?? id,
    person: (id: string, name: string | undefined) => add(id, 'person', name),
  }
}

const flag = (value: string): Earned => `fact/farm.${Buffer.from(value, 'utf8').toString('hex')}`
const playerToken = (text: string) => text.replaceAll('{farmer}', '{name}')
const mood = (emote: string | undefined): Mood | undefined => MOODS.find((value) => value === emote)

function asks(rows: readonly Step[]): boolean {
  return rows.some((row) => 'choice' in row || ('when' in row && (asks(row.then) || asks(row.else ?? []))))
}

// Farm books the day at the first question and resumes the same piece for the ceremony.
// Only an explicit answer can make that ceremony reachable.
function agreement(played: Step[], tier: 'dating' | 'true-love', ceremony: Step[] = []): boolean {
  const questions = played.filter((step) => 'choice' in step)
  const question = questions[0]
  if (questions.length !== 1 || !question || question.options.length !== 2) return false
  const yes = question.options.find((option) => option.id === 'yes')
  const later = question.options.find((option) => option.id === 'not-yet')
  if (!yes || !later || asks(yes.then ?? []) || asks(later.then ?? []) || asks(ceremony)) return false
  if (asks(played.filter((step) => step !== question))) return false
  // Keep any common closing lines after both replies, before the wedding.
  const closing = played.splice(played.indexOf(question) + 1)
  yes.then = [...yes.then ?? [], ...closing, ...ceremony, { earn: `tier/${tier}` }]
  later.then = [...later.then ?? [], ...closing]
  return true
}

export function farm(released: readonly Released[], context: BookContext): Piece[] {
  const out: Piece[] = []
  const bindings = farmBindings(context, out)

  function steps(rows: readonly FarmStep[], id: string, encounter: string): Step[] {
    return rows.flatMap((row, index): Step[] => {
      if (row.op === 'narrate' && row.text !== undefined) row = { narrate: row.text }
      if (row.op === 'speak' && row.speaker && row.text !== undefined) row = { say: row.speaker, line: row.text }
      if (row.op === 'action') {
        if (!row.command || !row.args || !['place', 'battle', 'thought', 'wait', 'bloom', 'charm', 'play'].includes(row.command) || !Object.hasOwn(row.args, row.command)) throw new Error('Unrecognized Farm action')
        row = { [row.command]: row.args[row.command] }
      }
      if (row.op === 'branch' && row.condition) row = { when: row.condition, ...(row.then && { then: row.then }), ...(row.else && { else: row.else }) }
      if (row.op === 'choice' && row.options) {
        row = { prompt: row.prompt ?? null, choice: row.options.map(({ label, id, flag, then }) => ({
          text: label, ...(id && { answer: id }), ...(flag && { flag }), then,
        })) }
      }
      if (row.narrate !== undefined) return [{ narrate: playerToken(row.narrate) }]
      if (row.thought !== undefined) return [{ narrate: playerToken(row.thought) }]
      if (row.say !== undefined && row.line !== undefined) {
        const say = bindings.foe(row.say), face = mood(row.emote)
        bindings.person(say, row.name)
        if (row.emote && !face) context.unread('Farm expression')
        return [{ say, line: playerToken(row.line), ...(face && { mood: face }) }]
      }
      if (row.place) return [{ place: bindings.place(row.place) }]
      if (row.when && row.then) return [{ when: flag(row.when), then: steps(row.then, id, encounter), ...(row.else && { else: steps(row.else, id, encounter) }) }]
      if (row.choice) {
        const choice = `${id.replaceAll('/', '-')}-${index + 1}`
        return [{ choice, ...(row.prompt && { prompt: playerToken(row.prompt) }), options: row.choice.map(({ text, flag: answer, answer: consent, then }, i) => ({
          id: consent ?? `answer-${i + 1}`, label: playerToken(text), then: [...steps(then ?? [], `${choice}-${i + 1}`, encounter), ...(answer ? [{ earn: flag(answer) }] : [])],
        })) }]
      }
      if (row.battle) {
        const kind = row.battle.kind === 'ordinary' ? 'road' : 'objective'
        return [{ place: bindings.place(row.battle.place) }, { battle: encounter === 'opening' ? encounter : `${encounter}/${kind}` }]
      }
      const kind = row.wait !== undefined ? 'wait' : row.bloom ? 'bloom' : row.charm ? 'camp charm' : row.play ? 'game activity' : undefined
      if (!kind) throw new Error(`${id}: unrecognized Farm step`)
      context.unread(`Farm ${kind}`)
      return []
    })
  }

  function scenes(
    id: string, title: string, cast: string[], source: readonly FarmChapter['scenes'][number][], encounter = id,
  ): Piece<'scene'> {
    const picked = source[0]!
    const played = source.flatMap(({ id: scene, place, steps: list }, i): Step[] => [
      ...(i ? [{ place: bindings.place(place) }] : []), ...steps(list, scene, encounter),
    ])
    return authoredScene(id, { title, cast: sceneCast(cast, played), place: bindings.place(picked.place), steps: played })
  }

  const plan = released.some(({ path }) => /(?:^|\/)text\/chapters\//.test(path))
    ? readJson<{ chapters: FarmPlanRow[] }>(bookRegister(context, 'plan.json')).chapters : []
  const rows = new Map(plan.map((row) => [row.id, row])), ids = chapterIds(plan)
  const after = (id: string): string => {
    const at = ids.get(id)
    if (!at) throw new Error(`Farm plan: no chapter for prerequisite ${id}`)
    return at.endsWith('/bloom') ? at.replace(/bloom$/, 'opening-2') : at
  }

  for (const file of released) {
    if (/(?:^|\/)text\/world\/opening\.json$/.test(file.path)) {
      const id = 'story/first-day', scene = `${id}/scene`
      const chapter = context.chapter(id)
      if (!chapter) throw new Error('Farm opening needs the first-day chapter card')
      const opening = manuscript<{ steps: FarmStep[] }>(file)
      out.push(authoredChapter(id, { ...chapter, steps: [{ kind: 'scene', scene }] }))
      const played = [...steps(opening.steps, scene, id), note(chapter.journal, chapter.thread)]
      out.push(authoredScene(scene, {
        title: chapter.title, place: scenePlace(context, scene), cast: sceneCast([], played), steps: played,
      }))
      continue
    }
    if (/(?:^|\/)text\/foes\.json$/.test(file.path)) {
      context.unread('Farm foe profiles', Object.keys(manuscript<{ foes: object }>(file).foes).length)
      continue
    }
    if (/(?:^|\/)text\/home\/[^/]+\.json$/.test(file.path)) {
      const home = manuscript<FarmHome>(file)
      if (!file.path.endsWith(`/home/${home.soulId}.json`)) throw new Error('Farm home owner does not match its accepted path')
      const events = new Map(home.events.map((event) => [event.id, event]))
      if (events.size !== home.events.length) throw new Error('Farm home has a repeated event id')
      const id = (part: string) => roadId(home.soulId, part)
      const perks = { early: 'friend', middle: 'trusted', romance: 'dating', top: 'true-love' }
      for (const [key, part] of Object.entries(perks)) {
        const line = home.bible.perks[key]
        if (line) out.push({ id: id(`perk/${part}`), kind: 'line', source: 'authored', data: { say: home.soulId, line: playerToken(line) } })
      }
      let gift = 0
      for (const lines of Object.values(home.bible.giftLines ?? {})) for (const line of lines) {
        out.push(authoredScene(id(`gift/${++gift}`), { title: home.name, cast: [home.soulId], place: 'here', steps: [{ say: home.soulId, line: playerToken(line) }] }))
      }
      for (const [key, tier] of [['friend', 'friend'], ['partner', 'dating'], ['spouse', 'true-love']] as const) {
        home.bible.chats?.[key]?.forEach((line, i) => out.push(authoredScene(id(`talk/${tier}/${i + 1}`), {
          title: home.name, cast: [home.soulId], place: 'here', steps: [{ say: home.soulId, line: playerToken(line) }],
        })))
      }
      const year = context.byId.get(CALENDAR_PIECE)?.data as Calendar | undefined
      const festivals = new Set(year?.festivals.map(({ id }) => id))
      const proposal = events.get('proposal')
      const wedding = events.get('wedding')
      for (const event of home.events) {
        const part = event.id === 'arrival' ? 'met'
          : event.id === 'birthday' ? 'birthday'
          : event.id === 'confession' ? 'courtship'
          : event.id === 'wedding' ? 'true-love'
          : event.id === 'moving-in' ? 'ending'
          : festivals.has(event.id) ? `festival/${event.id}`
          : /^[s][1-5]$/.test(event.id) ? `after/${event.id.slice(1)}` : undefined
        if (!part) {
          if (event.id === 'proposal') {
            if (!wedding) context.unread('Farm proposal without a wedding')
            continue
          }
          const kind = /^(?:date-|a-night-in$|dinner-in-town$)/.test(event.id) ? 'dates without an invitation and morning boundary'
            : /^[fr]\d+$/.test(event.id) ? 'bond rungs without a shared tier mapping'
            : 'other home events'
          context.unread(`Farm ${kind}`)
          continue
        }
        const scene = id(part)
        const played = part === 'true-love'
          ? proposal ? steps(proposal.steps, id('proposal'), scene) : []
          : steps(event.steps, scene, scene)
        if (part === 'met') played.push({ earn: 'tier/met' })
        if (part === 'courtship' && !agreement(played, 'dating')) {
          context.unread('Farm confession without a clear agreement')
          continue
        }
        if (part === 'true-love' && !agreement(played, 'true-love', steps(event.steps, scene, scene))) {
          context.unread('Farm wedding without a clear agreement')
          continue
        }
        if (part === 'ending') played.push({ earn: 'ending' })
        out.push(authoredScene(scene, { title: home.name, cast: sceneCast([home.soulId], played), place: scenePlace(context, scene), steps: played }))
      }
      continue
    }
    if (/(?:^|\/)text\/world\/[^/]+\.json$/.test(file.path) && Array.isArray(manuscript<{ steps?: unknown }>(file).steps)) {
      context.unread('Farm world scene awaiting a destination')
      continue
    }
    if (!/(?:^|\/)text\/chapters\/[^/]+\.json$/.test(file.path)) throw new Error(`Farm receipt uses an unknown file pattern: ${file.path}`)
    const chapter = manuscript<FarmChapter>(file), row = rows.get(chapter.id), id = ids.get(chapter.id)
    if (!file.path.endsWith(`/chapters/${chapter.id}.json`)) throw new Error('Farm chapter does not match its accepted path')
    if (!row || !id) throw new Error(`${file.path}: no row in registers/plan.json`)
    const { scenes: pages, title, journal, threadHome } = chapter
    if (!pages.length) throw new Error(`${file.path}: the chapter has no scenes`)
    const base = context.chapter(id)
    const cast = Array.isArray(row.cast) ? row.cast.map(bindings.foe) : base?.cast ?? []
    if (row.kind === 'bloom') {
      const [hook, ...rest] = pages
      if (!rest.length) throw new Error(`${file.path}: the solo needs a scene after the hook`)
      const stem = id.slice(0, -'bloom'.length)
      out.push(scenes(`${stem}opening-1`, title, cast, [hook!], 'opening'))
      const end = scenes(`${stem}opening-2`, title, cast, rest, 'opening')
      end.data.steps.push(note(journal, threadHome?.line))
      out.push(end)
      continue
    }
    if (row.kind === 'reckoning') {
      const played = scenes(id, title, cast, pages)
      played.data.steps.push(note(journal, threadHome?.line))
      out.push(played)
      continue
    }
    const parts: { kind: Chapter['steps'][number]['kind']; pages: FarmChapter['scenes'] }[] = []
    let next = 0
    if (pages.some((page) => page.steps.some((step) => step.battle))) {
      pages.forEach((page) => {
        const battle = page.steps.find((step) => step.battle)?.battle
        const kind = battle ? (battle.kind === 'ordinary' ? 'road' : 'fight') : parts.length === 0 ? 'hook' : page.beat === 'ending' ? 'end' : page.beat === 'camp' ? 'camp' : 'choice'
        const last = parts.at(-1)
        if (last?.kind === kind) last.pages.push(page)
        else parts.push({ kind, pages: [page] })
      })
    } else parts.push({ kind: 'scene', pages })
    const chapterScenes = parts.map(({ kind, pages }) => {
      const part = parts.filter((item) => item.kind === kind).length > 1 ? `${kind}-${++next}` : kind
      return { kind, scene: scenes(`${id}/${part}`, title, cast, pages, id) }
    })
    chapterScenes.at(-1)!.scene.data.steps.push(note(journal, threadHome?.line))
    out.push(authoredChapter(id, {
      title, act: row.act, after: row.needs.map(after), cast, foes: row.enemies.length ? row.enemies.map(bindings.foe) : base?.foes ?? [],
      journal, thread: threadHome?.line ?? '', steps: chapterScenes.map(({ kind, scene }) => ({ kind, scene: scene.id })),
    }), ...chapterScenes.map(({ scene }) => scene))
    if (row.kind === 'gathering') for (const who of cast) {
      const shared = chapterScenes[0]!.scene
      out.push(authoredScene(roadId(who, 'gathering'), shared.data))
    }
  }
  return out
}
