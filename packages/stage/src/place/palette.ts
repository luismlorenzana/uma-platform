// What the drawn kits are painted with: four looks, a few biomes in each, and the four seasons over every biome. Everything is a colour
// table, painted onto small textures as a place loads, so a biome or a season costs no download. Pure: no three.js.
import { mixColour, ramp3, ramp4, ramp5, scaleColour } from '../look/colour.js'
import type { LightTint } from './light.js'

export type Pattern = 'slabs' | 'cobbles' | 'planks' | 'tiles' | 'plates' | 'grass' | 'water' | 'cloth' | 'road'
export interface Theme {
  floors: Record<string, readonly [Pattern, readonly string[]]>
  /** The front of a building: its wall, its trim, its frames, its glass, and a lit window. */
  front: { wall: readonly string[]; pattern: 'plaster' | 'brick' | 'panels'; trim: string; frame: string; glass: string; lit: string; door: string }
  room: { wall: readonly string[]; dado: string }
  /** A dome is a flat roof with a dome on it: a colony's. */
  roof: { kind: 'pitched' | 'flat' | 'dome'; colours: readonly string[] }
  wood: readonly string[]; metal: string; stone: readonly string[]; leaf: readonly string[]; bark: string; cloth: readonly [string, string]; accent: string; glow: string
  /** What a screen shows. */
  shine: string
  /** What flowers are, besides a leaf. */
  bloom: readonly string[]
}

