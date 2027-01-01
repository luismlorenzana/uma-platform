// @vitest-environment jsdom
// Walking around, each of its options on its own: a party in line, a bubble, the stick and the action button, the edge pin and the map,
// and who's within reach. There's no WebGL here, so the view is tried against a stage that only says what it was asked, and the
// stage's own reckoning is tried as the pure parts it's made of.
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { parsePlace, placeGrid, type PlaceDesign, type PlaceDoor } from '../formats/index.js'
import { edgePin, roadMap } from './map.js'
import { BUBBLE_MS, PlaceView, type PlaceViewProps } from './PlaceView.js'
import { SAMPLE_PEOPLE, samplePlaces } from './sample.js'
import { middle, nearestTarget, REACH, steer as steerBy, Trail } from './walk.js'

type Target = { person: string } | { door: PlaceDoor } | null
interface Fake {
  options: Record<string, (...a: never[]) => unknown>
  entered: { followers?: readonly string[] } | null
  near: Target; heads: Record<string, { x: number; y: number; shown: boolean }>; pin: { x: number; y: number; shown: boolean } | null
  steer: ReturnType<typeof vi.fn>; tap: ReturnType<typeof vi.fn>; faceTo: ReturnType<typeof vi.fn>; setFollowers: ReturnType<typeof vi.fn>
}
const stub = vi.hoisted(() => ({ last: null as unknown, fail: false })) as { last: Fake | null; fail: boolean }
vi.mock('./stage.js', async () => {
  const { vi } = await import('vitest')
  return { PlaceStage: class {
    entered: unknown = null; near: Target = null; heads = {}; pin = null; where = { x: 3.5, z: 4.5, faces: 'front' }
    steer = vi.fn(); tap = vi.fn(() => ({ kind: 'ground', at: { x: 1, z: 1 } })); faceTo = vi.fn(); setFollowers = vi.fn(async () => {}); setPart = vi.fn(async () => {})
    walkToPerson = vi.fn(async () => true); walkToDoor = vi.fn(async () => true); walkTo = vi.fn(async () => true); halt = vi.fn()
    constructor(readonly options: unknown) { if (stub.fail) throw new Error('no WebGL'); stub.last = this as never }
    async enter(to: unknown) { this.entered = to; return true }
    start() {} stop() {} dispose() {} marks() { return [] }
    target(skip?: (id: string) => boolean) { const t = (this as unknown as Fake).near; return t && 'person' in t && skip?.(t.person) ? null : t }
    headOf(id: string) { return (this as unknown as Fake).heads[id] ?? null }
    pinAt() { return (this as unknown as Fake).pin }
  } }
})

const places = samplePlaces('city'), corner = places[0]!
const people = SAMPLE_PEOPLE.map((id) => ({ id, name: id.toUpperCase(), ...(id === 'b' && { quiet: true }) }))
let root: Root, box: HTMLElement
beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  box = document.body.appendChild(document.createElement('div'))
  root = createRoot(box)
  stub.last = null; stub.fail = false
  // The page is 800 by 400, as a phone on its side.
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(800)
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(400)
})
afterEach(async () => { await act(async () => root.unmount()); box.remove(); vi.restoreAllMocks(); vi.useRealTimers() })

const talk = vi.fn(), door = vi.fn()
const show = async (more: Partial<PlaceViewProps> = {}) => {
  talk.mockReset(); door.mockReset()
  const props: PlaceViewProps = { place: corner, title: 'The corner', part: 'day', walker: 'you', people, kits: () => { throw new Error('unused') }, figures: () => Promise.reject(new Error('unused')), doorName: (d) => `the ${d.to.place}`, onTalk: talk, onDoor: door, ...more }
  await act(async () => root.render(<PlaceView {...props} />))
  return { rerender: (next: Partial<PlaceViewProps>) => act(async () => root.render(<PlaceView {...props} {...next} />)) }
}
const stage = () => stub.last!
const draw = () => act(() => { stage().options.onDraw!() })
const $ = (q: string) => box.querySelector<HTMLElement>(q)
const canvas = () => $('canvas')!
const pointer = (type: string, x: number, y: number, id = 1) => act(() => {
  const e = new MouseEvent(type, { bubbles: true, button: 0 })
  Object.defineProperties(e, { pointerId: { value: id }, pointerType: { value: 'touch' }, offsetX: { value: x }, offsetY: { value: y } })
  canvas().dispatchEvent(e)
})

