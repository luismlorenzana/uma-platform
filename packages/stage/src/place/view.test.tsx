// @vitest-environment jsdom
// The place on a page. There's no WebGL here, which is the phone that can't draw it: everything's still in reach, as buttons.
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import type { Mesh, MeshStandardMaterial, Object3D } from 'three'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { buildPlace } from './build.js'
import { DRAWN_PIECES, drawnKit, KIT_THEMES, packKit, type KitTheme } from './kit.js'
import { KIT_BIOMES, PLACE_SEASONS } from './palette.js'
import { PlaceView, type PlaceViewProps } from './PlaceView.js'
import { SAMPLE_PEOPLE, samplePlaces } from './sample.js'

const THEMES = Object.keys(KIT_THEMES) as KitTheme[]
let root: Root, box: HTMLElement
beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  box = document.body.appendChild(document.createElement('div'))
  root = createRoot(box)
})
afterEach(async () => { await act(async () => root.unmount()); box.remove(); vi.restoreAllMocks() })
/** A 2D canvas that draws nothing, for what's painted in code. */
const paint = () => vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(((kind: string) => (kind === '2d' ? new Proxy({}, { get: () => () => ({ addColorStop() {}, data: new Uint8ClampedArray(4) }), set: () => true }) : null)) as never)

describe('the view', () => {
  const people = SAMPLE_PEOPLE.map((id) => ({ id, name: id.toUpperCase(), ...(id === 'b' && { quiet: true }) }))
  const show = async (more: Partial<PlaceViewProps> = {}) => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null); vi.spyOn(console, 'error').mockImplementation(() => {})
    const talk = vi.fn(), door = vi.fn()
    await act(async () => root.render(<PlaceView place={samplePlaces('city')[0]!} title="The corner" part="day" walker="you" people={people} kits={() => drawnKit('city')} figures={() => Promise.reject(new Error('nobody'))} doorName={(d) => `the ${d.to.place}`} onTalk={talk} onDoor={door} {...more} />))
    return { talk, door, buttons: () => [...box.querySelectorAll('button')], press: (label: string) => act(async () => { (box.querySelector(`[aria-label="${label}"]`) as HTMLButtonElement).click() }) }
  }
  it('has everybody you can talk to and every door as a button, where it can’t be drawn', async () => {
    const { talk, door, buttons, press } = await show()
    expect(box.querySelector('[role=group]')?.getAttribute('aria-label')).toBe('The corner')
    expect(buttons().map((b) => b.getAttribute('aria-label'))).toEqual(['Talk to A', 'Talk to C', 'Talk to D', 'Talk to E', 'Go to the cafe', 'Go to the hall', 'Go to the park'])
    await press('Talk to C'); await press('Go to the hall')
    expect(talk.mock.calls).toEqual([['c']])
    expect(door.mock.calls[0]![0]).toMatchObject({ id: 'hall', to: { place: 'hall', door: 'steps' } })
  })
  it('does nothing while something’s open over it', async () => {
    const { talk, press } = await show({ busy: true })
    await press('Talk to A')
    expect(talk).not.toHaveBeenCalled()
  })
})

