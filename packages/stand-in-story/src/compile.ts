// Turns a road into the pack the games load: contracts.md version 1, "Content packs". Every file is named by its hash, so
// the same road always gives the same bytes. When uma-engine 0.2.0 is on main, `writeLayout` becomes its `buildPack`.
import { createHash } from 'node:crypto'
import type { DateCard, Game, HeroineId, Hold, Pack, PackRef, Piece, Scene, Step } from './contracts.ts'
import { beats } from './beats.ts'
import type { Road } from './check.ts'
import { HOLD, isHeld } from './hold.ts'
import { walk } from './parse.ts'
import { ALLIES, type Ally } from './tokens.ts'

/** Who the road is made out to. `anyone` is the copy every Heroine can fall back to. */
export interface RoadFor { id: HeroineId; allies?: Partial<Record<Ally, { id: HeroineId; name: string }>> }
export const ANYONE: RoadFor = { id: 'anyone' }

/** One Heroine in the private roster: names never sit in git, so they come from the machine that builds the pack. */
export interface RosterEntry { id: HeroineId; name: string; party: number; home?: string; work?: string }

type AnyPiece = Piece | { id: string; kind: 'hold'; source: 'stand-in'; data: Hold }

/** Her whole road, as the engine's pieces. A held Heroine gets only what the hold serves. */
export function roadFor(road: Road, who: RoadFor = ANYONE): Piece[] {
  const { book, game } = road
  const byId = new Map(road.pieces.map((piece) => [piece.id, piece.scene]))
  const at = (name: string) => `heroine/${who.id}/${name}`
  const fact = (name: string) => `fact/${who.id}.${name.replaceAll('/', '-')}` as const
  const ally = (id: Ally) => who.allies?.[id]
  const speaker = (id: string) => ally(id as Ally)?.id ?? id
  const words = (text: string) => text.replace(/\{(ally[1-4])\}/g, (_, id: Ally) => ally(id)?.name ?? book.silent.allies[id])

  // The scenes something asks about: each leaves a fact behind when it ends.
  const asked = new Set(road.pieces.flatMap((piece) => [...walk(piece.scene.steps)].flatMap((step) => ('when' in step && step.when.startsWith('piece/') ? [step.when.slice(6)] : []))))

  const steps = (list: readonly Step[]): Step[] => list.flatMap((step): Step[] => {
    if ('say' in step) return [{ ...step, say: speaker(step.say), line: words(step.line) }]
    if ('narrate' in step) return [{ narrate: words(step.narrate) }]
    if ('choice' in step) return [{ ...step, options: step.options.map((option) => ({ ...option, label: words(option.label), ...(option.then && { then: steps(option.then) }) })) }]
    if ('when' in step) {
      const inside = { then: steps(step.then), ...(step.else && { else: steps(step.else) }) }
      if (step.when === 'tier') return [{ when: fact(step.is!), ...inside }]
      if (step.when.startsWith('piece/')) return [{ when: fact(step.when.slice(6)), ...inside }]
      const [, ...path] = step.when.split('/')
      const choice = path.pop()
      return [{ when: `${at(path.join('/'))}#${choice}`, is: step.is!, ...inside }]
    }
    if ('show' in step && step.show) return [{ show: { ...step.show, look: 'opening-2' } }]
    if ('earn' in step && step.earn.startsWith('tier/')) return [step, { earn: fact(step.earn.slice(5)) }]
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
  for (const { id } of beats(game)) {
    if (isHeld(who.id, id)) continue
    const day = /^date\/(\d)$/.exec(id)
    if (day) {
      // The calendar offers a card. The day itself opens the invitation's scene, where the engine looks for it.
      const n = Number(day[1])
      const { title, place } = byId.get(id)!
      out.push(piece(id, 'date', { title, place, ...(n === 1 && { anyDay: true }), ...(n === 2 && { work: true }), kind: book.dates[n - 1] } as DateCard))
    } else if (id.endsWith('/invite')) {
      const first = scene(id.replace('/invite', '')), then = scene(id)
      const moved: Step[] = then.place === first.place || then.place === 'here' ? [] : [{ place: then.place }]
      out.push(piece(id, 'scene', { ...first, cast: [...new Set([...first.cast, ...then.cast])], steps: [...first.steps, ...moved, ...then.steps] }))
    } else if (id.startsWith('perk/') || id.startsWith('battle/')) {
      const [line] = scene(id).steps
      out.push(piece(id, 'line', line as Piece<'line'>['data']))
    } else out.push(piece(id, 'scene', id === 'ending' ? scene(id, [{ earn: 'ending' }]) : { ...scene(id), ...(id.endsWith('/night') && { time: 'night' }) }))
  }
  return out
}

/** Every piece of one game's stand-in pack: its people, its places, the road, and a road each when there's a roster. */
export function packPieces(road: Road, roster: readonly RosterEntry[] = []): AnyPiece[] {
  const { book } = road
  const source = 'stand-in' as const
  const people: Piece[] = [
    { id: 'person/anyone', kind: 'person', source, data: { name: book.silent.her, work: book.silent.work, home: book.silent.home } },
    ...ALLIES.map((id): Piece => ({ id: `person/${id}`, kind: 'person', source, data: { name: book.silent.allies[id] } })),
    ...book.cast.filter(({ id }) => id !== 'her' && !(ALLIES as readonly string[]).includes(id)).map(({ id, name }): Piece => ({ id: `person/${id}`, kind: 'person', source, data: { name } })),
    ...roster.map(({ id, name, party, home, work }): Piece => ({ id: `person/${id}`, kind: 'person', source, data: { name, party, home: home ?? book.silent.home, work: work ?? book.silent.work } })),
  ]
  const places = book.places.map(({ id, name }): Piece => ({ id: `place/${id}`, kind: 'place', source, data: { name } }))
  const roads = roster.map((her) => {
    const four = roster.filter((other) => other.party === her.party && other.id !== her.id).slice(0, 4)
    return roadFor(road, { id: her.id, allies: Object.fromEntries(four.map((other, i) => [ALLIES[i]!, { id: other.id, name: other.name }])) })
  })
  return [...people, ...places, { id: 'hold/stand-in', kind: 'hold', source, data: HOLD }, ...roadFor(road), ...roads.flat()]
}

const sha256 = (body: string) => createHash('sha256').update(body).digest('hex')

export function writeLayout(game: Game, pieces: readonly AnyPiece[], previous?: PackRef): { ref: PackRef; pack: Pack; files: Map<string, string> } {
  const files = new Map<string, string>()
  const parts: Pack['parts'] = {}
  const groups = new Map<string, AnyPiece[]>()
  for (const piece of [...pieces].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))) {
    const [first, second] = piece.id.split('/')
    const name = first === 'heroine' ? `${first}/${second}` : first!
    groups.set(name, [...(groups.get(name) ?? []), piece])
  }
  for (const [name, list] of groups) {
    const body = `${JSON.stringify({ schema: 1, pieces: list })}\n`
    const hash = sha256(body)
    const path = `files/${name.replaceAll('/', '-')}.${hash}.json`
    files.set(path, body)
    parts[name] = { path, sha256: hash, bytes: Buffer.byteLength(body), pieces: list.length }
  }
  const release = `stand-in-${game}-${sha256(JSON.stringify(parts)).slice(0, 12)}`
  const pack: Pack = { schema: 1, game, source: 'stand-in', release, ...(previous && { previous }), parts }
  const manifest = `${JSON.stringify(pack)}\n`
  const ref = { release, sha256: sha256(manifest) }
  files.set(`packs/${release}.${ref.sha256}.json`, manifest)
  files.set('stand-in.json', `${JSON.stringify({ schema: 1, pack: ref })}\n`)
  return { ref, pack, files }
}

export const compile = (road: Road, roster: readonly RosterEntry[] = []) => writeLayout(road.game, packPieces(road, roster))
