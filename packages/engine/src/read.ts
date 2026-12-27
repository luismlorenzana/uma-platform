import { artKey, LOOKS, MOODS, ART_KINDS, type ArtSlot } from './art.js'
import { fill, unknownTokens, type Player, type Words } from './player.js'
import { ALLIES, isAnyone, type CastId, type PieceId, type PlaceId } from './ids.js'
import type { Earned, Option, Scene, Spot, Step } from './scene.js'
import type { Look, Mood } from './art.js'
import { isSoundSlot, type SoundSlot } from './sound.js'

/** What the player answered, by choice, and how each battle ended (`battle:<id>` is `won` or `lost`). */
export type Answers = Readonly<Record<string, string>>
/** Looks up something outside the scene for a `when`: an earlier scene's choice, or a fact. */
export type Ask = (question: string) => string | undefined

export interface Standing { id: CastId; spot: Exclude<Spot, 'away'>; mood: Mood; look?: Look }
/** What the frame shows while a beat waits. */
export interface Stage { place: PlaceId | 'here'; time?: string; show: ArtSlot | null; cast: Standing[]
  /** What goes on playing. */
  music?: SoundSlot; air?: SoundSlot }

/** The points a scene waits at. Everything else has already been folded into the stage. */
export type Beat = { /** Played once as this beat arrives. */ sounds?: SoundSlot[] } & (
  | { kind: 'say'; who: CastId; line: string; mood: Mood; thought: boolean; stage: Stage }
  | { kind: 'narrate'; line: string; stage: Stage }
  | { kind: 'choice'; id: string; prompt?: string; options: Pick<Option, 'id' | 'label' | 'tone'>[]; picked?: string; stage: Stage }
  /** `canLose` when the scene has something to say about losing. Otherwise the player tries again. */
  | { kind: 'battle'; encounter: string; canLose?: true; outcome?: 'won' | 'lost'; stage: Stage }
  /** The door closes. It's always the last beat. */
  | { kind: 'door'; stage: Stage })

export interface Reading {
  /** Every beat up to the first unanswered one, which is last. */
  beats: Beat[]
  /** Nothing is left unanswered, so the last beat can end the scene. */
  whole: boolean
  /** What the scene gives, given these answers. Only counts once it's whole. */
  earned: Earned[]
  /** What it asked outside the scene, and was told. A replay is given the same, so it plays as it did. */
  asked: Record<string, string>
  /** The journal's line, given these answers. */
  note?: Note
}
export interface Note { line: string; thread?: string }

export const battleAnswer = (encounter: string): string => `battle:${encounter}`

/**
 * The one reader of a scene, for playing, the log and replay. The same scene and answers always give the same beats, so
 * a save needs one number to say where it is.
 */
