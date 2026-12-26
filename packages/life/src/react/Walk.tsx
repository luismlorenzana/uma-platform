import type { HeroineId, PlaceId } from '@luismlorenzana/uma-engine'
import { Component, Suspense, useMemo, type ComponentType, type ReactNode } from 'react'
import { knowsHer, mayCallOn, newFace, openAreas, whoIsAt, type LifeState, type Whereabouts } from '../index.js'
import type { Life } from './life.js'

/** Somebody who's about today, where Life has put her. */
export interface DayPerson {
  heroine: HeroineId
  area: string
  spot: PlaceId
  doing: Whereabouts['doing']
  /** You know her name. Somebody you're only looking for is still a stranger. */
  known: boolean
  /** You could call on her now. It's false once you've seen her, when there's no time left, and while you're somewhere else. */
  may: boolean
}
/** What a game's own place is told while it's the day: `lifeWith({ place: () => import('./city/CityDay') })`. */
export interface DayPlaceProps {
  /** The area the day has open, by Life's own id. */
  area: string
  /** You've gone to another one. One that isn't open today is refused, and `area` stays as it was. */
  onArea: (area: string) => void
  /** Everybody you know or are looking for, in every area, whoever matters most first. The list is the same one until something changes. */
  people: readonly DayPerson[]
  /** You've walked up to her: Life's visit opens over the place. */
  onVisit: (heroine: HeroineId) => void
  /** Something of Life's is open over it, so it stops and takes no taps. */
  busy: boolean
}

const NOBODY: readonly DayPerson[] = []
/** Everybody the day would show, wherever they are. A game with no place asks for nobody. */
export function useDayPeople(state: LifeState, game: Life['game'], area: string | undefined): readonly DayPerson[] {
  return useMemo(() => {
    if (area === undefined) return NOBODY
    const wanted = newFace(state, game)?.heroine
    return openAreas(state, game).flatMap(({ area: { id } }) => whoIsAt(state, game, id).filter((w) => w.met || w.heroine === wanted)
      .map(({ heroine, spot, doing }) => ({ heroine, area: id, spot, doing, known: knowsHer(state, heroine), may: id === area && mayCallOn(state, game, heroine) })))
  }, [state, game, area])
}

/** The place, or what the day draws by itself when the place can't come: a phone with no signal, or a mistake in it. */
export class Walk extends Component<{ children: ReactNode; own: ReactNode }, { broke: boolean }> {
  override state = { broke: false }
  static getDerivedStateFromError() { return { broke: true } }
  override componentDidCatch(why: unknown) { console.error('The place didn’t come, so the day is drawn without it:', why) }
  override render() { return this.state.broke ? this.props.own : <Suspense fallback={<div className="ue-wait" role="status" aria-label="Opening"><i /></div>}>{this.props.children}</Suspense> }
}
export type DayPlace = ComponentType<DayPlaceProps>
