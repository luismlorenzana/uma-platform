// Turns a road into the pack the games load (contracts.md, "Content packs"). The engine writes the files, so a pack here is
// a pack there.
import { createHash } from 'node:crypto'
import { buildPack, COURTSHIP_ELIGIBILITY } from '@luismlorenzana/uma-engine'
import type { DateCard, HeroineId, Piece, Scene, Step } from './contracts.ts'
import { askedOf } from './asked.ts'
import { beats, type Tier } from './beats.ts'
import type { Road } from './check.ts'
import { campaignPieces, worldPieces } from './fill.ts'
import { walk } from './parse.ts'
import type { Registers, RosterEntry } from './registers.ts'
import type { Temper } from './tempers.ts'
import { ALLIES, type Ally } from './tokens.ts'

/** Who the road is made out to. `anyone` is the copy every Heroine can fall back to. */
export interface RoadFor { id: HeroineId; allies?: Partial<Record<Ally, { id: HeroineId; name: string }>>; temper?: Temper }
const SHARED_SCENES = ['opening-1', 'opening-2', 'gathering']

export const ANYONE: RoadFor = { id: 'anyone' }

/** Her whole road, as the engine's pieces, in her own temperament where it's written. */
export function roadFor(road: Road, who: RoadFor = ANYONE): Piece[] {
  const { book, game } = road
  const own = new Map((who.temper && who.temper !== 'bold' ? road.voices?.[who.temper] ?? [] : []).map((piece) => [piece.id, piece]))
  const written = road.pieces.map((piece) => own.get(piece.id) ?? piece)
  // What a game asked for later is in the pack once it's written.
  const there = new Set(written.map(({ id }) => id)), sheet = [...beats(game), ...askedOf(game).filter(({ id }) => there.has(id))]
  const byId = new Map(written.map((piece) => [piece.id, piece.scene]))
  const at = (name: string) => `heroine/${who.id}/${name}`
  const fact = (name: string) => `fact/${who.id}.${name.replaceAll('/', '-')}` as const
  const ally = (id: Ally) => who.allies?.[id]
  const speaker = (id: string) => ally(id as Ally)?.id ?? id
  const words = (text: string) => text.replace(/\{(ally[1-4])\}/g, (_, id: Ally) => ally(id)?.name ?? book.silent.allies[id])

  // The scenes something asks about: each leaves a fact behind when it ends.
  const asked = new Set(written.flatMap((piece) => [...walk(piece.scene.steps)].flatMap((step) => ('when' in step && step.when.startsWith('piece/') ? [step.when.slice(6)] : []))))

  const steps = (list: readonly Step[]): Step[] => list.flatMap((step): Step[] => {
    if ('say' in step) return [{ ...step, say: speaker(step.say), line: words(step.line) }]
    if ('narrate' in step) return [{ narrate: words(step.narrate) }]
    if ('choice' in step) return [{ ...step, options: step.options.map((option) => ({ ...option, label: words(option.label), ...(option.then && { then: steps(option.then) }) })) }]
    if ('when' in step) {
      const inside = { then: steps(step.then), ...(step.else && { else: steps(step.else) }) }
      if (step.when === 'tier') return [{ when: `tier/${step.is as Tier}`, ...inside }]
      if (step.when.startsWith('piece/')) return [{ when: fact(step.when.slice(6)), ...inside }]
      const [, ...path] = step.when.split('/')
      const choice = path.pop()
      return [{ when: `${at(path.join('/'))}#${choice}`, is: step.is!, ...inside }]
    }
    if ('show' in step && step.show) return [{ show: { ...step.show, look: 'opening-2' } }]
    return [step]
  })
  const scene = (name: string, extra: Step[] = []): Scene => {
    const { id: _, ...source } = byId.get(name)! as Scene & { id: string }
    return {
      ...source, title: words(source.title), cast: source.cast.map((id) => (id === 'her' ? who.id : speaker(id))),
      steps: [...steps(source.steps), ...extra, ...(asked.has(name) ? [{ earn: fact(name) }] : [])],
    }
  }
  const piece = <K extends Piece['kind']>(name: string, kind: K, data: Piece<K>['data']) =>
    ({ id: at(name), kind, source: 'stand-in', heroine: who.id, data }) as Piece

  const out: Piece[] = []
  for (const { id } of sheet) {
    const day = /^date\/(\d)$/.exec(id)
    if (day) {
      // The card the calendar offers, and beside it the evening itself. Her asking is a scene of its own.
      const n = Number(day[1])
      const { title, place } = byId.get(id)!
      out.push(piece(id, 'date', { title, place, ...(n === 1 && { anyDay: true }), ...(n === 2 && { work: true }), kind: book.dates[n - 1] } as DateCard))
      out.push(piece(`${id}/together`, 'scene', scene(id)))
    } else if (id.startsWith('perk/') || id.startsWith('battle/')) {
      const [line] = scene(id).steps
      out.push(piece(id, 'line', line as Piece<'line'>['data']))
    } else out.push(piece(id, 'scene', id === 'ending' ? scene(id, [{ earn: 'ending' }]) : { ...scene(id), ...(id.endsWith('/night') && { time: 'night' }) }))
  }
  for (const { id, data } of road.days?.tells ?? []) out.push(piece(id, 'tell', data))
  return out
}