export function readScene(scene: Scene, answers: Answers, her?: CastId, ask: Ask = () => undefined): Reading {
  const beats: Beat[] = []
  const earned: Earned[] = []
  const asked: Record<string, string> = {}
  const who = (id: CastId) => (id === 'her' ? her ?? scene.cast[0] ?? id : id)
  let once: SoundSlot[] = [], note: Note | undefined, closed = false
  const add = (beat: Beat) => { beats.push(once.length ? { ...beat, sounds: once } : beat); once = [] }
  let stage: Stage = { place: scene.place, ...(scene.time && { time: scene.time }), show: null, cast: [] }
  const looks = new Map<CastId, Look>()
  if (scene.look && (her ?? scene.cast[0])) looks.set(who('her'), scene.look)

  /** Who was given a spot by the scene. The rest share the frame: one in the middle, two facing, then all three. */
  const placed = new Set<CastId>()
  function place(id: CastId, spot?: Spot, mood?: Mood) {
    const now = stage.cast.find((p) => p.id === id)
    if (spot === 'away') { placed.delete(id); stage = { ...stage, cast: share(stage.cast.filter((p) => p.id !== id)) }; return }
    if (spot) placed.add(id)
    const look = looks.get(id)
    const next: Standing = { id, spot: spot ?? now?.spot ?? 'center', mood: mood ?? now?.mood ?? 'neutral', ...(look && { look }) }
    // Whoever stood exactly there gives way, and a fourth person takes the first one's place.
    const others = stage.cast.filter((p) => p.id !== id && !(spot && placed.has(p.id) && p.spot === spot))
    stage = { ...stage, cast: share(now ? stage.cast.filter((p) => p === now || others.includes(p)).map((p) => (p === now ? next : p)) : [...others.slice(-2), next]) }
  }
  function share(cast: Standing[]): Standing[] {
    const free = (cast.length === 1 ? ['center'] : cast.length === 2 ? ['left', 'right', 'center'] : ['left', 'center', 'right']) as Standing['spot'][]
    const left = free.filter((s) => !cast.some((p) => placed.has(p.id) && p.spot === s))
    return cast.map((p) => { const spot = placed.has(p.id) ? p.spot : left.shift() ?? 'center'; return spot === p.spot ? p : { ...p, spot } })
  }

  function walk(steps: readonly Step[]): boolean {
    for (const step of steps) {
      // Past the door, a scene only gives. Whatever else was written there is never shown.
      if (closed && !('earn' in step || 'note' in step || 'when' in step)) continue
      if ('say' in step) {
        const id = who(step.say)
        place(id, undefined, step.mood ?? 'neutral')
        add({ kind: 'say', who: id, line: step.line, mood: step.mood ?? 'neutral', thought: !!step.thought, stage })
      } else if ('narrate' in step) add({ kind: 'narrate', line: step.narrate, stage })
      else if ('choice' in step) {
        const option = step.options.find((o) => o.id === answers[step.choice])
        add({ kind: 'choice', id: step.choice, options: step.options.map(({ id, label, tone }) => ({ id, label, ...(tone && { tone }) })),
          ...(step.prompt && { prompt: step.prompt }), ...(option && { picked: option.id }), stage })
        if (!option || !walk(option.then ?? [])) return false
      } else if ('when' in step) {
        let answer = Object.hasOwn(answers, step.when) ? answers[step.when] : undefined
        if (answer === undefined) { answer = ask(step.when); if (answer !== undefined) asked[step.when] = answer }
        const met = step.is === undefined ? answer !== undefined : answer === step.is
        if (!walk(met ? step.then : step.else ?? [])) return false
      } else if ('battle' in step) {
        const outcome = answers[battleAnswer(step.battle)]
        const done = outcome === 'won' || outcome === 'lost' ? outcome : undefined
        add({ kind: 'battle', encounter: step.battle, ...(step.lost && { canLose: true as const }), ...(done && { outcome: done }), stage })
        if (!done || !walk((done === 'won' ? step.won : step.lost) ?? [])) return false
      } else if ('show' in step) stage = { ...stage, show: step.show && { ...step.show, subject: who(step.show.subject) } }
      else if ('move' in step) { if (step.look) looks.set(who(step.move), step.look); place(who(step.move), step.to) }
      else if ('place' in step) stage = { place: step.place, ...(step.time && { time: step.time }), show: null, cast: stage.cast, ...(stage.music && { music: stage.music }), ...(stage.air && { air: stage.air }) }
      else if ('sound' in step) {
        const { music: _, air: __, ...still } = stage
        if (step.sound === 'quiet') stage = still
        else if (step.sound.startsWith('music/')) stage = { ...stage, music: step.sound }
        else if (step.sound.startsWith('place/')) stage = { ...stage, air: step.sound }
        else once.push(step.sound)
      }
      else if ('earn' in step) { if (!earned.includes(step.earn)) earned.push(step.earn) }
      else if ('note' in step) note = { line: step.note, ...(step.thread && { thread: step.thread }) }
      else if ('door' in step) { add({ kind: 'door', stage: { ...stage, show: null, cast: [] } }); closed = true }
    }
    return true
  }
  const whole = walk(scene.steps)
  return { beats, whole, earned: whole ? earned : [], asked, ...(whole && note && { note }) }
}

