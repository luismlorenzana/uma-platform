// The worlds: each look's biomes, the four seasons over them, their light, and what falls. Colour tables only, so no three.js here.
import { describe, expect, it } from 'vitest'
import { brightness } from '../look/colour.js'
import { lightFor, mixLight, PLACE_LIGHTS, SEASON_LIGHTS, tintLight, type PlaceLight } from './light.js'
import { KIT_BIOMES, KIT_THEMES, kitPalette, PLACE_SEASONS, type KitTheme } from './palette.js'
import { PLACE_WEATHERS, weatherFor, type SkyWeather } from './weather.js'

const THEMES = Object.keys(KIT_THEMES) as KitTheme[], HEX = /^#[0-9a-f]{6}$/
const biomesOf = (theme: KitTheme) => Object.keys(KIT_BIOMES[theme])

describe('the biomes and the seasons', () => {
  it('give every biome of every look a palette for each season', () => {
    expect(Object.fromEntries(THEMES.map((t) => [t, biomesOf(t)]))).toEqual({
      city: ['market', 'hill', 'river', 'works', 'shore'], kingdom: ['meadow', 'coast', 'steppe', 'highland', 'forest'], ship: [], planet: ['frost', 'tide', 'ember', 'dune', 'bloom'],
    })
    for (const theme of THEMES) for (const biome of biomesOf(theme)) for (const season of PLACE_SEASONS) {
      const p = kitPalette(theme, { biome, season }), at = `${theme}/${biome}/${season}`
      expect([p.grass.length, p.leaf.length, p.path.length, p.road.length, p.roof.length, p.water.length, p.wall.length], at).toEqual([5, 5, 4, 4, 4, 4, 3])
      for (const c of [...p.grass, ...p.leaf, ...p.path, ...p.road, ...p.roof, ...p.water, ...p.wall, ...p.falls.snow, ...p.falls.leaves, ...p.falls.petals]) expect(c, at).toMatch(HEX)
      // Every season is its own.
      if (season !== 'summer') expect(p.grass, at).not.toEqual(kitPalette(theme, { biome }).grass)
    }
  })
  it('lays snow on the roofs and the grass in winter, with no grass growing through it, and turns the leaves in autumn', () => {
    for (const theme of ['city', 'kingdom', 'planet'] as const) for (const biome of biomesOf(theme)) {
      const summer = kitPalette(theme, { biome, season: 'summer' }), winter = kitPalette(theme, { biome, season: 'winter' }), autumn = kitPalette(theme, { biome, season: 'autumn' }), at = `${theme}/${biome}`
      expect(brightness(winter.roof[0]!), at).toBeGreaterThan(Math.max(0.5, brightness(summer.roof[0]!)))
      expect(brightness(winter.grass[2]!), at).toBeGreaterThan(brightness(summer.grass[2]!))
      expect([winter.tufts, summer.tufts], at).toEqual([null, summer.grass])
      expect(autumn.leaf, at).not.toEqual(summer.leaf)
    }
    // The city's and the kingdom's autumn is red and gold; a burning planet's snow is ash.
    const leaf = kitPalette('kingdom', { biome: 'meadow', season: 'autumn' }).leaf[2]!
    expect(parseInt(leaf.slice(1, 3), 16)).toBeGreaterThan(parseInt(leaf.slice(3, 5), 16))
    expect(brightness(kitPalette('planet', { biome: 'ember', season: 'winter' }).falls.snow[2]!)).toBeLessThan(0.6)
  })
  it('paints the Farm’s quarters as the Farm did, and takes the paint off a roof under snow', () => {
    expect(kitPalette('city', { biome: 'market' }).paint).toEqual({ front: '#fff0dc', roof: '#e09a78' })
    expect(kitPalette('city', { biome: 'shore', paint: { roof: '#123456' } }).paint).toEqual({ front: '#fff8ee', roof: '#123456' })
    expect(kitPalette('city', { biome: 'works', season: 'winter' }).paint).toEqual({ front: '#eca78a' })
    expect(kitPalette('kingdom', { paint: { front: '#ffeedd' } }).paint).toEqual({ front: '#ffeedd' })
  })
  it('is the theme itself with no biome and no season', () => {
    for (const theme of THEMES) {
      const p = kitPalette(theme), t = KIT_THEMES[theme]
      expect([p.grass, p.leaf, p.path, p.road, p.roof, p.water, p.wall]).toEqual([t.floors.grass[1], t.leaf, t.floors.path[1], t.floors.road[1], t.roof.colours, t.floors.water[1], t.front.wall])
      expect([p.tufts, p.paint]).toEqual([undefined, {}])
    }
  })
  it('leaves the ship’s deck as it is, and says what a look has when it’s asked for what it hasn’t', () => {
    expect(kitPalette('ship', { season: 'winter' })).toEqual(kitPalette('ship'))
    expect(kitPalette('ship').seasons).toBe(false)
    expect(() => kitPalette('ship', { biome: 'frost' })).toThrow('The ship kit has no biomes')
    expect(() => kitPalette('city', { biome: 'moon' })).toThrow('The city kit has no biome called moon. It has market, hill, river, works, shore')
    expect(() => kitPalette('city', { season: 'monsoon' as never })).toThrow("There's no season called monsoon")
  })
  it('gives a planet a sky of its own in every biome, and the other looks none', () => {
    for (const biome of biomesOf('planet')) expect(kitPalette('planet', { biome }).sky, biome).toBeDefined()
    expect(kitPalette('planet').sky).toBeDefined()
    expect([kitPalette('city', { biome: 'hill' }).sky, kitPalette('kingdom').sky, kitPalette('ship').sky]).toEqual([undefined, undefined, undefined])
  })
})

