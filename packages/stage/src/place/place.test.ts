import { describe, expect, it } from 'vitest'
import { doorTiles, parsePlace, placeGrid, placesProblems, seatPeople, solidTiles, type PlaceDesign } from '../formats/index.js'
import { overBudget, PLACE_BUDGET, TierKeeper } from './budget.js'
import { lightFor, mixColour, mixLight, PLACE_LIGHTS } from './light.js'
import { SAMPLE_PEOPLE, samplePlaces } from './sample.js'
import { clearWay, facing, groundAt, lengthOf, middle, nearestTo, tileAt, Walk, wayBeside, wayTo } from './walk.js'

const places = samplePlaces('city'), corner = places[0]!
const room = (cells: string[], more: Partial<PlaceDesign> = {}): PlaceDesign => ({ id: 'room', kit: 'city', cells, ground: { f: { floor: 'floor' }, w: { floor: 'water', blocks: true } }, buildings: [], props: [], doors: [], spots: [], start: { x: 1, z: 1 }, ...more })
const says = (value: unknown) => { try { parsePlace(value); return 'fine' } catch (e) { return (e as Error).message } }

describe('a place as data', () => {
  it('reads the sample as it was written, and every door comes back', () => {
    for (const p of places) expect(parsePlace(JSON.parse(JSON.stringify(p)))).toEqual(p)
    expect(parsePlace({ ...corner, biome: 'shore' }).biome).toBe('shore')
    expect(placesProblems(places)).toEqual([])
    expect(corner.doors).toHaveLength(3)
    expect(seatPeople(corner, 'day', SAMPLE_PEOPLE.map((id) => ({ id }))).seated.size).toBe(5)
  })
  it('says where a place is wrong', () => {
    const base = room(['fffff', 'fffff', 'fffff'])
    expect(says(base)).toBe('fine')
    expect(says({ ...base, cells: ['fffff', 'ffxff', 'fffff'] })).toBe("place.cells[1][2]: x isn't in ground")
    expect(says({ ...base, props: [{ piece: 'tree', x: 1.5, z: 1.5 }] })).toBe('place.start: nobody can stand there')
    expect(says(room(['f#fff', 'f#fff', 'f#fff'], { start: { x: 0, z: 0 }, spots: [{ id: 'far', x: 3, z: 1 }] }))).toBe("place.spots[0]: far can't be reached from the start")
    expect(says({ ...base, doors: [{ id: 'out', x: 4, z: 1, side: 'e', to: { place: 'yard', door: 'in' } }], spots: [{ id: 'there', x: 4, z: 1 }] })).toBe('place.spots[0]: there stands in a doorway')
    // Nobody may stand where she'd shut you in.
    expect(says(room(['#####', '#fff#', '#####'], { doors: [{ id: 'out', x: 3, z: 1, side: 'e', to: { place: 'yard', door: 'in' } }], spots: [{ id: 'between', x: 2, z: 1 }] }))).toBe("place.doors[0]: out is shut off when everybody's here")
    expect(says({ ...base, buildings: [{ id: 'shed', x: 0, z: 0, w: 3, d: 2, storeys: 1 }] })).toBe('place.buildings[0].w: expected whole 2 m modules')
    expect(says({ ...base, colour: 'red' })).toBe('place: unknown keys colour')
    expect(says({ ...base, biome: 'Shore' })).toBe('place.biome: expected a kebab-case id')
    expect(says(room(['fffff', 'ffNff', 'fffff']))).toBe('place.cells[1][2]: stairs must climb to a tile one level up')
  })
  it('finds a door to nowhere, and one that doesn’t come back', () => {
    const [a, b] = places as [PlaceDesign, PlaceDesign]
    expect(placesProblems([a])).toEqual(["corner/cafe leads to cafe, which isn't there", "corner/hall leads to hall, which isn't there", "corner/park leads to park, which isn't there"])
    expect(placesProblems([{ ...a, doors: [a.doors[0]!] }, { ...b, doors: [{ ...b.doors[0]!, to: { place: 'cafe', door: 'street' } }] }])).toEqual(['corner/cafe leads to cafe/street, which leads somewhere else'])
  })
  it('knows which tiles something takes up', () => {
    expect(solidTiles({ piece: 'x', x: 2.5, z: 3.5 })).toEqual([{ x: 2, z: 3 }])
    expect(solidTiles({ piece: 'x', x: 3, z: 1.5, solid: { w: 2, d: 1 } })).toEqual([{ x: 2, z: 1 }, { x: 3, z: 1 }])
    expect(solidTiles({ piece: 'x', x: 3, z: 1.5, solid: false })).toEqual([])
    expect(doorTiles({ x: 4, z: 2, wide: 2, side: 'e' })).toEqual([{ x: 4, z: 2 }, { x: 4, z: 3 }])
  })
})