const LEAF = ['#2e4a22', '#3c5f2a', '#4c7634', '#628e40', '#7fa850'] as const
const GRASS = ['#3a4c1f', '#4a5f27', '#5b7330', '#6c863a', '#7f9946'] as const
const BLOOM = ['#e8708a', '#f2d14b', '#ffffff', '#c86ad0'] as const
/** The four looks: a modern city (the Farm), a kingdom (Quest), a ship and a planet (Cyberpunk). All four answer to the same names. */
export const KIT_THEMES = {
  city: {
    floors: {
      path: ['slabs', ['#a7a39b', '#b3afa6', '#9a968e', '#8a867f']], road: ['road', ['#4b4d55', '#52545d', '#45474f', '#dcd8c8']], grass: ['grass', GRASS],
      floor: ['planks', ['#a77c50', '#b3885a', '#9b7148', '#7c5836']], tiles: ['tiles', ['#e6e0d4', '#d3ccbe', '#f0ebe0', '#b9b2a4']], rug: ['cloth', ['#8c3f4a', '#a04c56', '#d8b98a']],
      water: ['water', ['#2f6f8a', '#377c97', '#468ea6', '#8fc4cf']],
    },
    front: { wall: ['#c9b8a0', '#d2c2ab', '#bfae96'], pattern: 'brick', trim: '#efe8da', frame: '#3c4148', glass: '#6d8ba0', lit: '#ffd890', door: '#2f5d62' },
    room: { wall: ['#e4d8c4', '#ddd0ba', '#e9dfce'], dado: '#8d6a4a' }, roof: { kind: 'flat', colours: ['#6d6f77', '#767881', '#63656d', '#54565e'] },
    wood: ['#8a6038', '#966a40', '#a07448', '#7a5230'], metal: '#3b4048', stone: ['#b8b2a6', '#c4beb2', '#aaa498', '#8f897d'], leaf: LEAF, bark: '#5b4430', cloth: ['#c8473f', '#f2e9d8'], accent: '#e0a63a', glow: '#ffd08a',
    shine: '#cfe4f2', bloom: BLOOM,
  },
  kingdom: {
    floors: {
      path: ['cobbles', ['#9a948a', '#a8a298', '#8b857b', '#6a655d']], road: ['cobbles', ['#7f776a', '#8c8476', '#71695d', '#574f45']], grass: ['grass', GRASS],
      floor: ['planks', ['#6f4a2c', '#7c5534', '#634126', '#472e1b']], tiles: ['tiles', ['#c9bfae', '#8d3f3a', '#d6ccba', '#a39a8a']], rug: ['cloth', ['#6e1f34', '#82283f', '#d9ae5a']],
      water: ['water', ['#2c6a80', '#34778d', '#43889c', '#93c8cc']],
    },
    front: { wall: ['#e2d6bd', '#eadfc8', '#d8cab0'], pattern: 'plaster', trim: '#5e3f28', frame: '#4a3120', glass: '#7a94a0', lit: '#ffcc78', door: '#6b2f2a' },
    room: { wall: ['#d9ccb2', '#cfc1a5', '#e2d6bf'], dado: '#5e3f28' }, roof: { kind: 'pitched', colours: ['#a2543a', '#b06246', '#8f4730', '#653022'] },
    wood: ['#6f4a2c', '#7c5534', '#8a603c', '#543620'], metal: '#4a4038', stone: ['#a39d92', '#b1aba0', '#958f84', '#78726a'], leaf: LEAF, bark: '#5a4028', cloth: ['#8e1f2a', '#e9d9b0'], accent: '#d9ae4a', glow: '#ffb45e',
    shine: '#cfe4f2', bloom: BLOOM,
  },
  ship: {
    floors: {
      path: ['plates', ['#56606e', '#5f6a79', '#4c5563', '#343c48']], road: ['plates', ['#3d4552', '#454e5c', '#363e4a', '#e0a63a']], grass: ['grass', ['#2f5240', '#3b644c', '#487658', '#588a68', '#6fa07c']],
      floor: ['plates', ['#7d8794', '#87919e', '#737d8a', '#59626e']], tiles: ['tiles', ['#c4ccd4', '#aeb7c0', '#d2d9e0', '#8c96a1']], rug: ['cloth', ['#2f4f7a', '#39608f', '#8fd0e0']],
      water: ['water', ['#1f5f78', '#276d86', '#358097', '#8ce0e6']],
    },
    front: { wall: ['#8791a0', '#919bab', '#7c8695'], pattern: 'panels', trim: '#c8d0da', frame: '#2c343f', glass: '#4f86a0', lit: '#7fd0e6', door: '#c4722e' },
    room: { wall: ['#8a94a3', '#949eae', '#7f8998'], dado: '#444e5c' }, roof: { kind: 'flat', colours: ['#4d5765', '#56606f', '#444e5b', '#38414d'] },
    wood: ['#9aa3af', '#a5aeba', '#8e97a3', '#717a86'], metal: '#333b46', stone: ['#7b8592', '#86909e', '#707a87', '#5a636f'], leaf: ['#2f5a44', '#3a6c52', '#478061', '#589472', '#70aa88'], bark: '#55504a', cloth: ['#2f5f8c', '#d8e4ee'], accent: '#e89a3c', glow: '#8fe8ff',
    shine: '#7fe6ff', bloom: BLOOM,
  },
  /** A world of its own: alien rock and moss, fronds and crystal for trees, a violet sea, and a colony's ceramic domes. */
  planet: {
    floors: {
      path: ['slabs', ['#8a7f96', '#968ba2', '#7e738a', '#5a5066']], road: ['plates', ['#4a4458', '#534c62', '#423c50', '#7fe0d0']], grass: ['grass', ['#1f4a4a', '#28605a', '#33766a', '#46907a', '#62aa8a']],
      floor: ['plates', ['#a8a4b4', '#b2aebe', '#9e9aaa', '#7a7688']], tiles: ['tiles', ['#d8d4e4', '#b8b0d0', '#e4e0ee', '#9a94ac']], rug: ['cloth', ['#3a2f6a', '#4a3c80', '#7fe0d0']],
      water: ['water', ['#3a2a6a', '#46337c', '#5a4490', '#b49cf0']],
    },
    front: { wall: ['#d4d0de', '#dcd8e6', '#c8c4d4'], pattern: 'panels', trim: '#8a80b0', frame: '#2a2640', glass: '#4fa8b8', lit: '#9ff0e0', door: '#6a4a9a' },
    room: { wall: ['#c4c0d2', '#ccc8da', '#bab6c8'], dado: '#5a5470' }, roof: { kind: 'dome', colours: ['#b8b4c8', '#c6c2d4', '#a8a4b8', '#7a768a'] },
    wood: ['#8a8498', '#958fa3', '#7f798d', '#625c70'], metal: '#3a3648', stone: ['#7a7088', '#867c94', '#6e647c', '#544a62'], leaf: ['#3a1f5a', '#4c2a74', '#5e3a8a', '#7a52a6', '#9a72c4'], bark: '#3a3046', cloth: ['#6a4a9a', '#e4e0ee'], accent: '#3fd0c0', glow: '#9ff0e0',
    shine: '#9ff0e0', bloom: ['#7ff0e0', '#c87aff', '#ffffff', '#ff7ad0'],
  },
} as const satisfies Record<string, Theme>
export type KitTheme = keyof typeof KIT_THEMES

