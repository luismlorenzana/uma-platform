// The 90 slots of the enemy roster (the canon's registers/roster.json) and each book's rank and file, as looks: which people hold a
// slot, what sets that people apart at a glance, her rank's dress, and her weapon. Slot ids only; names belong to the games.
import { chooser, hash, type Game } from './ids.js'
import { hexToRgb, hsl, mix, rgbToHsl, type Colours } from './sprites/palette.js'
import { MAT, type FigureSpec, type HairStyle, type Outfit, type Traits, type Weapon } from './sprites/body.js'
import type { CreatureSpec, Plan } from './sprites/creatures.js'

export const COURTS = ['arclight', 'nacre', 'cindervale', 'far-meridian', 'virelai'] as const
export type Court = (typeof COURTS)[number]
export const POSITIONS = ['outer', 'inner'] as const
export const RANKS = ['queen', 'herald', 'lieutenant'] as const
export type Rank = (typeof RANKS)[number]
export const FOE_SLOTS: readonly string[] = COURTS.flatMap((c) => POSITIONS.flatMap((p) => [`${c}.${p}.queen`, ...[1, 2, 3].map((n) => `${c}.${p}.herald-${n}`), ...[1, 2, 3, 4, 5].map((n) => `${c}.${p}.lieutenant-${n}`)]))

/** What a people looks like: a kind label for the art queue, her traits and her colours. */
interface People { readonly key: string; readonly traits: Partial<Traits>; readonly main: string; readonly accent: string; readonly skin?: string; readonly hair?: string; readonly arms: readonly Weapon[]; readonly plates?: boolean; readonly bare?: boolean; readonly cape?: boolean; readonly bulk?: number }
type Table = Record<`${Court}.${'outer' | 'inner'}`, People>