describe('who stands where', () => {
  const who = SAMPLE_PEOPLE.map((id) => ({ id }))
  it('gives each her own spot, the same one every time, whatever order they come in', () => {
    const spots = (people: { id: string }[]) => Object.fromEntries([...seatPeople(corner, 'day', people).seated].map(([id, s]) => [id, s.id]))
    expect(new Set(Object.values(spots(who))).size).toBe(5)
    expect(spots([...who].reverse())).toEqual(spots(who))
    expect(spots(who).e).toBe('the-hall-steps')
  })
  it('keeps to the part of the day, and says who there was no room for', () => {
    const night = seatPeople(corner, 'night', who), at = [...night.seated.values()].map((s) => s.id)
    expect(at).toContain('under-the-lamp')
    expect(at).not.toContain('the-stall')
    const cafe = seatPeople(places[1]!, 'day', who)
    expect([cafe.seated.size, cafe.left.length]).toEqual([3, 2])
  })
  it('puts somebody where she’s asked for first', () => {
    expect(seatPeople(corner, 'day', [{ id: 'a' }, { id: 'e', spot: 'the-terrace' }]).seated.get('e')?.id).toBe('the-terrace')
  })
})

describe('walking', () => {
  const grid = placeGrid(corner, seatPeople(corner, 'day', SAMPLE_PEOPLE.map((id) => ({ id }))).seated.values())
  const crosses = (from: { x: number; z: number }, way: { x: number; z: number }[]) => {
    const walk = new Walk(way, from, 'front')
    for (let i = 0; i < 4000 && !walk.there; i++) { walk.step(0.02); const t = tileAt(walk.at); if (!grid.walkable(t.x, t.z)) return `${t.x},${t.z}` }
    return walk.there ? 'nothing' : 'never got there'
  }
  it('gets to every tile you can tap without going through anything', () => {
    const from = middle(corner.start)
    let ways = 0
    for (let z = 0; z < grid.d; z += 2) for (let x = 0; x < grid.w; x += 3) {
      const way = grid.walkable(x, z) ? wayTo(grid, from, { x, z }) : null
      if (!way) continue
      ways++
      expect(crosses(from, way), `to ${x},${z}`).toBe('nothing')
      expect(way.at(-1)).toEqual(middle({ x, z }))
    }
    expect(ways).toBeGreaterThan(40)
  })
  it('goes straight where there’s room, and round what’s in the way', () => {
    const open = placeGrid(room(['ffffffff', 'ffffffff', 'ffffffff', 'ffffffff'])), blocked = placeGrid(room(['ffffffff', 'fff##fff', 'fff##fff', 'ffffffff']))
    expect(wayTo(open, middle({ x: 0, z: 0 }), { x: 7, z: 3 })).toHaveLength(1)
    const round = wayTo(blocked, middle({ x: 1, z: 1 }), { x: 6, z: 1 })!
    expect(round.length).toBeGreaterThan(1)
    expect(clearWay(blocked, middle({ x: 1, z: 1 }), middle({ x: 6, z: 1 }))).toBe(false)
    expect(lengthOf(middle({ x: 1, z: 1 }), round)).toBeLessThan(7.5)
  })
  it('walks to the front of a house when its roof is tapped', () => {
    const near = nearestTo(grid, corner.start, { x: 23, z: 2 })!
    expect(near.z).toBe(6)
    expect(nearestTo(grid, corner.start, { x: 25, z: 18 })).toEqual({ x: 24, z: 16 })
  })
  it('stands beside somebody, not on her or behind her', () => {
    const who = { x: 16, z: 13 }, g = placeGrid(corner, [who]), end = wayBeside(g, middle(corner.start), who)!.at(-1)!
    expect(end).toEqual({ x: 15.5, z: 13.5 })
    // In a corner there's only one place left.
    expect(wayBeside(placeGrid(room(['fff', 'fff', 'fff']), [{ x: 0, z: 2 }, { x: 1, z: 2 }]), { x: 2.5, z: 0.5 }, { x: 0, z: 2 })!.at(-1)).toEqual({ x: 0.5, z: 1.5 })
  })
  it('climbs by the stairs, and stands on the terrace', () => {
    const way = wayTo(grid, middle(corner.start), { x: 5, z: 8 })!
    expect(way.map(tileAt)).toContainEqual({ x: 5, z: 10 })
    expect([groundAt(grid, { x: 5.5, z: 8.5 }), groundAt(grid, { x: 5.5, z: 10.5 }), groundAt(grid, middle(corner.start))]).toEqual([0.5, 0.25, 0])
  })
  it('hurries when it’s far, and looks where she’s going', () => {
    const far = new Walk([{ x: 20, z: 0 }], { x: 0, z: 0 }, 'front'), near = new Walk([{ x: 2, z: 0 }], { x: 0, z: 0 }, 'front')
    far.step(1); near.step(1)
    expect([far.hurries, near.hurries, far.faces]).toEqual([true, false, 'right'])
    expect(far.at.x).toBeGreaterThan(near.at.x)
    // On a slant she keeps the way she had.
    expect([facing(1, 1.1, 'right'), facing(1, 1.1, 'front'), facing(0, 0, 'left')]).toEqual(['right', 'front', 'left'])
  })
})