export const PLACE_SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const
/** `PLACE_SEASONS[i]` is the season of Life's `dateOf(game, day).season`. */
export type Season = (typeof PLACE_SEASONS)[number]

/** A tint over a kit's fronts and roofs, as the Farm paints each of its quarters. */
export interface KitPaint { readonly front?: string; readonly roof?: string }
/** A biome: the middle colour of its grass, its leaves, its paths, its walls and its roofs in summer, from which the rest are shaded;
 * the colours its own seasons turn to; and, for a world of its own, its sky. */
export interface KitBiome {
  readonly grass: string; readonly leaf: string; readonly ground: string
  /** Its walls' colour. The theme's when it's left out. */
  readonly wall?: string
  /** Its roofs' colour. The theme's when it's left out. */
  readonly roof?: string
  readonly paint?: KitPaint
  /** Spring's young growth, autumn's grass and leaves, and what lies in winter (snow, or a burning world's ash). */
  readonly spring?: string; readonly straw?: string; readonly fall?: string; readonly snow?: string
  /** How its sky tints every outdoor light. */
  readonly sky?: LightTint
}

/** Each look's biomes. The city's are the Farm's five quarters, with their paints; the kingdom's are matched to Quest's five battle
 * palettes (red, blue, gold, slate and olive roofs); the planet's to Cyberpunk's five systems' colours (cyan, violet, orange, gold and
 * magenta). The ship has none: its deck stays as it is. */