// Fallen magical girls: women of any people, masked, each coven in its element's colour.
const FARM: Table = {
  'arclight.outer': { key: 'storm', traits: { mask: true }, main: '#4b5bd6', accent: '#ffe26a', arms: ['lance', 'wand', 'katana'] },
  'arclight.inner': { key: 'steel', traits: { mask: true }, main: '#6f7f95', accent: '#e4ecf5', arms: ['greatsword', 'sword', 'axe'], plates: true },
  'nacre.outer': { key: 'tide', traits: { mask: true, ears: 'fin' }, main: '#1f7f9e', accent: '#a8f0ea', arms: ['staff', 'fan', 'lance'] },
  'nacre.inner': { key: 'dream', traits: { mask: true, halo: true }, main: '#8e63c9', accent: '#f6c9ec', arms: ['wand', 'tome', 'fan'] },
  'cindervale.outer': { key: 'flame', traits: { mask: true }, main: '#cf4322', accent: '#ffb13d', arms: ['axe', 'katana', 'fan'] },
  'cindervale.inner': { key: 'radiance', traits: { mask: true, halo: true }, main: '#d6a126', accent: '#fff4c4', arms: ['bow', 'staff', 'sword'] },
  'far-meridian.outer': { key: 'shade', traits: { mask: true, ears: 'long' }, main: '#43376f', accent: '#b69cf2', arms: ['katana', 'tome', 'bow'], cape: true },
  'far-meridian.inner': { key: 'frost', traits: { mask: true, horns: 'ice' }, main: '#6fb4d8', accent: '#eefcff', arms: ['staff', 'lance', 'bow'] },
  'virelai.outer': { key: 'gale', traits: { mask: true, wings: 'fairy' }, main: '#3fa57c', accent: '#d6f7c8', arms: ['bow', 'fan', 'katana'] },
  'virelai.inner': { key: 'thorn', traits: { mask: true, horns: 'antler' }, main: '#8f2f56', accent: '#7fc25a', arms: ['lance', 'wand', 'axe'] },
}
// Ten fantasy-race powers.
const QUEST: Table = {
  'arclight.outer': { key: 'orc', traits: { ears: 'long', horns: 'small' }, main: '#8c4a2c', accent: '#d8b06a', skin: '#8fae6e', hair: '#2f2a2c', arms: ['axe', 'greatsword', 'lance'], plates: true, bulk: 0.14 },
  'arclight.inner': { key: 'succubus', traits: { horns: 'ram', wings: 'bat', tail: 'spade' }, main: '#7c1f3c', accent: '#d99a45', skin: '#f0cfc6', hair: '#3b1c39', arms: ['tome', 'wand', 'fan'] },
  'nacre.outer': { key: 'lamia', traits: { ears: 'fin', tail: 'snake' }, main: '#1f7a86', accent: '#f2a38c', skin: '#c9e2d6', hair: '#1f4f66', arms: ['lance', 'staff', 'bow'] },
  'nacre.inner': { key: 'kitsune', traits: { ears: 'fox', tail: 'fox' }, main: '#b8402e', accent: '#f3e3bd', hair: '#d8893e', arms: ['fan', 'katana', 'staff'] },
  'cindervale.outer': { key: 'dragon', traits: { horns: 'dragon', wings: 'dragon', tail: 'lizard' }, main: '#a8361f', accent: '#f0b640', hair: '#5b1d20', arms: ['greatsword', 'lance', 'axe'], plates: true },
  'cindervale.inner': { key: 'vampire', traits: { ears: 'long' }, main: '#5c1230', accent: '#c9b1a0', skin: '#ece3e6', hair: '#dcd6e2', arms: ['sword', 'tome', 'katana'], cape: true },
  'far-meridian.outer': { key: 'dark-elf', traits: { ears: 'long' }, main: '#3b3166', accent: '#b8a2e8', skin: '#8d83b4', hair: '#e2e0f2', arms: ['bow', 'katana', 'lance'], cape: true },
  'far-meridian.inner': { key: 'frost-bride', traits: { horns: 'ice' }, main: '#9cc7e2', accent: '#f4fbff', skin: '#e3f0f8', hair: '#b9d6ea', arms: ['staff', 'fan', 'sword'] },
  'virelai.outer': { key: 'beast', traits: { ears: 'wolf', tail: 'wolf' }, main: '#8a5a2b', accent: '#e9d3a0', hair: '#5a3a24', arms: ['axe', 'lance', 'katana'], bulk: 0.05 },
  'virelai.inner': { key: 'dryad', traits: { ears: 'long', horns: 'antler', wings: 'fairy' }, main: '#3e7d3a', accent: '#f1a7c4', skin: '#dbe6bd', hair: '#5a8f45', arms: ['staff', 'bow', 'wand'] },
}
// The Seraine: human bodies, the animal only in ears or horns, tail and pattern, under the Choir's halo.
const CYBER: Table = {
  'arclight.outer': { key: 'panther', traits: { ears: 'cat', tail: 'cat', halo: true }, main: '#177f99', accent: '#38f0ff', hair: '#16202e', arms: ['katana', 'gun', 'sword'] },
  'arclight.inner': { key: 'cobra', traits: { ears: 'none', tail: 'snake', halo: true }, main: '#12677f', accent: '#62ffe6', hair: '#0e3f46', arms: ['staff', 'gun', 'lance'], cape: true },
  'nacre.outer': { key: 'wolf', traits: { ears: 'wolf', tail: 'wolf', halo: true }, main: '#5b43b5', accent: '#a98cff', hair: '#8f8bb0', arms: ['axe', 'gun', 'greatsword'] },
  'nacre.inner': { key: 'seal', traits: { ears: 'fin', tail: 'fin', halo: true }, main: '#6c4fc0', accent: '#d0b8ff', hair: '#3a3566', arms: ['cannon', 'staff', 'lance'] },
  'cindervale.outer': { key: 'fox', traits: { ears: 'fox', tail: 'fox', halo: true }, main: '#c25a1e', accent: '#ffb066', hair: '#d9762c', arms: ['gun', 'fan', 'katana'] },
  'cindervale.inner': { key: 'salamander', traits: { ears: 'none', horns: 'small', tail: 'lizard', halo: true }, main: '#b5421c', accent: '#ff8a3d', hair: '#4a1f1a', arms: ['cannon', 'axe', 'lance'], plates: true },
  'far-meridian.outer': { key: 'lion', traits: { ears: 'round', tail: 'lion', halo: true }, main: '#a87a1c', accent: '#ffe07a', hair: '#c98f35', arms: ['greatsword', 'cannon', 'axe'], plates: true },
  'far-meridian.inner': { key: 'ram', traits: { ears: 'none', horns: 'ram', tail: 'none', halo: true }, main: '#8d7430', accent: '#ffefb0', hair: '#e4dcc8', arms: ['lance', 'staff', 'cannon'], plates: true },
  'virelai.outer': { key: 'tiger', traits: { ears: 'cat', tail: 'cat', halo: true }, main: '#a5246f', accent: '#ff5cc0', hair: '#d8743a', arms: ['axe', 'katana', 'gun'], bulk: 0.05 },
  'virelai.inner': { key: 'chameleon', traits: { ears: 'none', horns: 'small', tail: 'lizard', halo: true }, main: '#8f2a86', accent: '#ff7ae0', hair: '#4fae7b', arms: ['bow', 'gun', 'fan'] },
}
const PEOPLES: Record<Game, Table> = { farm: FARM, quest: QUEST, cyberpunk: CYBER }