/** What somebody says, or the world does, as one thing that can have been read. A choice, a fight and a door are never passed over as read. */
export const lineKey = (beat: Beat): string | undefined => (beat.kind === 'say' ? `${beat.who}: ${beat.line}` : beat.kind === 'narrate' ? beat.line : undefined)

/**
 * Where Skip lands: the next thing that needs the player, or the last beat. Given what's been read, it also stops at the
 * first line that hasn't been.
 */
export function skipTo({ beats }: Reading, at: number, read?: ReadonlySet<string>): number {
  const next = beats.findIndex((b, i) => {
    if (i <= at) return false
    if ((b.kind === 'choice' && !b.picked) || (b.kind === 'battle' && !b.outcome) || b.kind === 'door') return true
    const line = lineKey(b)
    return !!read && line !== undefined && !read.has(line)
  })
  return next < 0 ? Math.max(at, beats.length - 1) : next
}

/** Pictures worth fetching while a line is read: the next few beats' stages. */
export function comingArt({ beats }: Reading, at: number, ahead = 2): ArtSlot[] {
  const slots = new Map<string, ArtSlot>()
  for (const beat of beats.slice(at + 1, at + 1 + ahead)) for (const slot of stageArt(beat.stage)) slots.set(artKey(slot), slot)
  return [...slots.values()]
}
export const stageArt = (stage: Stage): ArtSlot[] => [
  ...(stage.show ? [stage.show] : []),
  ...(stage.place !== 'here' ? [{ kind: 'place', subject: stage.place, ...(stage.time && { look: stage.time }) } as ArtSlot] : []),
  ...stage.cast.map((p): ArtSlot => ({ kind: 'portrait', subject: p.id, mood: p.mood, ...(p.look && { look: p.look }) })),
]

export const say = (line: string, player: Player, words?: Words): string => fill(line, player, words)

// --- checks -----------------------------------------------------------------

export interface Problem { piece: PieceId; at: string; says: string }

const SPOTS = ['left', 'center', 'right', 'away']
const EARNED = /^(?:tier\/(?:met|friend|trusted|dating|true-love)|perk\/(?:friend|trusted|dating|true-love)|ending|fact\/[a-z0-9]+(?:[._-][a-z0-9]+)*)$/
/** Checks a scene someone wrote or built. An empty list means the player can reach the end of it. */
/** What a line leaves for somebody else to fill in. Lending a road names her other four, and a fight tells its storyteller who did it, and to whom. */
export const lentTokens = (piece: PieceId): readonly string[] => (piece.startsWith('teller/') ? ['who', 'whom'] : isAnyone(piece.split('/')[1] ?? '') ? ALLIES : [])