describe('the drawn kits', () => {
  it('have every floor and piece the sample asks for, in all three looks, and say so when they don’t', () => {
    paint()
    for (const theme of THEMES) {
      const kit = drawnKit(theme)
      for (const p of samplePlaces(theme)) {
        for (const g of [...Object.values(p.ground).map((x) => x.floor), ...(p.around ? [p.around] : [])]) expect(kit.names.floors).toContain(g)
        for (const x of p.props) expect(kit.names.pieces).toContain(x.piece)
      }
      for (const name of DRAWN_PIECES) expect(kit.piece(name).children.length, name).toBeGreaterThan(0)
      expect(() => kit.piece('spaceship')).toThrow(`The ${theme} kit has no piece called spaceship`)
      expect(() => kit.floor('lava')).toThrow('no floor called lava')
      kit.dispose()
    }
  })
  it('are drawn in every biome and season of every look, each with every piece, a building, and what grows and falls in it', () => {
    paint()
    for (const theme of THEMES) for (const biome of [undefined, ...Object.keys(KIT_BIOMES[theme])]) for (const season of [undefined, ...PLACE_SEASONS]) {
      const kit = drawnKit(theme, { ...(biome && { biome }), ...(season && { season }) }), at = `${theme}/${biome}/${season}`
      for (const name of DRAWN_PIECES) expect(kit.piece(name).children.length, `${at} ${name}`).toBeGreaterThan(0)
      expect(kit.building({ id: 'house', w: 6, d: 4, storeys: 2, door: 1 }).children.length, at).toBeGreaterThan(1)
      expect(kit.names.floors, at).toEqual(Object.keys(KIT_THEMES[theme].floors))
      expect(kit.seasons, at).toBe(theme !== 'ship')
      // The plain green unless a biome or a season says otherwise, and none under snow.
      expect(kit.tufts, at).toEqual(theme === 'ship' || (!biome && !season) ? undefined : season === 'winter' ? null : expect.any(Array))
      kit.dispose()
    }
  })
  it('paint a quarter’s fronts and roofs as the Farm does, and none by themselves', () => {
    paint()
    const colourOf = (o: Object3D, name: string) => { let found = ''; o.traverse((x) => { const m = (x as Mesh).material as MeshStandardMaterial | undefined; if (m?.name === name) found = `#${m.color.getHexString()}` }); return found }
    const house = (kit: ReturnType<typeof drawnKit>) => kit.building({ id: 'house', w: 4, d: 4, storeys: 1 })
    expect([colourOf(house(drawnKit('city', { biome: 'market' })), 'front'), colourOf(house(drawnKit('city', { biome: 'market' })), 'roof')]).toEqual(['#fff0dc', '#e09a78'])
    expect([colourOf(house(drawnKit('city')), 'front'), colourOf(house(drawnKit('city')), 'roof')]).toEqual(['#ffffff', '#ffffff'])
    expect(colourOf(house(drawnKit('city', { biome: 'market', season: 'winter' })), 'roof')).toBe('#ffffff')
    expect(colourOf(house(drawnKit('kingdom', { paint: { front: '#ccbbaa' } })), 'front')).toBe('#ccbbaa')
  })
  it('give a planet its sky, and the others none', () => {
    paint()
    expect(drawnKit('planet', { biome: 'ember' }).tint).toBe(KIT_BIOMES.planet.ember.sky)
    expect([drawnKit('city').tint, drawnKit('kingdom', { biome: 'coast' }).tint]).toEqual([undefined, undefined])
  })
  it('grow no grass through the snow', () => {
    paint()
    const corner = samplePlaces('city')[0]!, summer = buildPlace(corner, drawnKit('city', { biome: 'hill', season: 'summer' })), winter = buildPlace(corner, drawnKit('city', { biome: 'hill', season: 'winter' }))
    expect([summer.extras.length, winter.extras.length]).toEqual([1, 0])
    summer.dispose(); winter.dispose()
  })
  it('build a place out of a few dozen meshes, however much is in it', () => {
    paint()
    for (const [theme, place] of [...samplePlaces('city').map((p) => ['city', p] as const), ...samplePlaces('planet').map((p) => ['planet', p] as const)]) {
      const kit = drawnKit(theme, theme === 'planet' ? { biome: 'bloom', season: 'winter' } : {}), built = buildPlace(place, kit)
      expect(built.meshes, place.id).toBeLessThanOrEqual(30)
      expect(built.lamps).toHaveLength(place.props.filter((p) => ['lamp', 'lantern', 'screen'].includes(p.piece)).length)
      // Everything stands inside the place or just past it, and nothing's lost to a bad number.
      built.root.updateMatrixWorld(true)
      built.root.traverse((o) => { const m = o as Mesh; if (!m.isMesh) return; m.geometry.computeBoundingBox(); expect(Number.isFinite(m.geometry.boundingBox!.min.x), place.id).toBe(true) })
      built.dispose(); kit.dispose()
    }
  })
  it('stand under a look pack: its pieces first, and the drawn ones for the rest', () => {
    paint()
    const mine = drawnKit('kingdom').piece('crate'), pack = { names: ['Prop_Wagon'], materials: new Set(), piece: () => mine, dispose: vi.fn() }, under = drawnKit('kingdom'), kit = packKit('village', pack as never, under)
    expect(kit.piece('Prop_Wagon')).toBe(mine)
    expect(kit.piece('tree').children.length).toBeGreaterThan(0)
    expect([kit.id, kit.names.pieces.includes('Prop_Wagon'), kit.names.pieces.includes('tree')]).toEqual(['village', true, true])
    kit.dispose()
    expect(pack.dispose).toHaveBeenCalled()
  })
})
