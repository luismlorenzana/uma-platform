// A game can say where its people are, over Life's placement: its posts, its swaps, its shore leave (`keepPlaces`).
import type { Game, World } from '@luismlorenzana/uma-engine'
import { afterEach, describe, expect, it } from 'vitest'
import { datesWith, keepPlaces, life, PARTS, placeOf, PORT, portOn, SHIP, skyOf, STRANGER, TUNINGS, viewOf, whereIs, whoIsAt, type Bond, type LifeState, type Whereabouts } from './index.js'
import { madeCast } from './sim.js'

const GAMES: readonly Game[] = ['farm', 'quest', 'cyberpunk']
const world = (game: Game): World => ({ game, player: { name: 'Rook' }, at: 0, seq: 1, random: () => () => 0.5, read: () => undefined, bond: (her) => viewOf(her, STRANGER) })
const cast = madeCast(40)
const ids = Object.keys(cast).sort()
const her = ids[0]!, other = ids[1]!
const DATING: Bond = { ...STRANGER, tier: 'dating', steps: 6, aboard: true }
const crew = (game: Game, over: Partial<LifeState> = {}): LifeState =>
  ({ ...life.start(world(game)), cast, bonds: Object.fromEntries(ids.map((id) => [id, DATING])), ...over })
const mess = (heroine: string): Whereabouts => ({ heroine, area: SHIP, spot: 'mess', doing: 'free' })
const lifeOwn = (state: LifeState, game: Game, id: string, part = state.part) => whereIs(skyOf(state, game), id, state.day, part)

/** A day and a part when Life has her at work, on the rotation. */
function onWatch(state: LifeState, game: Game, id: string): LifeState {
  for (let day = 1; day < 60; day++) for (const part of PARTS) if (lifeOwn({ ...state, day }, game, id, part).doing === 'work') return { ...state, day, part }
  throw new Error('She never works')
}
/** A port day's second watch, when Life has sent her ashore. */
function ashore(state: LifeState, id: string): LifeState {
  for (let day = 1; day < 120; day++) if (portOn('cyberpunk', day) && lifeOwn({ ...state, day }, 'cyberpunk', id, PARTS[1]).area === PORT) return { ...state, day, part: PARTS[1] }
  throw new Error('She never goes ashore')
}

afterEach(() => { for (const game of GAMES) keepPlaces(game) })