export function checkScene(piece: PieceId, scene: Scene, known?: { cast?: (id: CastId) => boolean; place?: (id: PlaceId) => boolean }): Problem[] {
  const found: Problem[] = []
  const bad = (at: string, says: string) => { found.push({ piece, at, says }) }
  const choices = new Set<string>()
  if (!scene || typeof scene !== 'object') { bad('scene', 'is not a scene'); return found }
  if (typeof scene.title !== 'string' || !scene.title.trim()) bad('title', 'is missing')
  if (!Array.isArray(scene.cast)) bad('cast', 'is not a list')
  if (scene.look && !LOOKS.includes(scene.look)) bad('look', `"${scene.look}" is not one of the looks`)
  const cast = new Set<string>([...(Array.isArray(scene.cast) ? scene.cast : []), 'her'])
  for (const id of cast) if (id !== 'her' && known?.cast && !known.cast(id)) bad('cast', `nobody is called "${id}"`)
  const atPlace = (at: string, id: PlaceId) => { if (typeof id !== 'string' || (id !== 'here' && known?.place && !known.place(id))) bad(at, `no place is called "${String(id)}"`) }
  atPlace('place', scene.place)
  const line = (at: string, text: unknown) => {
    if (typeof text !== 'string' || !text.trim()) { bad(at, 'has no words'); return }
    for (const token of unknownTokens(text, lentTokens(piece))) bad(at, `nothing fills {${token}}`)
  }
  const person = (at: string, id: unknown) => { if (typeof id !== 'string' || !cast.has(id)) bad(at, `"${String(id)}" is not in the cast`) }
  const mood = (at: string, m: unknown) => { if (m !== undefined && !(MOODS as readonly unknown[]).includes(m)) bad(at, `"${String(m)}" is not one of the moods`) }
  function walk(steps: unknown, path: string): number {
    if (!Array.isArray(steps)) { bad(path, 'is not a list of steps'); return 0 }
    let spoken = 0
    ;(steps as Step[]).forEach((step, i) => {
      const at = `${path}[${i}]`
      if (!step || typeof step !== 'object') bad(at, 'is not a step')
      else if ('say' in step) { spoken++; person(at, step.say); line(at, step.line); mood(at, step.mood) }
      else if ('narrate' in step) { spoken++; line(at, step.narrate) }
      else if ('choice' in step) {
        spoken++
        if (choices.has(step.choice)) bad(at, `asks "${step.choice}" twice`)
        choices.add(step.choice)
        if (step.prompt !== undefined) line(at, step.prompt)
        if (!Array.isArray(step.options) || step.options.length < 1 || step.options.length > 4) bad(at, 'needs 1 to 4 answers')
        else {
          if (new Set(step.options.map((o) => o.id)).size !== step.options.length) bad(at, 'has two answers with one id')
          step.options.forEach((o, n) => { line(`${at}.options[${n}]`, o.label); if (o.then) walk(o.then, `${at}.options[${n}].then`) })
        }
      } else if ('when' in step) {
        if (!step.when.includes('#') && !/^(?:fact\/|battle:|tier\/(?:met|friend|trusted|dating|true-love)$)/.test(step.when) && !choices.has(step.when)) bad(at, `"${step.when}" has not been asked yet`)
        walk(step.then, `${at}.then`)
        if (step.else) walk(step.else, `${at}.else`)
      } else if ('battle' in step) { spoken++; if (step.won) walk(step.won, `${at}.won`); if (step.lost) walk(step.lost, `${at}.lost`) }
      else if ('show' in step) { if (step.show && !ART_KINDS.includes(step.show.kind)) bad(at, `"${step.show.kind}" is not a kind of picture`) }
      else if ('move' in step) { person(at, step.move); if (!SPOTS.includes(step.to)) bad(at, `"${String(step.to)}" is not a spot`) }
      else if ('place' in step) atPlace(at, step.place)
      else if ('sound' in step) { if (step.sound !== 'quiet' && !isSoundSlot(step.sound)) bad(at, `"${String(step.sound)}" is not a sound`) }
      else if ('earn' in step) { if (!EARNED.test(step.earn)) bad(at, `"${step.earn}" is not something a scene can give`) }
      else if ('note' in step) { line(at, step.note); if (step.thread !== undefined) line(at, step.thread) }
      else if ('door' in step) {
        // Nothing past the threshold is written, so nothing can be shown by mistake.
        const after = (steps as Step[]).slice(i + 1).find((s) => s && !('earn' in s || 'note' in s))
        if (after) bad(at, 'closes the door, and the scene goes on after it')
        if (path !== 'steps') bad(at, 'closes the door inside a branch: it ends the whole scene')
      }
      else bad(at, 'is not a step this version knows')
    })
    return spoken
  }
  if (walk(scene.steps, 'steps') === 0 && Array.isArray(scene.steps)) bad('steps', 'nobody says anything')
  return found
}
