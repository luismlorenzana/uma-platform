import { DATE_KINDS, hasTier, life as lifeModule, STEPS, TIERS_BY_STEP, type CastEntry, type DateOffer, type LifeCommand, type LifeState, type RoadStep } from '../index.js'
import type { HeroineId, Library, PieceId, StoryState } from '@luismlorenzana/uma-engine'
import { heroinesOf, useNext } from '@luismlorenzana/uma-engine/react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { hash } from '../dice.js'
import { wordsOf, say } from '../words/index.js'

declare module '@luismlorenzana/uma-engine' {
  interface Person { area?: string; job?: string; ties?: HeroineId[] }
}

/** Everything a Life screen needs, over the engine's own `useNext`. */
export function useLife() {
  const next = useNext()
  const state = next.state<LifeState>('life'), story = next.state<StoryState>('story'), { game } = next.config
  const words = useMemo(() => wordsOf(game), [game])
  const name = useCallback((id: HeroineId | undefined) => { const p = id ? next.person(id) : undefined; return p?.short ?? p?.name ?? 'Someone' }, [next.person]) // eslint-disable-line react-hooks/exhaustive-deps -- the lookup never changes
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
  return { ...next, game, words, state, story, name, act, play, trouble, say }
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
  return { missing: STEPS.filter((s) => !TIERS_BY_STEP[s] && !has.has(s)), ...(upTo && { upTo }), ...(hasTier(upTo ?? null, 'dating') && { dates }) }
}

/** Tells the rules who's in the pack, once, and opens each woman's own part when you meet her. */
export function useCast({ library, person, state, act, save }: Life) {
  const ids = useMemo(() => heroinesOf(library), [library])
  const asked = useRef(new Set<HeroineId>())
  useEffect(() => {
    if (!state || !save || !ids.length || ids.every((id) => state.cast[id])) return
    act({ type: 'life/cast', cast: Object.fromEntries(ids.map((id) => {
      const p = person(id)
      return [id, { ...state.cast[id], ...(p?.party !== undefined && { party: p.party }), ...(p?.ties && { ties: p.ties.filter((t) => ids.includes(t)) }), ...(p?.area && { area: p.area }), ...(p?.job && { work: p.job }) }]
    })) })
  }, [ids, state, save, person, act])
  const met = state ? Object.keys(state.bonds).filter((id) => state.bonds[id]!.tier && state.cast[id] && !state.cast[id]!.missing) : []
  const key = met.join()
  useEffect(() => {
    for (const id of key ? key.split(',') : []) if (!asked.current.has(id)) {
      asked.current.add(id)
      void entryOf(library, id).then((entry) => act({ type: 'life/know', heroine: id, entry }), () => asked.current.delete(id))
    }
  }, [key, library, act])
  return !!state && ids.every((id) => state.cast[id])
}

/** Which of her everyday pieces exist, such as every `talk/met/…`. */
export async function piecesOf(library: Library, heroine: HeroineId, prefix: string): Promise<PieceId[]> {
  return (await library.list(`heroine/${heroine}/${prefix}`).catch(() => [])).filter((r) => r.kind === 'scene').map((r) => r.id)
}
export const variant = <T,>(two: readonly [T, T], ...parts: (string | number)[]): T => two[hash(...parts) % 2]!
export type { RoadStep }
export { lifeModule, say }
