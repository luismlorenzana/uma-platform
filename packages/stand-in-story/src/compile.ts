// Turns a road into the pack the games load (contracts.md, "Content packs"). The engine writes the files, so a pack here is
// a pack there.
import { createHash } from 'node:crypto'
import { ANYONE, anyoneIn, buildPack, COURTSHIP_ELIGIBILITY } from '@luismlorenzana/uma-engine'
import type { DateCard, HeroineId, Piece, Scene, Step } from './contracts.ts'
import { askedOf } from './asked.ts'
import { beats, type Tier } from './beats.ts'
import type { Road } from './check.ts'
import { campaignPieces, worldPieces } from './fill.ts'
import { walk } from './parse.ts'
import type { Registers } from './registers.ts'
import { VOICED, type Voiced } from './tempers.ts'
import { ALLIES } from './tokens.ts'

/** What anybody may borrow while her own portrayal waits for its review: her opening, and what she says in a fight. */
export const SHARED: readonly string[] = ['opening-1', 'opening-2', 'gathering', 'battle/*']

/**
 * The road, as the engine's pieces. It's written once and lent: the engine makes it out to whoever has none of her own, with
 * her name and her own four in it. With a temperament, only what's written in that one.
 */
export function roadFor(road: Road, temper?: Voiced): Piece[] {
  const { book, game } = road
  const written = (temper ? road.voices?.[temper] : road.pieces) ?? []
  // What a game asked for later is in the pack once it's written.
  const byId = new Map(written.map((piece) => [piece.id, piece.scene])), sheet = [...beats(game), ...askedOf(game)].filter(({ id }) => byId.has(id))
  const at = (name: string) => `heroine/${ANYONE}/${name}`
  const fact = (name: string) => `fact/${ANYONE}.${name.replaceAll('/', '-')}` as const

  // The scenes something asks about: each leaves a fact behind when it ends, whoever tells it.
  const asked = new Set([road.pieces, ...Object.values(road.voices ?? {})].flat().flatMap((piece) => [...walk(piece!.scene.steps)].flatMap((step) => ('when' in step && step.when.startsWith('piece/') ? [step.when.slice(6)] : []))))

  const steps = (list: readonly Step[]): Step[] => list.map((step): Step => {
    if ('choice' in step) return { ...step, options: step.options.map((option) => ({ ...option, ...(option.then && { then: steps(option.then) }) })) }
    if ('when' in step) {
      const inside = { then: steps(step.then), ...(step.else && { else: steps(step.else) }) }
      if (step.when === 'tier') return { when: `tier/${step.is as Tier}`, ...inside }
      if (step.when.startsWith('piece/')) return { when: fact(step.when.slice(6)), ...inside }
      const [, ...path] = step.when.split('/')
      const choice = path.pop()
      return { when: `${at(path.join('/'))}#${choice}`, is: step.is!, ...inside }
    }
    if ('show' in step && step.show) return { show: { ...step.show, look: 'opening-2' } }
    return step
  })
  const scene = (name: string, extra: Step[] = []): Scene => {
    const { id: _, ...source } = byId.get(name)! as Scene & { id: string }
    return { ...source, cast: source.cast.map((id) => (id === 'her' ? ANYONE : id)), steps: [...steps(source.steps), ...extra, ...(asked.has(name) ? [{ earn: fact(name) }] : [])] }
  }
  const whose = temper ? anyoneIn(temper) : ANYONE
  const piece = <K extends Piece['kind']>(name: string, kind: K, data: Piece<K>['data']) =>
    ({ id: `heroine/${whose}/${name}`, kind, source: 'stand-in', heroine: ANYONE, data }) as Piece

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
    } else if (id.endsWith('/night')) {
      // Every night ends at the threshold. The morning is a scene of its own.
      out.push(piece(id, 'scene', { ...scene(id, byId.get(id)!.steps.some((step) => 'door' in step) ? [] : [{ door: true }]), time: 'night' }))
    } else out.push(piece(id, 'scene', scene(id, id === 'ending' ? [{ earn: 'ending' }] : [])))
  }
  if (!temper) for (const { id, data } of road.days?.tells ?? []) out.push(piece(id, 'tell', data))
  return out
}

/** Who's in the game, and whose portrayals have been reviewed. Anybody who isn't in `approved` borrows only what's {@link SHARED}. */
export interface Cast { registers: Registers; approved: readonly HeroineId[] }

/** Everything a golden pack holds. With no cast it's a reading sample: one road, made out to nobody and lent to nobody. */
export function packPieces(road: Road, cast?: Cast): Piece[] {
  const { book } = road, source = 'stand-in' as const
  const place = (id: string, name: string): Piece => ({ id: `place/${id}`, kind: 'place', source, data: { name } })
  const own: Piece[] = [
    { id: `person/${ANYONE}`, kind: 'person', source, data: { name: book.silent.her, work: book.silent.work, home: book.silent.home } },
    ...ALLIES.map((id): Piece => ({ id: `person/${id}`, kind: 'person', source, data: { name: book.silent.allies[id] } })),
    ...book.cast.filter(({ id }) => id !== 'her' && !(ALLIES as readonly string[]).includes(id)).map(({ id, name }): Piece => ({ id: `person/${id}`, kind: 'person', source, data: { name } })),
    ...book.places.map(({ id, name }) => place(id, name)),
    ...(road.days?.news ?? []).map(({ id, data }): Piece => ({ id, kind: 'news', source, data })),
    ...roadFor(road), ...VOICED.flatMap((temper) => roadFor(road, temper)),
  ]
  if (!cast) return own

  const { registers, approved } = cast, { people, parties, pairs } = registers
  const strangers = approved.filter((id) => !people.some((person) => person.id === id))
  if (strangers.length) throw new Error(`${strangers.length} of the approved portrayals are of nobody in this game`)
  const named = people.map(({ id, name, party, home, work, colour, temper, more }): Piece => ({ id: `person/${id}`, kind: 'person', source, data: { ...more, name, party, home: home ?? book.silent.home, work: work ?? book.silent.work, ...(colour && { colour }), ...(temper && temper !== 'bold' && { temper }) } }))
  const fives = parties.map(({ n, name, members, pair, wave, lieutenant }): Piece => ({ id: `party/${n}`, kind: 'party', source, data: {
    number: n, members: [...members], pair, ...(name && { name }), ...(wave && { wave }), ...(lieutenant && { foe: lieutenant }),
    ...Object.fromEntries(parties.filter((other) => other.pair === pair && other.n !== n).map((other) => ['sister', other.n])), home: pairs.find((p) => p.n === pair)!.home,
  } }))
  const policy: Piece = { id: COURTSHIP_ELIGIBILITY, kind: 'eligibility', source, data: { approved: [...approved].sort(), shared: [...SHARED] } }
  const here = new Set(own.map(({ id }) => id))
  return [...own, ...named, ...fives, policy, ...worldPieces(road, registers).filter(({ id }) => !here.has(id)), ...campaignPieces(road, registers)]
}

/** A release's name says what's in it, so the same words always make the same one. */
export const releaseName = (kind: string, what: readonly unknown[]): string => `${kind}-${createHash('sha256').update(JSON.stringify(what)).digest('hex').slice(0, 12)}`

export async function compile(road: Road, cast?: Cast) {
  const pieces = packPieces(road, cast)
  return buildPack({ game: road.game, source: 'stand-in', release: releaseName(`stand-in-${road.game}`, pieces), pieces })
}
