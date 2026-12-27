// The campaign and the world, made out to somebody: one golden chapter becomes one for each party, pair, home or game it belongs
// to, with their own people and foes in it. Who that is comes from the registers, and never from here.
import type { Chapter, HeroineId, Piece, PieceId, Scene, Step } from './contracts.ts'
import { CHAPTERS, CHATS, RECORD, SCOPE, type ChapterBeat, type Per } from './campaign.ts'
import type { Road } from './check.ts'
import type { ParsedPiece } from './parse.ts'
import { registerProblems, type FoeEntry, type HomeEntry, type PartyEntry, type Registers } from './registers.ts'
import { ALLIES } from './tokens.ts'

const source = 'stand-in' as const

/** One of whatever a chapter belongs to, and everybody it may name. */
interface Owner { per: Exclude<Per, 'heroine'>; id: string; home?: HomeEntry; parties: readonly PartyEntry[]; five: readonly HeroineId[]; also: Readonly<Record<string, string | undefined>>; names: Readonly<Record<string, string>> }

export function ownersOf(registers: Registers): Owner[] {
  const { parties, pairs, homes, foes, last } = registers
  const lead = (p: PartyEntry) => p.members[0]!, byN = <T extends { n: number }>(list: readonly T[]) => [...list].sort((a, b) => a.n - b.n)
  const inHome = (home: string) => byN(parties.filter((p) => pairs.find((x) => x.n === p.pair)?.home === home))
  const nameOf = (slot: string | undefined) => foes.find((f) => f.slot === slot)?.name
  const party = (p: PartyEntry | undefined) => p?.name ?? 'the five'
  const place = (per: Owner['per'], id: string, five: readonly HeroineId[], of: readonly PartyEntry[], home: HomeEntry | undefined, also: Owner['also'], names: Record<string, string> = {}): Owner => ({
    per, id: per === 'game' ? SCOPE.game : `${SCOPE[per]}/${id}`, five, parties: of, ...(home && { home }), also,
    names: { ...names, ...(home && { home: home.name }), ...Object.fromEntries(Object.entries(also).flatMap(([who, slot]) => { const name = slot && (nameOf(slot) ?? registers.people.find((p) => p.id === slot)?.name); return name ? [[who, name]] : [] })) },
  })
  const homeOfPair = (n: number) => homes.find((h) => h.id === pairs.find((p) => p.n === n)!.home)!
  return [
    ...byN(parties).map((p) => place('party', `${p.n}`, p.members, [p], homeOfPair(p.pair), { lieutenant: p.lieutenant, herald: homeOfPair(p.pair).herald }, { party: party(p) })),
    ...byN(pairs).map((pair) => {
      const [a, b] = byN(parties.filter((p) => p.pair === pair.n)) as [PartyEntry, PartyEntry]
      return place('pair', `${pair.n}`, a.members, [a, b], homeOfPair(pair.n), { sister: lead(b), sister2: b.members[1], lieutenant: a.lieutenant, lieutenant2: b.lieutenant, herald: pair.herald }, { party: party(a), sisterparty: party(b) })
    }),
    ...homes.map((h) => place('home', h.id, inHome(h.id).slice(0, 5).map(lead), inHome(h.id), h, { herald: h.herald, queen: h.queens?.[0], queen2: h.queens?.[1] })),
    place('game', '', homes.flatMap((h) => inHome(h.id).slice(0, 1).map(lead)), byN(parties), undefined, { queen: last?.[0], queen2: last?.[1] }),
  ]
}