export const KIT_BIOMES = {
  city: {
    market: { grass: '#5b7330', leaf: '#4c7634', ground: '#aaa196', paint: { front: '#fff0dc', roof: '#e09a78' } },
    hill: { grass: '#527a34', leaf: '#3f7a3a', ground: '#a4a6a8', paint: { front: '#d3dbea', roof: '#93a6c4' } },
    river: { grass: '#4f7a3e', leaf: '#457a46', ground: '#9ea6a2', paint: { front: '#cfe3e2', roof: '#86a9b2' } },
    works: { grass: '#66703a', leaf: '#566a34', ground: '#9a9288', paint: { front: '#eca78a', roof: '#a87462' } },
    shore: { grass: '#7a8448', leaf: '#5c7e44', ground: '#c4b89c', paint: { front: '#fff8ee', roof: '#86bccb' } },
  },
  kingdom: {
    meadow: { grass: '#5b7330', leaf: '#4c7634', ground: '#9a948a', wall: '#e2d6bd', roof: '#a2543a' },
    coast: { grass: '#6a7c38', leaf: '#527e42', ground: '#b4a682', wall: '#ece6da', roof: '#3f6f88' },
    steppe: { grass: '#8a7a3a', leaf: '#6a7a34', ground: '#b89064', wall: '#eed4a8', roof: '#b86234', straw: '#b0903a' },
    highland: { grass: '#5e6a58', leaf: '#355a4a', ground: '#86868e', wall: '#d6d2ca', roof: '#4a5664' },
    forest: { grass: '#3e6430', leaf: '#2f6232', ground: '#7a6a4c', wall: '#dccfa8', roof: '#5e6a34' },
  },
  ship: {},
  planet: {
    frost: { grass: '#7aa4b0', leaf: '#4ab8d0', ground: '#a8b8c4', wall: '#d8e4ec', roof: '#c4d0dc', spring: '#8af0e8', straw: '#8aa0c8', fall: '#7a8ae0', snow: '#cad8e2',
      sky: { key: { colour: '#d8f4ff', by: 0.5 }, hemi: { sky: '#a8e8ff', ground: '#4a7a88', by: 0.6 }, fog: { colour: '#a0e4f4', by: 0.75, thick: 1.3 }, sky: { colour: '#70e0ff', by: 0.85, grey: 0.1 } } },
    tide: { grass: '#5a4488', leaf: '#3a8a9a', ground: '#8a8098', wall: '#d0cce4', roof: '#a89cc8', spring: '#7ad0d0', straw: '#8a5a9a', fall: '#c05a8a', snow: '#c4bcdc',
      sky: { key: { colour: '#e8d8ff', by: 0.5 }, hemi: { sky: '#c0a0ff', ground: '#3a4a7a', by: 0.65 }, fog: { colour: '#a890e0', by: 0.75 }, sky: { colour: '#b070ff', by: 0.9 } } },
    ember: { grass: '#3a2a26', leaf: '#c4502a', ground: '#4a403c', wall: '#b8aaa4', roof: '#6a5a52', spring: '#e86a3a', straw: '#5a3a2a', fall: '#e8a030', snow: '#8e8682',
      sky: { key: { colour: '#ffb880', by: 0.6, strength: 0.9 }, hemi: { sky: '#ff9a6a', ground: '#4a2a20', by: 0.65 }, fog: { colour: '#c06040', by: 0.8, thick: 1.5 }, sky: { colour: '#ff7040', by: 0.9, grey: 0.1 } } },
    dune: { grass: '#b09a5a', leaf: '#8a7a3a', ground: '#d0b47a', wall: '#e8dcc4', roof: '#e0cfa8', spring: '#b8c060', straw: '#c8a058', fall: '#c47a3a', snow: '#d8d0c0',
      sky: { key: { colour: '#fff0c0', by: 0.5, strength: 1.08 }, hemi: { sky: '#ffe0a0', ground: '#6a5a3a', by: 0.6 }, fog: { colour: '#e8d0a0', by: 0.7, thick: 1.2 }, sky: { colour: '#ffd070', by: 0.75, grey: 0.15 } } },
    bloom: { grass: '#2f7a5a', leaf: '#c43a9a', ground: '#7a6a7a', wall: '#e4d4e4', roof: '#d0b8d0', spring: '#ff8ad8', straw: '#5a7a4a', fall: '#e8783a', snow: '#dac6da',
      sky: { key: { colour: '#ffe0f4', by: 0.45 }, hemi: { sky: '#ffb0e0', ground: '#3a5a4a', by: 0.6 }, fog: { colour: '#e8a0d0', by: 0.7 }, sky: { colour: '#ff70c8', by: 0.8 } } },
  },
} as const satisfies Record<KitTheme, Record<string, KitBiome>>
/** A planet with no biome named still has a sky of its own. */
const PLANET_SKY: LightTint = { key: { colour: '#e0d0ff', by: 0.5 }, hemi: { sky: '#b8a0f0', ground: '#3a5a5a', by: 0.6 }, fog: { colour: '#9a88c8', by: 0.7 }, sky: { colour: '#9a70e0', by: 0.8 } }

/** What a season turns a biome's colours to, unless the biome says otherwise. */
const SPRING = '#8fbf4a', STRAW = '#a08c40', FALL = '#c0602a', SNOW = '#c8d2dc'

/** What a drawn kit is asked to be. */
export interface KitWorld {
  /** One of the theme's `KIT_BIOMES`. The theme's own look when it's left out. */
  readonly biome?: string
  /** The season: the kit's grass, leaves, ground and roofs in it, with snow on the roofs in winter. As in summer when it's left out. The
   * ship has no seasons, and a season leaves it as it is. */
  readonly season?: Season
}
export interface KitOptions extends KitWorld {
  /** A tint over its fronts and roofs, over the biome's own. */
  readonly paint?: KitPaint
}
/** Everything a kit's colours come to, for a biome in a season. */
export interface KitPalette {
  /** Five each, darkest first. */
  readonly grass: readonly string[]; readonly leaf: readonly string[]
  /** Four each: the floor's colour, a lighter, a darker, and the joins'. */
  readonly path: readonly string[]; readonly road: readonly string[]; readonly roof: readonly string[]; readonly water: readonly string[]
  /** Three: the walls of its buildings. */
  readonly wall: readonly string[]
  readonly paint: KitPaint
  /** The grass that grows on a grass floor, darkest first, or `null` for none: under snow. The plain green when it's left out. */
  readonly tufts?: readonly string[] | null
  /** What falls in its world: snow (or ash), autumn's leaves, spring's petals. */
  readonly falls: { readonly snow: readonly string[]; readonly leaves: readonly string[]; readonly petals: readonly string[] }
  /** How its world tints the light outdoors. */
  readonly sky?: LightTint
  /** Whether the seasons reach it. */
  readonly seasons: boolean
}