describe('with none of it asked for', () => {
  it('is today’s view: the marks and the doors, a tap to go, and nothing else', async () => {
    await show()
    await draw()
    expect([...box.querySelectorAll('button')].map((b) => b.getAttribute('aria-label'))).toEqual(['Talk to A', 'Talk to C', 'Talk to D', 'Talk to E', 'Go to the cafe', 'Go to the hall', 'Go to the park'])
    for (const q of ['[data-place-action]', '[data-place-map]', '[data-place-pin]', '[data-place-stick]', '[role=status]', '[role=dialog]']) expect($(q), q).toBeNull()
    expect(stage().entered).not.toHaveProperty('followers')
    await pointer('pointerdown', 100, 300); await pointer('pointermove', 160, 300); await pointer('pointerup', 160, 300)
    expect(stage().steer).not.toHaveBeenCalled()
    expect(stage().tap).toHaveBeenCalledWith(160, 300)
  })
})

describe('a party walking in line', () => {
  it('comes in behind you, and changes as the party does', async () => {
    const { rerender } = await show({ followers: ['f1', 'f2'] })
    expect(stage().entered).toMatchObject({ followers: ['f1', 'f2'] })
    await rerender({ followers: ['f2'] })
    expect(stage().setFollowers).toHaveBeenLastCalledWith(['f2'])
  })
  it('walks the way you came, about a metre apart, and starts behind you as far as there’s floor', () => {
    const grid = placeGrid(parsePlace({ id: 'room', kit: 'city', cells: ['ffffff', 'ffffff', 'ffffff'], ground: { f: { floor: 'floor' } }, buildings: [], props: [], doors: [], spots: [], start: { x: 0, z: 1 } }))
    const trail = new Trail({ x: 0.5, z: 1.5 }, 3)
    for (let x = 0.5; x <= 4.5; x += 0.1) trail.push({ x, z: 1.5 })
    expect(trail.back(1.05).x).toBeCloseTo(3.45, 1)
    expect(trail.back(2.1).x).toBeCloseTo(2.4, 1)
    // It keeps only as much as the last needs.
    const short = new Trail({ x: 0.5, z: 1.5 }, 1)
    for (let x = 0.5; x <= 4.5; x += 0.1) short.push({ x, z: 1.5 })
    expect(short.back(99).x).toBeGreaterThan(2)
    // Come in at the right-hand wall, facing left: they're behind you, to your right, but never through the wall.
    const at = Trail.behind(grid, { x: 4.5, z: 1.5 }, 'left', 3)
    expect(at.back(1).x).toBeCloseTo(5.5, 5)
    expect(at.back(3).x).toBeLessThan(6)
  })
})

describe('a bubble', () => {
  it('goes over whoever said it, takes no tap, and fades after three seconds or when the next comes', async () => {
    vi.useFakeTimers()
    const { rerender } = await show({ followers: ['f1'], bubble: { who: 'f1', text: 'This way!' } })
    Object.assign(stage().heads, { f1: { x: 300, y: 120, shown: true }, you: { x: 400, y: 130, shown: true } })
    await draw()
    const said = $('[role=status]')!
    expect([said.textContent, said.style.visibility, said.style.pointerEvents]).toEqual(['This way!', 'visible', 'none'])
    expect(said.style.transform).toContain('translate(300px, 120px)')
    await act(async () => { vi.advanceTimersByTime(BUBBLE_MS - 1000) })
    await rerender({ followers: ['f1'], bubble: { who: 'you', text: 'Right behind you.' } })
    await draw()
    expect([$('[role=status]')!.textContent, $('[role=status]')!.style.transform]).toEqual(['Right behind you.', expect.stringContaining('translate(400px, 130px)')])
    await act(async () => { vi.advanceTimersByTime(BUBBLE_MS - 10) })
    expect($('[role=status]')?.style.opacity).toBe('0')
    await act(async () => { vi.advanceTimersByTime(20) })
    expect($('[role=status]')).toBeNull()
  })
  it('is a line of text where the place can’t be drawn', async () => {
    stub.fail = true
    await show({ bubble: { who: 'you', text: 'Hm.' } })
    expect($('[role=status]')?.textContent).toBe('Hm.')
  })
})