describe('a game’s own places', () => {
  it('win over the rotation, and Life places her wherever the game says nothing', () => {
    const now = onWatch(crew('cyberpunk'), 'cyberpunk', her)
    expect(placeOf(now, 'cyberpunk', her).doing).toBe('work')
    // Her day off on the ship's bill: free in the mess, where Life has her at work.
    keepPlaces('cyberpunk', (_, id, part) => (id === her && part === now.part ? mess(id) : undefined))
    expect(placeOf(now, 'cyberpunk', her)).toEqual(mess(her))
    expect(placeOf(now, 'cyberpunk', her, 'evening')).toEqual(lifeOwn(now, 'cyberpunk', her, 'evening'))
    expect(placeOf(now, 'cyberpunk', other)).toEqual(lifeOwn(now, 'cyberpunk', other))
    keepPlaces('cyberpunk')
    expect(placeOf(now, 'cyberpunk', her).doing).toBe('work')
  })

  it('come after what Life keeps: the morning after she stayed, she’s where she stayed', () => {
    const now = { ...crew('cyberpunk'), part: PARTS[0] }
    keepPlaces('cyberpunk', (_, id) => mess(id))
    const stayed = { ...now, stayed: { heroine: her, day: now.day, area: SHIP, spot: 'garden' } }
    expect(placeOf(stayed, 'cyberpunk', her)).toEqual({ heroine: her, area: SHIP, spot: 'garden', doing: 'free' })
    expect(placeOf(stayed, 'cyberpunk', other)).toEqual(mess(other))
  })

  it('start from Life’s own placement: inside the game’s answer, placeOf is Life’s', () => {
    const now = ashore(crew('cyberpunk'), her)
    // Cyberpunk's way: Life's place, and nobody ashore without shore leave.
    keepPlaces('cyberpunk', (state, id, part) => { const placed = placeOf(state, 'cyberpunk', id, part); return placed.area === PORT ? mess(id) : placed })
    expect(placeOf(now, 'cyberpunk', her)).toEqual(mess(her))
    const aboard = ids.find((id) => lifeOwn(now, 'cyberpunk', id).area === SHIP)!
    expect(placeOf(now, 'cyberpunk', aboard)).toEqual(lifeOwn(now, 'cyberpunk', aboard))
  })

  it('are where a visit finds her: nobody’s ashore, so the visit is aboard', () => {
    const now = { ...ashore(crew('cyberpunk'), her), visitsLeft: TUNINGS.cyberpunk.visits }
    const visit = (state: LifeState) => life.apply(state, { type: 'life/visit', with: [her], as: 'talk' }, world('cyberpunk')).state
    expect(visit(now).at).toBe(PORT)
    keepPlaces('cyberpunk', (_, id) => mess(id))
    expect(visit(now).at).toBe(SHIP)
    // Two women the game keeps apart aren't in the same place.
    keepPlaces('cyberpunk', (_, id) => (id === her ? mess(id) : { heroine: id, area: PORT, spot: 'port-market', doing: 'free' }))
    expect(() => life.apply(now, { type: 'life/visit', with: [her, other], as: 'eat' }, world('cyberpunk'))).toThrow(/same place/)
  })

  it('are who’s at a place', () => {
    const now = ashore(crew('cyberpunk'), her)
    expect(whoIsAt(now, 'cyberpunk', PORT).map((w) => w.heroine)).toContain(her)
    keepPlaces('cyberpunk', (_, id) => (id === her ? mess(id) : undefined))
    expect(whoIsAt(now, 'cyberpunk', PORT).map((w) => w.heroine)).not.toContain(her)
    expect(whoIsAt(now, 'cyberpunk', SHIP).find((w) => w.heroine === her)).toMatchObject({ spot: 'mess', doing: 'free' })
  })

  it('decide a port date: only ashore, where the game keeps her', () => {
    const base = ashore(crew('cyberpunk'), her)
    const dates = cast[her]!.dates!.map((d) => (d.n === 4 ? { ...d, availability: { venue: 'port' as const } } : { ...d, anyDay: true as const }))
    const now = { ...base, visitsLeft: TUNINGS.cyberpunk.visits, cast: { ...cast, [her]: { ...cast[her]!, dates } } }
    const offered = () => datesWith(now, 'cyberpunk', her, dates.length).map((d) => d.n)
    const early = () => life.apply(now, { type: 'life/evening', as: 'date', with: [her], date: 4, early: true }, world('cyberpunk')).state
    expect(offered()).toContain(4)
    expect(early().evening?.date).toBe(4)
    keepPlaces('cyberpunk', () => undefined)
    expect(offered()).toContain(4)
    keepPlaces('cyberpunk', (_, id) => mess(id))
    expect(offered()).not.toContain(4)
    expect(() => early()).toThrow(/hasn’t got that evening/)
    keepPlaces('cyberpunk', (_, id) => ({ heroine: id, area: PORT, spot: 'port-market', doing: 'free' }))
    expect(offered()).toContain(4)
  })

  it('leave every other game as it was', () => {
    const days = Array.from({ length: 30 }, (_, i) => i + 1)
    const all = (game: Game) => days.flatMap((day) => PARTS.flatMap((part) => ids.slice(0, 8).map((id) => placeOf({ ...crew(game), day }, game, id, part))))
    const before = { farm: all('farm'), quest: all('quest') }
    keepPlaces('cyberpunk', (_, id) => mess(id))
    expect(all('farm')).toEqual(before.farm)
    expect(all('quest')).toEqual(before.quest)
    expect(all('cyberpunk').every((w) => w.area === SHIP && w.spot === 'mess')).toBe(true)
  })
})