export interface FoeParts { readonly court: Court; readonly position: 'outer' | 'inner'; readonly rank: Rank; readonly n: number }
/** `arclight.outer.herald-2` as its parts (the live books write it with dashes), or null when it isn't one of the 90. */
export function foeParts(slot: string): FoeParts | null {
  const m = /^([a-z-]+)[.-](outer|inner)[.-](queen|herald|lieutenant)(?:-([1-5]))?$/.exec(slot)
  if (!m || !(COURTS as readonly string[]).includes(m[1]!)) return null
  return { court: m[1] as Court, position: m[2] as 'outer' | 'inner', rank: m[3] as Rank, n: Number(m[4] ?? 1) }
}

export interface FoeLook { readonly kind: 'woman'; readonly people: string; readonly rank: Rank; readonly n: number; readonly spec: FigureSpec; readonly weapon: Weapon; readonly colours: Colours; readonly size: number }
export interface BeastLook { readonly kind: 'creature'; readonly people: string; readonly spec: CreatureSpec; readonly colours: Colours; readonly size: number }

const HAIR: readonly HairStyle[] = ['long', 'wavy', 'ponytail', 'bob', 'braid', 'bun', 'twin', 'short']
function woman(game: Game, p: FoeParts, slot: string): FoeLook {
  const people = PEOPLES[game][`${p.court}.${p.position}`], queen = p.rank === 'queen', herald = p.rank === 'herald', shift = queen ? 0 : (herald ? p.n : p.n + 3) * 5 - 18, i = queen ? 0 : herald ? p.n : p.n + 3
  const main = queen ? people.main : shiftHue(people.main, shift * 0.7, herald ? 0 : -0.03), c = chooser('foe/' + slot)
  const cut: Outfit = queen ? { skirt: { long: 0.96, flare: 0.85 }, legs: MAT.cloth2, arms: MAT.cloth2, top: MAT.cloth, boots: 0.8, cape: 0.95, crown: true }
    : herald ? [{ skirt: { long: 0.56, flare: 0.7 }, legs: MAT.cloth2, arms: MAT.cloth, top: MAT.cloth, boots: 0.95, cape: 0.8 }, { legs: MAT.cloth2, arms: MAT.cloth, top: MAT.cloth, boots: 1, coat: 0.86 }, { skirt: { long: 0.78, flare: 0.4 }, legs: MAT.cloth2, arms: MAT.trim, top: MAT.cloth, boots: 0.9, cape: 0.6 }][p.n - 1]! as Outfit
      : [{ skirt: { long: 0.4, flare: 0.7 }, legs: MAT.cloth2, arms: MAT.skin, top: MAT.cloth, boots: 0.9 }, { legs: MAT.cloth2, arms: MAT.cloth, top: MAT.cloth, boots: 0.95, coat: 0.5 }, { skirt: { long: 0.5, flare: 0.5, mat: MAT.cloth2 }, legs: MAT.cloth, arms: MAT.cloth2, top: MAT.cloth, boots: 0.6, scarf: game !== 'cyberpunk' }, { legs: MAT.cloth, arms: MAT.skin, top: MAT.cloth, boots: 0.8, bow: true }, { skirt: { long: 0.34, flare: 1 }, legs: MAT.cloth2, arms: MAT.trim, top: MAT.cloth, boots: 1 }][p.n - 1]! as Outfit
  const weapon = people.arms[(i + (herald ? 1 : 0)) % people.arms.length]!
  const traits: Traits = { ears: 'none', tail: 'none', ...people.traits, hair: queen ? 'long' : HAIR[(hash(people.key) + i) % HAIR.length]!, ...(people.traits.tail === 'fox' && game === 'quest' ? { tails: queen ? 5 : herald ? 3 : 1 } : {}) }
  return {
    kind: 'woman', people: people.key, rank: p.rank, n: p.n, weapon, size: queen ? 1.1 : herald ? 1.04 : 1,
    spec: { traits, weapon, outfit: { ...cut, plates: people.plates ?? game === 'cyberpunk', ...(people.cape && !cut.coat ? { cape: cut.cape ?? 0.55 } : {}), bulk: (people.bulk ?? 0) + (game === 'cyberpunk' ? 0.06 : 0) } },
    colours: { theme: main, accent: people.accent, hair: people.hair ?? mix(main, '#1c1626', 0.45 + c.next() * 0.2), glow: people.accent, ...(people.skin ? { skin: people.skin } : {}) },
  }
}
function shiftHue(hex: string, deg: number, light: number): string { const [h, s, l] = rgbToHsl(hexToRgb(hex)); return hsl(h + deg, s, l + light) }