describe('the stick and the action button', () => {
  it('walks the way the thumb drags on the left half, and stops when it lets go', async () => {
    await show({ stick: true })
    await pointer('pointerdown', 100, 300)
    await pointer('pointermove', 105, 300)
    expect([stage().steer.mock.calls.length, $('[data-place-stick]')]).toEqual([0, null])
    await pointer('pointermove', 140, 300)
    expect(stage().steer).toHaveBeenLastCalledWith({ x: 40 / 44, y: 0 })
    expect($('[data-place-stick]')).not.toBeNull()
    await pointer('pointerup', 140, 300)
    expect(stage().steer).toHaveBeenLastCalledWith(null)
    expect([stage().tap.mock.calls.length, $('[data-place-stick]')]).toEqual([0, null])
  })
  it('still goes where you tap, and leaves the right half to taps', async () => {
    await show({ stick: true })
    await pointer('pointerdown', 100, 300); await pointer('pointerup', 100, 300)
    await pointer('pointerdown', 600, 300); await pointer('pointermove', 680, 300); await pointer('pointerup', 680, 300)
    expect(stage().tap.mock.calls).toEqual([[100, 300], [680, 300]])
    expect(stage().steer).not.toHaveBeenCalled()
  })
  it('says what it’ll do for the nearest within reach, and does it', async () => {
    await show({ stick: true })
    stage().near = { person: 'c' }
    await draw()
    const button = $('[data-place-action]')!
    expect([button.textContent, button.getAttribute('aria-label'), button.style.minHeight]).toEqual(['C', 'C', '44px'])
    await act(async () => button.click())
    expect(stage().faceTo).toHaveBeenCalledWith('c')
    expect(talk).toHaveBeenCalledWith('c')
    stage().near = { door: corner.doors[1]! }
    await draw()
    await act(async () => $('[data-place-action]')!.click())
    expect([$('[data-place-action]')!.textContent, door.mock.calls[0]![0].id]).toEqual(['the hall', 'hall'])
  })
  it('names it as the game says, and has nothing for somebody with nothing to say', async () => {
    await show({ stick: true, actionName: (t) => ('person' in t ? `Ask ${t.person}` : `Enter the ${t.door.to.place}`) })
    stage().near = { person: 'a' }
    await draw()
    expect($('[data-place-action]')!.textContent).toBe('Ask a')
    stage().near = { person: 'b' }
    await draw()
    expect($('[data-place-action]')).toBeNull()
  })
  it('finds the nearest within reach: somebody, or a door', () => {
    const doors = corner.doors, at = middle({ x: 6, z: 7 })
    expect(nearestTarget(at, [{ id: 'a', at: middle({ x: 6, z: 8 }) }], doors)).toEqual({ person: 'a' })
    expect(nearestTarget(at, [{ id: 'a', at: middle({ x: 9, z: 9 }) }], doors)).toEqual({ door: doors[0] })
    expect(nearestTarget(middle({ x: 20, z: 12 }), [], doors)).toBeNull()
    expect(nearestTarget(at, [{ id: 'b', at: middle({ x: 6, z: 8 }) }], doors, REACH, (id) => id === 'b')).toEqual({ door: doors[0] })
  })
  it('pushes you along a wall instead of stopping, and never through anybody', () => {
    const room = parsePlace({ id: 'room', kit: 'city', cells: ['#####', '#fff#', '#fff#', '#####'], ground: { f: { floor: 'floor' } }, buildings: [], props: [], doors: [], spots: [], start: { x: 1, z: 1 } })
    const grid = placeGrid(room), at = { x: 1.5, z: 1.5 }
    expect(steerBy(grid, at, { x: 1, z: 0 }, 0.5)).toEqual({ x: 2, z: 1.5 })
    // Into the wall above, and to the right: it slides right, and stops at the wall.
    const slid = steerBy(grid, at, { x: 0.7, z: -0.7 }, 1)
    expect(slid.x).toBeCloseTo(2.2, 5); expect(slid.z).toBeCloseTo(1.32, 5)
    expect(steerBy(grid, { x: 3.5, z: 1.5 }, { x: 1, z: 0 }, 2).x).toBeCloseTo(3.68, 5)
    expect(steerBy(placeGrid(room, [{ x: 2, z: 1 }]), at, { x: 1, z: 0 }, 1).x).toBeCloseTo(1.68, 5)
  })
})