/** The things a scene may ask about, and who says and is what, once it belongs to somebody. */
function filler(road: Road, registers: Registers, at: Owner, who: Readonly<Record<string, string | undefined>>, base: string = at.id) {
  const nameOf = (id: string | undefined) => registers.people.find((p) => p.id === id)?.name
  const missing = (what: string): never => { throw new Error(`${at.id}: a chapter needs "${what}", and the registers don't say who that is`) }
  const speaker = (id: string) => (id in who ? who[id] ?? missing(id) : id)
  const words = (text: string) => text.replace(/\{([a-z0-9]+)\}/g, (raw, token: string) => {
    if (token in at.names) return at.names[token]!
    if (token === 'work') return registers.people.find((p) => p.id === who.her)?.work ?? road.book.silent.work
    if (token in who) return nameOf(who[token]) ?? registers.foes.find((f) => f.slot === who[token])?.name ?? missing(token)
    return raw
  })
  const steps = (list: readonly Step[]): Step[] => list.map((step): Step => {
    if ('say' in step) return { ...step, say: speaker(step.say), line: words(step.line) }
    if ('narrate' in step) return { narrate: words(step.narrate) }
    if ('note' in step) return { note: words(step.note), ...(step.thread && { thread: words(step.thread) }) }
    if ('choice' in step) return { ...step, options: step.options.map((o) => ({ ...o, label: words(o.label), ...(o.then && { then: steps(o.then) }) })) }
    if ('when' in step) {
      // `choice/chapter/strike/choice/<choice>`: the checker lets a chapter ask about nothing else.
      const [, , ...path] = step.when.split('/'), choice = path.pop()
      return { when: `${at.id}/${path.join('/')}#${choice}`, is: step.is!, then: steps(step.then), ...(step.else && { else: steps(step.else) }) }
    }
    // The game's battle reads whose chapter it is, which one, and which of its fights: `party/12/strike/objective`.
    if ('battle' in step) return { battle: `${base}/${step.battle}` }
    return step
  })
  return { speaker, words, steps }
}

const whoIn = (at: Owner): Record<string, string | undefined> => ({ her: at.five[0], ...Object.fromEntries(ALLIES.map((ally, i) => [ally, at.five[i + 1]])), ...at.also })

/** What a chapter waits for, as pieces: its own, everything inside whoever it belongs to, or the one they're part of. */
function waits(chapter: ChapterBeat, at: Owner, all: readonly Owner[]): PieceId[] {
  return chapter.after.flatMap((ref) => {
    const [per, id] = ref.includes(':') ? ref.split(':') as [Per, string] : [chapter.per, ref]
    if (per === 'heroine') return at.parties.map((p) => `heroine/${p.members[0]}/${id}`)
    if (per === at.per) return [`${at.id}/${id}`]
    const theirs = all.filter((other) => other.per === per && (at.per === 'game' || other.per === 'game' ||
      (other.parties.length < at.parties.length ? other.parties.every((p) => at.parties.includes(p)) : at.parties.every((p) => other.parties.includes(p)))))
    return theirs.map((other) => `${other.id}/${id}`)
  })
}