describe('the light of a season', () => {
  const out = { around: 'grass' }, sky = (l: PlaceLight) => brightness(l.sky[0]!)
  it('mixes with every part of the day outdoors, and a night stays a night', () => {
    for (const part of ['morning', 'day', 'dusk', 'night'] as const) for (const season of PLACE_SEASONS) {
      const l = lightFor(out, part, {}, { season }), plain = PLACE_LIGHTS[part]
      expect(l, `${season} ${part}`).not.toEqual(plain)
      expect(l.key.intensity).toBeCloseTo(plain.key.intensity * (SEASON_LIGHTS[season].key?.strength ?? 1))
      expect(l.lamps).toBe(plain.lamps)
    }
    expect(sky(lightFor(out, 'night', {}, { season: 'winter' }))).toBeLessThan(0.15)
    expect(sky(lightFor(out, 'day', {}, { season: 'winter' }))).toBeGreaterThan(0.4)
  })
  it('turns from one part to the next in the season, and the same light again is the same light', () => {
    const day = lightFor(out, 'day', {}, { season: 'autumn' }), night = lightFor(out, 'night', {}, { season: 'autumn' })
    expect(lightFor(out, 'day', {}, { season: 'autumn' })).toBe(day)
    expect([mixLight(day, night, 0), mixLight(day, night, 1)]).toEqual([day, night])
    expect(mixLight(day, night, 0.5).lamps).toBe(0.5)
  })
  it('reaches a game’s own light, and never indoors', () => {
    const grey = { ...PLACE_LIGHTS.day, key: { ...PLACE_LIGHTS.day.key, intensity: 2 } }
    expect(lightFor({ around: 'grass', light: { day: 'grey' } }, 'day', { grey }, { season: 'winter' }).key.intensity).toBeCloseTo(1.8)
    expect(lightFor({}, 'day', {}, { season: 'winter' })).toBe(PLACE_LIGHTS.indoor)
    expect(lightFor({}, 'night', {}, { season: 'winter', tint: KIT_BIOMES.planet.ember.sky })).toBe(PLACE_LIGHTS['indoor-night'])
    expect(tintLight(PLACE_LIGHTS.day, undefined)).toBe(PLACE_LIGHTS.day)
  })
  it('sees a planet’s day through its own sky, and then its season', () => {
    const ember = lightFor(out, 'day', {}, { tint: KIT_BIOMES.planet.ember.sky }), [r, , b] = [1, 3, 5].map((i) => parseInt(ember.sky[0]!.slice(i, i + 2), 16)) as [number, number, number]
    expect(r).toBeGreaterThan(b)
    expect(lightFor(out, 'day', {}, { tint: KIT_BIOMES.planet.ember.sky, season: 'winter' })).toBe(tintLight(ember, SEASON_LIGHTS.winter))
  })
})

describe('the weather', () => {
  it('switches with Life’s weather and the season', () => {
    const all: SkyWeather[] = ['fair', 'rain', 'wind', 'heat', 'snow']
    const seen = Object.fromEntries(PLACE_SEASONS.map((s) => [s, all.map((w) => weatherFor(w, s)).join(' ')]))
    expect(seen).toEqual({
      spring: 'petals rain petals clear snow',
      summer: 'clear rain leaves clear snow',
      autumn: 'leaves rain leaves clear snow',
      winter: 'clear rain snow clear snow',
    })
    expect([weatherFor('fair'), weatherFor('wind'), weatherFor('fog')]).toEqual(['clear', 'leaves', 'clear'])
    for (const s of PLACE_SEASONS) for (const w of all) expect(PLACE_WEATHERS).toContain(weatherFor(w, s))
  })
})