/** What the live books call each people, beside its own key: `iron-horde-herald`, `radiance-coven-lieutenant-1`. */
const CALLED: Readonly<Record<Game, readonly (readonly [RegExp, `${Court}.${'outer' | 'inner'}`])[]>> = {
  farm: (Object.keys(FARM) as (keyof Table)[]).map((k) => [new RegExp(`(^|[-.])${FARM[k].key}[-.](coven|herald|queen|lieutenant)`), k] as const),
  quest: [[/horde|orc/, 'arclight.outer'], [/brass|covenant|succub/, 'arclight.inner'], [/coral|lamia|siren/, 'nacre.outer'], [/gilded|kitsune/, 'nacre.inner'], [/ember-throne|dragon/, 'cindervale.outer'], [/velvet|vampire/, 'cindervale.inner'], [/umbral|dark-elf/, 'far-meridian.outer'], [/rime|frost-bride/, 'far-meridian.inner'], [/fang|beastgirl/, 'virelai.outer'], [/thorn-court|dryad/, 'virelai.inner']],
  cyberpunk: (Object.keys(CYBER) as (keyof Table)[]).map((k) => [new RegExp(`${CYBER[k].key}kin`), k] as const),
}
/** A named woman who isn't in the roster's own spelling: her people and her rank, from the words in her id. */
function named(game: Game, slot: string): FoeParts | null {
  const rank = /(^|[-.])(queen|herald|lieutenant)/.exec(slot)?.[2] as Rank | undefined, people = CALLED[game].find(([w]) => w.test(slot))?.[1]
  if (!rank) return null
  const [court, position] = (people ?? chooser('named/' + slot.replace(/-\d+$/, '')).pick(Object.keys(PEOPLES[game]) as (keyof Table)[])).split('.') as [Court, 'outer' | 'inner'], n = Number(/(\d+)$/.exec(slot)?.[1] ?? 1), most = rank === 'queen' ? 1 : rank === 'herald' ? 3 : 5
  return { court, position, rank, n: (n - 1) % most + 1 }
}
/** Words in a foe's id that say what it is, so a game's own ids get the right body. */
const WORDS: readonly (readonly [RegExp, Plan])[] = [
  [/^goods-lift/, 'lift'], [/drone|wisp|sprite|moth|ghost|spirit|umbrella|(^|[-.])hat|lantern|lamp|echo|shade|shadow|caller|coat|curtain|cloth|sleeve|towel|strip|kite|paper|veil/, 'floater'], [/wolf|hound|boar|dog|cat|fox|lion|beast|stray|runner|pursuit/, 'beast'],
  [/golem|hulk|guardian|walker|mech|giant|ogre|tree|(^|[-.])ram|trunk|suitcase|clock|pendulum|radio|captain|door|gate|cabinet|weight|shelter|skylight/, 'hulk'], [/beetle|crab|spider|turret|crawler|bug|sprout|scorpion|tank|stair|(^|[-.])rail|rope|wire|chair|bench|table|floor|handle/, 'crawler'],
]
const SOLDIER = /soldier|guard(?!ian)|scout|chorus|voice|raider|knight|archer|mage|trooper|patrol|watch|outrider|rider|mute-soldier/
/** The lost thing a hollowborn is made of, when its id says. */
const VARIANTS: readonly (readonly [RegExp, number])[] = [[/umbrella|suitcase|trunk|wolf|hound|stray/, 0], [/(^|[-.])hat|clock|pendulum|boar/, 1], [/lantern|lamp|radio|lion|turret/, 2]]
const PLANS: readonly Plan[] = ['floater', 'beast', 'hulk', 'crawler']

