import { afterEach, describe, expect, it } from 'vitest'
import { DEFAULT_MAPS, MAPS, placeLife, SHIP, spotOf } from './places.js'

const ship = () => MAPS.cyberpunk.areas.find((a) => a.id === SHIP)!.spots.map((s) => s.id)

describe('places', () => {
  afterEach(() => { placeLife('cyberpunk'); placeLife('quest') })

  it("gives Cyberpunk's ship a battery and a flight deck to work in", () => {
    for (const id of ['battery', 'flight-deck']) expect(spotOf('cyberpunk', id)).toEqual({ id, indoors: true, work: true })
  })

  it("lets a game add its own spots to an area, after the shared ones, and changes no other game", () => {
    const before = ship()
    placeLife('cyberpunk', { ship: [{ id: 'hangar', indoors: true, work: true }] })
    expect(ship()).toEqual([...before, 'hangar'])
    expect(spotOf('cyberpunk', 'hangar')).toEqual({ id: 'hangar', indoors: true, work: true })
    expect(MAPS.quest).toBe(DEFAULT_MAPS.quest)
  })

  it("replaces a shared spot passed under its own id, in its place", () => {
    const before = ship()
    placeLife('cyberpunk', { ship: [{ id: 'garden', indoors: true, work: true }] })
    expect(ship()).toEqual(before)
    expect(spotOf('cyberpunk', 'garden')).toEqual({ id: 'garden', indoors: true, work: true })
  })

  it('starts from the shared map on every call, so passing nothing puts it back', () => {
    placeLife('cyberpunk', { ship: [{ id: 'hangar', work: true }] })
    placeLife('cyberpunk')
    expect(MAPS.cyberpunk).toEqual(DEFAULT_MAPS.cyberpunk)
    expect(spotOf('cyberpunk', 'hangar')).toBeUndefined()
  })

  it('refuses an area it lacks, a bad id, an id passed twice and one another area has', () => {
    expect(() => placeLife('cyberpunk', { hold: [{ id: 'cargo' }] })).toThrow(/no area "hold"/)
    expect(() => placeLife('cyberpunk', { ship: [{ id: 'Cargo Bay' }] })).toThrow(/isn't a spot id/)
    expect(() => placeLife('cyberpunk', { ship: [{ id: 'cargo' }, { id: 'cargo' }] })).toThrow(/passed twice/)
    expect(() => placeLife('cyberpunk', { ship: [{ id: 'dock' }] })).toThrow(/already in port/)
    expect(MAPS.cyberpunk).toBe(DEFAULT_MAPS.cyberpunk)
  })
})
