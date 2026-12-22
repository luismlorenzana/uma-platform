import { bondOf, DATE_KINDS, DAY_MOODS, HELD, isHeld, hasTier, life as lifeModule, STEPS, STORY_DAYS, TIERS_BY_STEP, type CastEntry, type DateOffer, type DayMood, type LifeCommand, type LifeState, type RoadStep } from '../index.js'
import type { HeroineId, Library, PieceId, PieceKinds, StoryState } from '@luismlorenzana/uma-engine'
import { heroinesOf, useNext } from '@luismlorenzana/uma-engine/react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { hash } from '../dice.js'
import { asFriends, onAir, wordsOf, say } from '../words/index.js'

declare module '@luismlorenzana/uma-engine' {
  interface Person { area?: string; job?: string; ties?: HeroineId[] }
  // The stand-in story's own shapes, word for word: TypeScript refuses two that differ.
  interface PieceKinds {
    /** Women a pack keeps out of the bond half, and the few pieces they do get. */
    hold: { heroines: string[]; serves: string[]; why: string }
    /** How she is today: two things you'd notice, why, and how she'd say it once you're together. */
    tell: { see: [string, string]; why: string; told: string }
    /** A small story about two of them, a line a day. */
    news: { title: string; days: string[] }
  }
}

/** Everything a Life screen needs, over the engine's own `useNext`. */
export function useLife() {
  const next = useNext()
  const state = next.state<LifeState>('life'), story = next.state<StoryState>('story'), { game } = next.config
  const words = useMemo(() => wordsOf(game), [game]), air = useMemo(() => onAir(words), [words])
  /** Still a voice on the channel, so the words are the ones you'd say down a line (UC66). */
  const away = useCallback((id: HeroineId | undefined) => game === 'cyberpunk' && !!id && !!state && !bondOf(state, id).aboard, [game, state])
  const friends = useMemo(() => [asFriends(words), asFriends(air, true)] as const, [words, air])
  /** What's said to her: down the line, and only ever as a friend when that's what she is. */
  const wordsFor = useCallback((id: HeroineId | undefined) => (id && isHeld(state?.cast ?? {}, id) ? friends[away(id) ? 1 : 0] : away(id) ? air : words), [away, air, words, friends, state])
  const name = useCallback((id: HeroineId | undefined) => { const p = id ? next.person(id) : undefined; return p?.short ?? p?.name ?? 'Someone' }, [next.person]) // eslint-disable-line react-hooks/exhaustive-deps -- the lookup never changes
  /** Her own tells once her part is open, and the street's news. The book's lines until then, and whenever a pack has none. */
  const [tells, setTells] = useState<Tells>({}), [papers, setPapers] = useState<readonly Paper[]>()
  const tell = useCallback((id: HeroineId, mood: DayMood) => {
    const own = away(id) ? undefined : tells[id]?.[mood], { tells: seen, reasons, told } = wordsFor(id)
    return own ? { see: own.see, why: own.why, told: `“${own.told}”` } : { see: seen[mood], why: reasons[mood], told: told[mood] }
  }, [away, tells, wordsFor])
  const own = useMemo(() => words.news.map((days): Paper => ({ days })), [words])
  const { send: raw, session, go } = next
  const [trouble, setTrouble] = useState('')
  const act = useCallback((command: LifeCommand) => {
    const reply = raw(command)
    setTrouble(reply.ok ? '' : reply.reason)
    return reply.ok
  }, [raw])
  /** Plays a scene when the pack has it. False when it hasn't, so the day goes on without it. */
  const play = useCallback(async (piece: PieceId, heroine: HeroineId) => {
    if (!await next.library.find(piece, 'scene').catch(() => undefined)) return false
    const reply = await session.play(piece, heroine)
    if (reply.ok) go('scene'); else setTrouble(reply.reason)
    return reply.ok
  }, [next.library, session, go])
  const asked = useRef(new Set<HeroineId>()), cast = useRef(state?.cast)
  cast.current = state?.cast
  /** Reads her own part of the pack, once a sitting, so a new release reaches a save that already knows her. */
  const refresh = useCallback((id: HeroineId) => {
    if (asked.current.has(id)) return
    asked.current.add(id)
    void tellsOf(next.library, id).then((found) => setTells((old) => ({ ...old, [id]: found })))
    void entryOf(next.library, id).then((entry) => {
      const was = cast.current?.[id], now = { ...was, ...entry }
      if (JSON.stringify(was) !== JSON.stringify(now)) act({ type: 'life/know', heroine: id, entry })
    }, () => asked.current.delete(id))
  }, [next.library, act])
  return { ...next, tell, refresh, news: papers ?? own, setPapers, game, words, air, away, wordsFor, state, story, name, act, play, trouble, say }
}
export type Life = ReturnType<typeof useLife>