/** Any foe id: one of the 90, or a game's own rank and file. A court in the id (`hollowborn.nacre`) picks its colour. */
export function foeLook(game: Game, slot: string): FoeLook | BeastLook {
  const parts = foeParts(slot) ?? (/^(hollowborn|mute)/.test(slot) ? null : named(game, slot))
  if (parts) return woman(game, parts, slot)
  const c = chooser('rank/' + slot), court = COURTS.find((x) => slot.includes(x)) ?? c.pick(COURTS), position = slot.includes('inner') ? 'inner' : slot.includes('outer') ? 'outer' : c.pick(POSITIONS), people = PEOPLES[game][`${court}.${position}`]
  const base = shiftHue(people.main, c.next() * 24 - 12, -0.02), size = /boss|guardian|giant/.test(slot) ? 1.45 : /sub-boss|captain|elite/.test(slot) ? 1.2 : /drone/.test(slot) ? 1.3 : 1
  // The Gloaming's own: fallen celestials, their light gone out.
  if (game === 'quest' && /dimmed|fallen/.test(slot)) { const weapon = c.pick(['sword', 'lance', 'staff'] as const); return { kind: 'woman', people: 'dimmed', rank: 'lieutenant', n: 1, weapon, size: 1.02, spec: { weapon, traits: { ears: 'none', tail: 'none', halo: true, wings: 'fairy', mask: true, hair: c.pick(['long', 'bob', 'braid']) }, outfit: { skirt: { long: 0.8, flare: 0.5 }, legs: MAT.cloth2, arms: MAT.cloth2, top: MAT.cloth, boots: 0.8, cape: 0.6 } }, colours: { theme: '#5a5470', accent: '#9a8fb8', skin: '#cfc9d8', hair: '#8f8aa3', glow: '#c9b8f0' } } }
  // Quest's foes are people first: only a beast's own word makes one a beast.
  if ((SOLDIER.test(slot) || (game === 'quest' && !WORDS.some(([w]) => w.test(slot)))) && game !== 'farm') {
    const weapon = people.arms[Math.floor(c.next() * 3)]!
    return { kind: 'woman', people: `${people.key}-soldier`, rank: 'lieutenant', n: 1, weapon, size: 0.98, spec: { weapon, traits: { ears: 'none', tail: 'none', ...people.traits, wings: undefined, mask: true, halo: game === 'cyberpunk', hair: c.pick(['short', 'bob', 'bun']) } as Traits, outfit: { legs: MAT.cloth2, arms: MAT.cloth2, top: MAT.cloth, boots: 0.9, plates: true, skirt: { long: 0.3, flare: 0.4, mat: MAT.cloth2 } } },
      colours: { theme: mix(base, '#6c6a78', 0.34), accent: people.accent, hair: mix(base, '#1c1626', 0.6), glow: people.accent, ...(people.skin ? { skin: people.skin } : {}) } }
  }
  const plan = WORDS.find(([w]) => w.test(slot))?.[1] ?? c.pick(PLANS)
  return { kind: 'creature', people: `${game === 'farm' ? 'hollowborn' : game === 'quest' ? 'wild' : 'machine'}-${plan}`, size, spec: { plan, make: game === 'farm' ? 'hollow' : game === 'quest' ? 'wild' : 'machine', variant: VARIANTS.find(([w]) => w.test(slot))?.[1] ?? hash(slot) % 3 },
    colours: { theme: game === 'farm' ? mix(base, '#5d5a6c', 0.55) : game === 'quest' ? mix(base, '#7a674c', 0.6) : base, accent: people.accent, glow: game === 'farm' ? '#ffd98a' : people.accent } }
}
const PEOPLES_OF = COURTS.flatMap((c) => POSITIONS.map((p) => `${c}.${p}` as const))
const FIVE = [1, 2, 3, 4, 5]
/** The Farm's sixteen kinds of lost thing, by what each does in a fight (uma-farm `packages/rules/battle/kinds.ts`). */
export const FARM_KINDS = ['blocker', 'relay', 'tempo', 'flanker', 'sapper', 'drainer', 'mender', 'slower', 'swinger', 'pair', 'marker', 'breaker', 'sweeper', 'dimmer', 'stalker', 'leech'] as const
/**
 * Every foe each game asks a picture for besides the 90, by the ids its fight uses (`test/fixtures/<game>-foes.json` says where
 * each comes from):
 * - the Farm: a lost thing as `hollowborn-<kind>` or `hollowborn-<thing>`, and a coven woman with no slot as `<element>-coven-<rank>`;
 * - Quest: a soldier as `soldier-<n>.<court>.<position>`, and the Dimmed as `dimmed-<n>`. Its leads are the 90;
 * - Cyberpunk: the rank and file of each people as `chorus.<court>.<position>`, their lead voice as `voice.<court>.<position>`,
 *   and the machines: `mute-walker`, `mute-turret`, `mute-gate`, `goods-lift`.
 */
export const RANK_AND_FILE: Readonly<Record<Game, readonly string[]>> = {
  farm: [...['umbrella', 'suitcase', 'clock', ...FARM_KINDS].map((k) => `hollowborn-${k}`), ...Object.values(FARM).flatMap((p) => ['lieutenant', 'herald', 'queen'].map((r) => `${p.key}-coven-${r}`))],
  quest: [...PEOPLES_OF.flatMap((k) => FIVE.map((n) => `soldier-${n}.${k}`)), ...FIVE.map((n) => `dimmed-${n}`)],
  cyberpunk: [...PEOPLES_OF.flatMap((k) => [`chorus.${k}`, `voice.${k}`]), 'mute-walker', 'mute-turret', 'mute-gate', 'goods-lift'],
}
/** Every foe id each game fights: the 90, then its own rank and file. Each has a stand-in in every pose. */
export const FOES: Readonly<Record<Game, readonly string[]>> = { farm: [...FOE_SLOTS, ...RANK_AND_FILE.farm], quest: [...FOE_SLOTS, ...RANK_AND_FILE.quest], cyberpunk: [...FOE_SLOTS, ...RANK_AND_FILE.cyberpunk] }