const each = (colours: readonly string[], to: readonly string[], by: number | readonly number[]): readonly string[] =>
  colours.map((c, i) => mixColour(c, to[i % to.length]!, typeof by === 'number' ? by : by[i] ?? 0))

/** A theme's biome, by name. Throws when it has none of that name. */
export function kitBiome(theme: KitTheme, biome: string): KitBiome {
  const all: Readonly<Record<string, KitBiome>> = KIT_BIOMES[theme]
  if (!Object.hasOwn(all, biome)) throw new Error(Object.keys(all).length ? `The ${theme} kit has no biome called ${biome}. It has ${Object.keys(all).join(', ')}` : `The ${theme} kit has no biomes`)
  return all[biome]!
}

/** A kit's colours for a biome in a season. With neither, they're exactly the theme's own. */
export function kitPalette(theme: KitTheme, { biome, season, paint }: KitOptions = {}): KitPalette {
  const t: Theme = KIT_THEMES[theme], b = biome === undefined ? undefined : kitBiome(theme, biome), seasons = theme !== 'ship'
  if (season !== undefined && !(PLACE_SEASONS as readonly string[]).includes(season)) throw new Error(`There's no season called ${season}. There are ${PLACE_SEASONS.join(', ')}`)
  // A biome's summer, shaded from its middle colours.
  let grass = b ? ramp5(b.grass) : t.floors.grass![1], leaf = b ? ramp5(b.leaf) : t.leaf, path = b ? ramp4(b.ground) : t.floors.path![1], road = t.floors.road![1], water = t.floors.water![1]
  let roof = b?.roof ? ramp4(b.roof) : t.roof.colours, tufts: readonly string[] | null | undefined = b ? grass : undefined, roofPaint = paint?.roof ?? b?.paint?.roof
  const wall = b?.wall ? ramp3(b.wall) : t.front.wall, snow = b?.snow ?? SNOW, now = seasons ? season : undefined
  const fall = ramp5(b?.fall ?? FALL), front = paint?.front ?? b?.paint?.front
  if (now === 'spring') { grass = each(grass, ramp5(b?.spring ?? SPRING), 0.22); leaf = each(leaf, ramp5(b?.spring ?? SPRING), 0.3) }
  if (now === 'autumn') { grass = each(grass, ramp5(b?.straw ?? STRAW), 0.38); leaf = each(leaf, fall, 0.8) }
  if (now === 'winter') {
    // Snow on the grass and the roofs, on the tops of the trees, and in the cracks of the paths; ice on the water. It's a shade under
    // white, so it isn't lost in the sun.
    const white = ramp5(snow, 0.14), lying = ramp4(snow, 0.6), ice = [0.92, 0.97, 1.02, 1.1].map((k) => scaleColour(mixColour(snow, '#7aaac4', 0.4), k))
    grass = white; leaf = each(leaf, white, [0, 0.15, 0.5, 0.9, 1]); path = each(path, lying, [0.35, 0.35, 0.35, 0]); road = each(road, lying, [0.25, 0.25, 0.25, 0])
    roof = lying; water = each(water, ice, 0.5); roofPaint = undefined
  }
  if (now && now !== 'winter') tufts = grass
  if (now === 'winter') tufts = null
  return {
    grass, leaf, path, road, roof, water, wall, seasons, ...(tufts !== undefined && { tufts }),
    paint: { ...(front && { front }), ...(roofPaint && { roof: roofPaint }) },
    falls: { snow: ramp5(snow, 0.14), leaves: fall, petals: t.bloom },
    ...(b?.sky ? { sky: b.sky } : theme === 'planet' ? { sky: PLANET_SKY } : {}),
  }
}