/** What her part of the pack holds: how far her road goes, and the evenings she has in mind. */
export async function entryOf(library: Library, heroine: HeroineId): Promise<CastEntry> {
  const at = `heroine/${heroine}/`, rows = await library.list(`heroine/${heroine}`), has = new Set(rows.map((r) => r.id.slice(at.length)))
  const upTo = STEPS.reduce<{ tier?: CastEntry['upTo']; open: boolean }>((far, step) => {
    const tier = TIERS_BY_STEP[step]
    return !far.open || !tier ? far : has.has(step) ? { tier, open: true } : { ...far, open: false }
  }, { open: true }).tier
  const numbers = [...new Set(rows.flatMap((r) => { const m = /^date\/(\d+)(?:\/|$)/.exec(r.id.slice(at.length)); return m ? [Number(m[1])] : [] }))].sort((a, b) => a - b)
  const dates = await Promise.all(numbers.map(async (n): Promise<DateOffer> => {
    const card = (await library.find(`${at}date/${n}`, 'date').catch(() => undefined))?.data
    return { n, kind: card?.kind ?? DATE_KINDS[(n - 1) % DATE_KINDS.length]!, ...(card?.place && card.place !== 'here' && { place: card.place }), ...(card?.seasons?.length === 1 && { season: card.seasons[0]! }) }
  }))
  return { unwritten: has.size > 0 && !has.has('met'), missing: STEPS.filter((s) => !TIERS_BY_STEP[s] && !has.has(s)), ...(upTo && { upTo }), ...(hasTier(upTo ?? null, 'dating') && { dates }) }
}

/** A small story and its four days. The stand-in story's have a title, so a line makes sense on its third day too. */
interface Paper { title?: string; days: readonly string[] }
type Tells = Record<HeroineId, Partial<Record<DayMood, PieceKinds['tell']>>>
async function tellsOf(library: Library, heroine: HeroineId): Promise<Tells[HeroineId]> {
  const found = await Promise.all(DAY_MOODS.map(async (mood) => [mood, (await library.find(`heroine/${heroine}/tell/${mood}`, 'tell').catch(() => undefined))?.data] as const))
  return Object.fromEntries(found.filter(([, data]) => data))
}
async function newsIn(library: Library): Promise<Paper[] | undefined> {
  const rows = (await library.list('news').catch(() => [])).filter((r) => r.kind === 'news').sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }))
  const all = (await Promise.all(rows.map((r) => library.find(r.id, 'news').catch(() => undefined)))).flatMap((p) => (p && p.data.days.length === STORY_DAYS ? [p.data] : []))
  return all.length ? all : undefined
}

const ROMANCE = /^heroine\/[^/]+\/(?:courtship|true-love|date\/|talk\/(?:dating|true-love)|perk\/(?:dating|true-love))/
/** Whether a pack has a friendship written for her. A road with a courtship in any layer is a romance from its first scene, so none of it is. */
async function friendly(library: Library, id: HeroineId): Promise<boolean> {
  const part = `heroine/${id}`
  if (!(await library.list(part).catch(() => [])).some((r) => r.id === `${part}/met`)) return false
  for (const layer of library.layers) if (Object.hasOwn(layer.pack.parts, part)) {
    const road = await layer.part(part).catch(() => undefined)
    if (!road || [...road.keys()].some((piece) => ROMANCE.test(piece))) return false
  }
  return true
}

