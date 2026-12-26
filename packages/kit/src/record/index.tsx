// How a game takes part in the record the three share: what fills its own two sides, a watcher that reads them off the save, and the
// place in the menu that shows it.
import { hasPlayed, sideScene, SIDES, type Library, type PieceId, type SideReport, type StoryState } from '@luismlorenzana/uma-engine'
import { useGame, type Extension } from '@luismlorenzana/uma-engine/react'
import { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react'
import type { RecordStore, RecordView } from './store.js'

/** What a side is worked out from: each track's own slice of the save, by its id, and the pack. */
export interface Standing { state: Readonly<Record<string, unknown>>; library: Library }
/** How far this game's two sides have come in a save, 0 to 1. The list of what lights them is the game's, in its spec. */
export interface Sides {
  heart(at: Standing): number
  deed(at: Standing): number
  /** False while something's going on that a scene shouldn't break into, such as an evening out. Left out, home is always a good moment. */
  free?(at: Standing): boolean
}
/** How much of a list of scenes a save has behind it, 0 to 1: a game's acts, say. An empty list is nothing yet. */
export const playedShare = ({ state }: Pick<Standing, 'state'>, scenes: readonly PieceId[]): number =>
  (scenes.length ? scenes.filter((id) => hasPlayed(state.story as StoryState | undefined, id)).length / scenes.length : 0)
/** `() => import('./sides')`, so the rules it reads stay out of the first load. */
export type LoadSides = () => Promise<{ default: Sides }>

const RecordContext = createContext<RecordStore | null>(null)
export const RecordProvider = RecordContext.Provider
export function useRecord(): RecordView {
  const store = useContext(RecordContext)
  if (!store) throw new Error('This game takes no part in the shared record')
  return useSyncExternalStore(store.subscribe, store.look, store.look)
}

export const recordExtension: Extension = {
  id: 'record',
  screens: [{ path: 'light', title: 'The light', load: () => import('./Light.js'), menu: false }],
  menu: [{ at: 'record', title: 'The light', path: 'light' }],
}

const within = (n: number) => (Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0)
/** Reads the save as it changes, and says where the two sides stand. When this very save lights one, the game's scene for it plays, once. */
export function RecordWatch({ store, load, children }: { store: RecordStore; load: LoadSides; children: ReactNode }) {
  const { config, save, library, session, path, go } = useGame(), [sides, setSides] = useState<Sides>()
  useEffect(() => { let here = true; load().then((m) => { if (here) setSides(() => m.default) }, (why: unknown) => { console.error('What fills the shared record didn’t load:', why) }); return () => { here = false } }, [load])
  const state = save?.state as Standing['state'] | undefined
  const said = useMemo((): (Required<SideReport> & { free: boolean }) | undefined => {
    if (!sides || !state) return undefined
    try { return { heart: within(sides.heart({ state, library })), deed: within(sides.deed({ state, library })), free: sides.free?.({ state, library }) ?? true } } catch (why) { console.error('Reading the shared record’s sides:', why); return undefined }
  }, [sides, state, library])
  useEffect(() => { if (said) store.report({ heart: said.heart, deed: said.deed }) }, [store, said])
  useEffect(() => {
    const again = () => { if (document.visibilityState === 'visible') void store.sync() }
    again()
    window.addEventListener('online', again); document.addEventListener('visibilitychange', again)
    return () => { window.removeEventListener('online', again); document.removeEventListener('visibilitychange', again) }
  }, [store])

  // Only a side that this save has lit: a new game starts in the dark, whatever the record says. And only at home, between things.
  const atHome = path === 'home' || path === config.extensions.flatMap((e) => e.screens ?? []).find((s) => s.home)?.path
  const story = state?.story as StoryState | undefined, lit = said?.free && atHome && !story?.run ? SIDES.filter((side) => said[side] === 1 && !hasPlayed(story, sideScene(side))).join() : ''
  useEffect(() => {
    if (!lit) return
    let here = true
    void (async () => {
      for (const side of lit.split(',') as (typeof SIDES)[number][]) {
        if (!await library.find(sideScene(side), 'scene').catch(() => undefined) || !here) continue
        if ((await session.play(sideScene(side))).ok) { go('scene'); return }
      }
    })()
    return () => { here = false }
  }, [lit, library, session, go])
  return <>{children}</>
}
