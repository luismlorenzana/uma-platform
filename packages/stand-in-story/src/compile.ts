// Turns a road into the pack the games load (contracts.md, "Content packs"). The engine writes the files, so a pack here is
// a pack there.
import { createHash } from 'node:crypto'
import { buildPack } from '@luismlorenzana/uma-engine'
import type { DateCard, HeroineId, Piece, Scene, Step } from './contracts.ts'
import { beats, friendBeats, type Tier } from './beats.ts'
import type { Road } from './check.ts'
import { HOLD, isFriend, isHeld, isJudged, isRomance } from './hold.ts'
import { walk } from './parse.ts'
import { temperOf, type Temper } from './tempers.ts'
import { ALLIES, type Ally } from './tokens.ts'

/** Who the road is made out to. `anyone` is the copy every Heroine can fall back to. */
export interface RoadFor { id: HeroineId; temper?: Temper; allies?: Partial<Record<Ally, { id: HeroineId; name: string }>> }
export const ANYONE: RoadFor = { id: 'anyone' }

/** An invented woman, for trying a pack out. She's nobody's character, so there's nobody to judge. */
export const TRIAL = 'trial-'

/** One Heroine in the private roster: names never sit in git, so they come from the machine that builds the pack. */
export interface RosterEntry { id: HeroineId; name: string; party: number; home?: string; work?: string }

/** The scenes her temperament has its own version of. */
const voiced = (road: Road, { id, temper = temperOf(id) }: RoadFor) => (temper === 'bold' || isFriend(id) ? [] : road.voices?.[temper] ?? [])

/** Her whole road, as the engine's pieces: her temperament's version of a scene, or everyone's. A held Heroine gets what the hold
 *  serves, then the friendship road. */
export function roadFor(road: Road, who: RoadFor = ANYONE): Piece[] {
  const { book, game } = road
  const friend = isFriend(who.id)
  const sheet = friend ? [...beats(game).filter(({ id }) => !isHeld(who.id, id)), ...friendBeats(game)] : beats(game)
  const written = friend ? [...road.pieces.filter(({ id }) => !isHeld(who.id, id)), ...road.friends ?? []] : road.pieces
  const byId = new Map([...written, ...voiced(road, who)].map((piece) => [piece.id, piece.scene]))
  const at = (name: string) => `heroine/${who.id}/${name}`
  const fact = (name: string) => `fact/${who.id}.${name.replaceAll('/', '-')}` as const
  // Her friends are her party, except in a romance scene, where a held one's part goes to somebody invented.
  let courting = false
  const ally = (id: Ally) => { const found = who.allies?.[id]; return courting && found && isFriend(found.id) ? undefined : found }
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
    courting = isRomance(name)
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
  for (const { id, data } of (friend ? road.friendDays : road.days)?.tells ?? []) out.push(piece(id, 'tell', data))
  return out
}

/**
 * Every piece of one game's stand-in pack: its people, its places and the road. With a roster, everyone's name too, and with
 * `each` a road made out to each of them. Without `each`, the engine (0.3.0) makes `heroine/anyone` out to whoever has none,
 * and a Heroine carries only what's hers: the friendship road if she's held, or the scenes written for her temperament.
 */
export function packPieces(road: Road, roster: readonly RosterEntry[] = [], each = true): Piece[] {
  const { book } = road
  const source = 'stand-in' as const
  const unjudged = roster.filter(({ id }) => !isJudged(id) && !id.startsWith(TRIAL)).map(({ id }) => id)
  if (unjudged.length) throw new Error(`Nobody has judged ${unjudged.join(', ')}: put each in HELD or CLEARED in src/hold.ts first`)
  const people: Piece[] = [
    { id: 'person/anyone', kind: 'person', source, data: { name: book.silent.her, work: book.silent.work, home: book.silent.home } },
    ...ALLIES.map((id): Piece => ({ id: `person/${id}`, kind: 'person', source, data: { name: book.silent.allies[id] } })),
    ...book.cast.filter(({ id }) => id !== 'her' && !(ALLIES as readonly string[]).includes(id)).map(({ id, name }): Piece => ({ id: `person/${id}`, kind: 'person', source, data: { name } })),
    ...roster.map(({ id, name, party, home, work }): Piece => ({ id: `person/${id}`, kind: 'person', source, data: { name, party, home: home ?? book.silent.home, work: work ?? book.silent.work, ...(!isFriend(id) && { temperament: temperOf(id) }) } })),
  ]
  const places = book.places.map(({ id, name }): Piece => ({ id: `place/${id}`, kind: 'place', source, data: { name } }))
  const news = (road.days?.news ?? []).map(({ id, data }): Piece => ({ id, kind: 'news', source, data }))
  const roads = roster.map((her) => {
    const four = roster.filter((other) => other.party === her.party && other.id !== her.id).slice(0, 4)
    const who: RoadFor = { id: her.id, allies: Object.fromEntries(four.map((other, i) => [ALLIES[i]!, { id: other.id, name: other.name }])) }
    if (each || isFriend(her.id)) return roadFor(road, who)
    const hers = new Set(voiced(road, who).map(({ id }) => `heroine/${her.id}/${id}`))
    return hers.size ? roadFor(road, who).filter(({ id }) => hers.has(id)) : []
  })
  return [...people, ...places, ...news, { id: 'hold/stand-in', kind: 'hold', source, data: HOLD }, ...roadFor(road), ...roads.flat()]
}

export async function compile(road: Road, roster: readonly RosterEntry[] = [], each = true) {
  const pieces = packPieces(road, roster, each)
  const release = `stand-in-${road.game}-${createHash('sha256').update(JSON.stringify(pieces)).digest('hex').slice(0, 12)}`
  return buildPack({ game: road.game, source: 'stand-in', release, pieces })
}