/**
 * Everyone who's held, and whether her own part has a first meeting in it. The pack's `serves` says only what she gets of the
 * road anyone can borrow; the ten have a friendship road of their own (UC68).
 */
export async function heldIn(library: Library, ids: readonly HeroineId[]): Promise<Map<HeroineId, boolean>> {
  const rows = await library.list('hold').catch(() => []), held = new Map<HeroineId, boolean>()
  for (const row of rows) {
    const data = (await library.find(row.id, 'hold').catch(() => undefined))?.data
    for (const id of data?.heroines ?? []) held.set(id, false)
  }
  for (const id of HELD) held.set(id, false)
  await Promise.all(ids.filter((id) => held.has(id)).map(async (id) => held.set(id, await friendly(library, id))))
  return held
}

/** Tells the rules who's in the pack, once, and opens each woman's own part when you meet her. */
export function useCast({ library, person, state, act, save, refresh, setPapers }: Life) {
  const ids = useMemo(() => heroinesOf(library), [library])
  const [held, setHeld] = useState<Map<HeroineId, boolean>>()
  useEffect(() => { let here = true; void heldIn(library, ids).then((found) => { if (here) setHeld(found) }); return () => { here = false } }, [library, ids])
  useEffect(() => { let here = true; void newsIn(library).then((found) => { if (here) setPapers(found) }); return () => { here = false } }, [library, setPapers])
  const told = !!state && !!held && ids.every((id) => state.cast[id] && !!state.cast[id]!.held === held.has(id) && (!held.has(id) || !!state.cast[id]!.unwritten === !held.get(id)))
  useEffect(() => {
    if (!state || !save || !ids.length || !held || told) return
    act({ type: 'life/cast', cast: Object.fromEntries(ids.map((id) => {
      const p = person(id), { held: _, unwritten: __, ...was } = state.cast[id] ?? {}
      return [id, { ...was, ...(held.has(id) && { held: true as const, ...(!held.get(id) && { unwritten: true }) }), ...(p?.party !== undefined && { party: p.party }), ...(p?.ties && { ties: p.ties.filter((t) => ids.includes(t)) }), ...(p?.area && { area: p.area }), ...(p?.job && { work: p.job }) }]
    })) })
  }, [ids, state, save, person, act, held, told])
  // Whoever you've only just met, and the dozen you saw last. The rest are read when you go to them, so a save that knows
  // everyone doesn't open two hundred parts at once.
  const met = state && told ? Object.keys(state.bonds).filter((id) => state.bonds[id]!.tier && state.cast[id]).sort((a, b) => (state.bonds[b]!.seen ?? 0) - (state.bonds[a]!.seen ?? 0)) : []
  const key = met.filter((id, i) => i < 12 || !state!.cast[id]!.missing).join()
  useEffect(() => { for (const id of key ? key.split(',') : []) refresh(id) }, [key, refresh])
  return told
}

/** Which of her everyday pieces exist, such as every `talk/met/…`. */
export async function piecesOf(library: Library, heroine: HeroineId, prefix: string, on?: 'air' | 'ship'): Promise<PieceId[]> {
  const ids = (await library.list(`heroine/${heroine}/${prefix}`).catch(() => [])).filter((r) => r.kind === 'scene').map((r) => r.id)
  if (!on) return ids
  // A piece set on the channel is for before the ship comes, and every other piece is for after.
  const fits = await Promise.all(ids.map(async (id) => ((await library.find(id, 'scene').catch(() => undefined))?.data.place === 'channel') === (on === 'air')))
  return ids.filter((_, i) => fits[i])
}
export const variant = <T,>(two: readonly [T, T], ...parts: (string | number)[]): T => two[hash(...parts) % 2]!
export type { RoadStep }
export { lifeModule, say }