/** Every chapter and chat that's written, for everybody it belongs to. A chapter without all its scenes stays out. */
export function campaignPieces(road: Road, registers: Registers): Piece[] {
  const problems = registerProblems(registers)
  if (problems.length) throw new Error(`The registers can't fill a campaign:\n- ${problems.slice(0, 12).join('\n- ')}`)
  const written = new Map((road.campaign ?? []).map((p) => [p.id, p])), all = ownersOf(registers), out: Piece[] = []
  const scene = (id: PieceId, from: ParsedPiece, at: Owner, base: string, who = whoIn(at)): Piece => {
    const { speaker, words, steps } = filler(road, registers, at, who, base), { id: _, ...raw } = from.scene
    const data: Scene = { ...raw, title: words(raw.title), place: raw.place === 'here' ? at.home?.id ?? 'here' : raw.place, cast: raw.cast.map(speaker), steps: steps(raw.steps) }
    return { id, kind: 'scene', source, data } as Piece
  }
  for (const chapter of CHAPTERS[road.game]) {
    const card = written.get(`chapter/${chapter.id}`), scenes = chapter.scenes.map((s) => written.get(`chapter/${chapter.id}/${s.id}`))
    if (!card || scenes.some((s) => !s)) continue
    for (const at of all.filter((x) => x.per === chapter.per)) {
      const { words } = filler(road, registers, at, whoIn(at)), base = `${at.id}/${chapter.id}`
      const [journal, thread] = card.scene.steps.map((step) => ('narrate' in step ? words(step.narrate) : ''))
      const foes = (chapter.foes ?? []).flatMap((rank) => [at.also[rank], at.also[`${rank}2`]]).filter((slot): slot is string => !!slot)
      const data: Chapter = { title: words(card.title), act: chapter.act, steps: chapter.scenes.map((s) => ({ kind: s.id, scene: `${base}/${s.id}` })), after: waits(chapter, at, all), cast: [...at.five], foes, journal: journal!, thread: thread! }
      out.push({ id: base, kind: 'chapter', source, data } as Piece, ...chapter.scenes.map((s, i) => {
        const played = scene(`${base}/${s.id}`, scenes[i]!, at, base) as Piece<'scene'>
        // Its last scene ends it, and writes what the journal says of all of it.
        return i < chapter.scenes.length - 1 ? played : { ...played, data: { ...played.data, steps: [...played.data.steps, { note: journal!, thread: thread! }] } }
      }))
    }
  }
  // The record's scenes are the whole game's, and can ask what its own chapters asked.
  const everybody = all.find((x) => x.per === 'game')!
  for (const { id } of RECORD) { const beat = written.get(`record/${id}`); if (beat) out.push(scene(`record/${id}`, beat, everybody, everybody.id, everybody.also)) }
  for (const at of all.filter((x) => x.per === 'party')) {
    // One opens with each chapter they finish, in order: the two-woman talks from their first supper on, the five's from the one after.
    const theirs = CHAPTERS[road.game].filter(({ id, per }) => per === 'party' && out.some((piece) => piece.id === `${at.id}/${id}`)).map(({ id }) => `${at.id}/${id}`)
    const after = (nth: number): PieceId[] => [theirs[Math.min(nth, theirs.length - 1)] ?? `heroine/${at.five[0]}/gathering`]
    // Two of them: each with the next one round, and at a lamp with the one after. So everybody talks to all four.
    for (const [kind, count] of Object.entries(CHATS[road.game])) for (let n = 1; n <= count; n++) {
      const chat = written.get(`chat/${kind}/${n}`), a = at.five[(n - 1) % 5], b = at.five[(n - 1 + (kind === 'lamp' ? 2 : 1)) % 5]
      if (!chat) continue
      const talk = scene(`${at.id}/chat/${kind}/${n}`, chat, at, at.id, kind === 'five' ? whoIn(at) : { ...whoIn(at), a, b }) as Piece<'scene'>
      out.push({ ...talk, data: { ...talk.data, opens: { after: after(kind === 'five' ? n : n - 1), ...(kind === 'lamp' && { at: 'lamp' }) } } })
    }
  }
  return out
}

/** Foes by name with what they say, and the lines that belong to a place. */
export function worldPieces(road: Road, { foes, homes }: Pick<Registers, 'foes' | 'homes'>): Piece[] {
  const world = road.world ?? [], out: Piece[] = []
  const foeLines = (foe: FoeEntry): Piece[] => world.filter(({ id }) => id.startsWith(`foe/${foe.rank}/`)).map(({ id, scene }) => {
    const step = scene.steps[0] as Extract<Step, { say: string }>
    return { id: `foe/${foe.slot}/${id.split('/').slice(2).join('/')}`, kind: 'line', source, data: { ...step, say: foe.slot, line: step.line.replaceAll('{foe}', foe.name) } } as Piece
  })
  for (const foe of foes) {
    // A foe speaks in scenes like anybody else, so she has a name plate too.
    out.push({ id: `foe/${foe.slot}`, kind: 'foe', source, data: { ...foe.more, slot: foe.slot, name: foe.name, ...(foe.title && { title: foe.title }) } } as Piece, { id: `person/${foe.slot}`, kind: 'person', source, data: { name: foe.name } } as Piece, ...foeLines(foe))
  }
  for (const { id, scene } of world) if (!id.startsWith('foe/')) {
    const { id: _, ...data } = scene
    out.push({ id, kind: 'scene', source, data } as Piece)
  }
  for (const { id, name } of homes) out.push({ id: `place/${id}`, kind: 'place', source, data: { name } } as Piece)
  return out
}
