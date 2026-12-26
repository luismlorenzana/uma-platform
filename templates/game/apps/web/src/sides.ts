// What lights this game's two sides of the record the three games share. The list is the game's own: write it in its spec, then here.
import { playedShare, type Sides } from '@luismlorenzana/uma-kit/game'
import { closestShare, isFree, type LifeState } from '@luismlorenzana/uma-life'

/** How many women's roads, walked to the end, light the heart side. */
const ROADS = 5
/** The scenes that light the other one, such as the last of each act. None yet, so it stays dark. */
const DEEDS: readonly string[] = []

const life = (state: Readonly<Record<string, unknown>>) => state.life as LifeState | undefined
const sides: Sides = {
  heart: ({ state }) => { const it = life(state); return it ? closestShare(it, ROADS) : 0 },
  deed: (at) => playedShare(at, DEEDS),
  free: ({ state }) => { const it = life(state); return !it || isFree(it) },
}
export default sides