describe('the edge pin and the map', () => {
  it('pins the screen’s edge toward a spot off it, and nothing while it’s on it', async () => {
    await show({ pin: { door: 'park' } })
    stage().pin = { x: 1200, y: 200, shown: false }
    await draw()
    const pin = $('[data-place-pin]')!
    expect([pin.style.visibility, pin.style.transform]).toEqual(['visible', 'translate(772px, 200px) translate(-50%, -50%) rotate(0rad)'])
    stage().pin = { x: 300, y: 200, shown: true }
    await draw()
    expect(pin.style.visibility).toBe('hidden')
  })
  it('puts a pin on the edge, pointing the way', () => {
    expect(edgePin({ x: 400, y: 200 }, 800, 400)).toBeNull()
    expect(edgePin({ x: 400, y: -100 }, 800, 400)).toEqual({ x: 400, y: 28, angle: -Math.PI / 2 })
    const corner_ = edgePin({ x: -800, y: -400 }, 800, 400)!
    expect([Math.round(corner_.x), Math.round(corner_.y)]).toEqual([56, 28])
  })
  it('opens the places seen so far, with you in the one you’re in', async () => {
    await show({ mapped: { places, seen: ['corner', 'cafe'], here: 'corner' } })
    await act(async () => $('[data-place-map]')!.click())
    const sheet = $('[role=dialog]')!
    expect([...sheet.querySelectorAll('g[data-place]')].map((g) => g.getAttribute('data-place'))).toEqual(['corner', 'cafe'])
    expect(sheet.querySelector('[data-you]')).not.toBeNull()
    // Nothing on the place can be tapped while it's open.
    await pointer('pointerup', 100, 300)
    expect(stage().tap).not.toHaveBeenCalled()
    await act(async () => (sheet.querySelector('[aria-label="Close the map"]') as HTMLElement).click())
    expect($('[role=dialog]')).toBeNull()
  })
  it('lays the places out the way their doors join them, none on another, and fills in as they’re walked', () => {
    const one = roadMap({ places, seen: [], here: 'corner' }), all = roadMap({ places, seen: places.map((p) => p.id), here: 'corner' })
    expect(one.places.map((p) => p.id)).toEqual(['corner'])
    const by = (id: string) => all.places.find((p) => p.id === id)!, c = by('corner')
    expect(by('cafe').z + by('cafe').d).toBeLessThan(c.z)
    expect(by('hall').z + by('hall').d).toBeLessThan(c.z)
    expect(by('park').z).toBeGreaterThan(c.z + c.d)
    for (const a of all.places) for (const b of all.places) if (a !== b) expect(a.x + a.w <= b.x || b.x + b.w <= a.x || a.z + a.d <= b.z || b.z + b.d <= a.z, `${a.id} on ${b.id}`).toBe(true)
    // Its floor, less the houses on it.
    expect(c.floor.reduce((n, r) => n + r.w, 0)).toBeLessThan(c.w * c.d)
    expect([c.here, by('cafe').here]).toEqual([true, false])
    expect(roadMap({ places: [...places, { ...corner, id: 'far', doors: [] } as PlaceDesign], seen: ['far'], here: 'corner' }).places.map((p) => p.id)).toEqual(['corner', 'far'])
  })
})

describe('who’s within reach', () => {
  it('tells the game when you come within reach of somebody, and when you leave', async () => {
    const near = vi.fn()
    await show({ onNear: near })
    act(() => { stage().options.onNear!('c' as never); stage().options.onNear!(null as never) })
    expect(near.mock.calls).toEqual([['c'], [null]])
  })
})