/**
 * The anonymous pack is a reading sample. Named entries get only the shared scenes while their portrayals await review.
 * With `each`, those scenes use her party's names.
 */
export function packPieces(road: Road, roster: readonly RosterEntry[] = [], each = true, registers?: Registers): Piece[] {
  const { book } = road
  const source = 'stand-in' as const
  const people: Piece[] = [
    { id: 'person/anyone', kind: 'person', source, data: { name: book.silent.her, work: book.silent.work, home: book.silent.home } },
    ...ALLIES.map((id): Piece => ({ id: `person/${id}`, kind: 'person', source, data: { name: book.silent.allies[id] } })),
    ...book.cast.filter(({ id }) => id !== 'her' && !(ALLIES as readonly string[]).includes(id)).map(({ id, name }): Piece => ({ id: `person/${id}`, kind: 'person', source, data: { name } })),
    ...roster.map(({ id, name, party, home, work, colour }): Piece => ({ id: `person/${id}`, kind: 'person', source, data: { name, party, home: home ?? book.silent.home, work: work ?? book.silent.work, ...(colour && { colour }) } })),
  ]
  const places = book.places.map(({ id, name }): Piece => ({ id: `place/${id}`, kind: 'place', source, data: { name } }))
  const news = (road.days?.news ?? []).map(({ id, data }): Piece => ({ id, kind: 'news', source, data }))
  // A chapter or a foe is always somebody's, so an anonymous pack has none.
  const story = registers ? [...worldPieces(road, registers).filter(({ id }) => !places.some((place) => place.id === id)), ...campaignPieces(road, registers)] : []
  if (!roster.length) return [...people, ...places, ...news, ...roadFor(road), ...story]

  const policy: Piece = { id: COURTSHIP_ELIGIBILITY, kind: 'eligibility', source, data: { approved: [], shared: [...SHARED_SCENES, 'battle/*'] } }
  const shared = new Set(SHARED_SCENES)
  const roads = roster.flatMap((her) => {
    const allies = each ? roster.filter((other) => other.party === her.party && other.id !== her.id).slice(0, 4) : []
    const who: RoadFor = { id: her.id, ...(her.temper && { temper: her.temper }), allies: Object.fromEntries(allies.map(({ id, name }, i) => [ALLIES[i]!, { id, name }])) }
    return roadFor(road, who).filter(({ id }) => {
      const name = id.slice('heroine/'.length + her.id.length + 1)
      return shared.has(name) || name.startsWith('battle/')
    })
  })
  return [...people, ...places, ...news, policy, ...roads, ...story]
}

/** With `registers`, the campaign and the world too, made out to everybody in them. */
export async function compile(road: Road, roster: readonly RosterEntry[] = [], each = true, registers?: Registers) {
  const pieces = packPieces(road, roster, each, registers)
  const release = `stand-in-${road.game}-${createHash('sha256').update(JSON.stringify(pieces)).digest('hex').slice(0, 12)}`
  return buildPack({ game: road.game, source: 'stand-in', release, pieces })
}