describe('the light', () => {
  it('uses what the place says, then the part’s own, then a plain one', () => {
    expect(lightFor({ around: 'grass' }, 'dusk')).toBe(PLACE_LIGHTS.dusk)
    expect(lightFor({ around: 'grass', light: { evening: 'night' } }, 'evening')).toBe(PLACE_LIGHTS.night)
    expect(lightFor({ around: 'grass' }, 'elevenses')).toBe(PLACE_LIGHTS.day)
    expect([lightFor({}, 'day'), lightFor({}, 'night')]).toEqual([PLACE_LIGHTS.indoor, PLACE_LIGHTS['indoor-night']])
    expect(() => lightFor({ light: { day: 'nope' } }, 'day')).toThrow('no light called nope')
  })
  it('turns from one to the next, and ends exactly on it', () => {
    const { day, night, indoor } = PLACE_LIGHTS, half = mixLight(day, night, 0.5)
    expect([mixLight(day, night, 0), mixLight(day, night, 1)]).toEqual([day, night])
    expect(half.lamps).toBe(0.5)
    expect(half.key.intensity).toBeCloseTo((day.key.intensity + night.key.intensity) / 2)
    expect(mixColour('#000000', '#ffffff', 0.5)).toBe('#808080')
    // Out of the fog, it thins. It doesn't jump.
    expect(mixLight(day, indoor, 0.5).fog?.density).toBeCloseTo(day.fog!.density / 2)
  })
})

describe('the budget', () => {
  const run = (keeper: TierKeeper, ms: number, frames: number) => { const drops: string[] = []; for (let i = 0; i < frames; i++) { const to = keeper.push(ms); if (to) drops.push(to) } return drops }
  it('draws less when the phone can’t keep up, a step at a time, and never more again', () => {
    const slow = new TierKeeper('high')
    expect(run(slow, 45, 1000)).toEqual(['medium', 'saver'])
    expect(run(slow, 8, 1000)).toEqual([])
    expect(slow.tier).toBe('saver')
  })
  it('leaves a phone that holds 30 alone, and forgives a hitch or the app coming back', () => {
    expect(run(new TierKeeper('medium'), 1000 / 30, 2000)).toEqual([])
    const k = new TierKeeper('medium')
    for (let i = 0; i < 1000; i++) expect(k.push(i % 10 ? 16 : 90)).toBeNull()
    expect(k.push(60_000)).toBeNull()
  })
  it('says what’s over', () => {
    expect(overBudget({ calls: 90, triangles: 23_000, gpuMB: 34 })).toEqual([])
    expect(overBudget({ calls: PLACE_BUDGET.calls + 10, triangles: 1, gpuMB: 1, frameMs: 50 })).toEqual(['230 draws a frame, of 220', '50 ms a frame, of 33'])
  })
})
