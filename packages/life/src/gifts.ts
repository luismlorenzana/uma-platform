import type { Game, HeroineId } from '@luismlorenzana/uma-engine'
import { pick, roll } from './dice.js'
import type { Cast } from './cast.js'

/** Things you come across. Each game names its own in its words. */
export const GIFTS: Readonly<Record<Game, readonly string[]>> = {
  farm: ['brass-tap', 'ridiculous-hat', 'somebodys-jam', 'duck-whistle', 'half-a-map', 'small-trophy', 'odd-buttons', 'sea-postcard'],
  quest: ['signed-boot', 'turnip-face', 'goose-whistle', 'palace-spoon', 'wrong-map', 'sung-horseshoe', 'arrow-hat', 'royal-jam'],
  cyberpunk: ['real-lemon', 'paper-map', 'one-song', 'purple-paint', 'admirals-button', 'blank-postcard', 'weather-radio', 'handled-cup'],
}
/**
 * What you carry, by id (docs/ecosystem/pillars.md, B1, B3, B4). What you come across is a plain id from {@link GIFTS}. What
 * you make or buy says what it is in its id: `ring/<name>` is a ring, `jewellery/<name>` a piece of jewellery, and `crafted/`
 * before either, or before a plain name, marks it made at a bench. Build one with {@link itemId} and read one with {@link itemOf}.
 */
export type ItemKind = 'gift' | 'ring' | 'jewellery'
export interface Item { id: string; name: string; kind: ItemKind; crafted: boolean }
const CRAFTED = 'crafted/'
export function itemOf(id: string): Item {
  const crafted = id.startsWith(CRAFTED), rest = crafted ? id.slice(CRAFTED.length) : id
  const kind: ItemKind = rest.startsWith('ring/') ? 'ring' : rest.startsWith('jewellery/') ? 'jewellery' : 'gift'
  return { id, name: kind === 'gift' ? rest : rest.slice(kind.length + 1), kind, crafted }
}
export const itemId = (name: string, { kind = 'gift', crafted = false }: { kind?: ItemKind; crafted?: boolean } = {}): string =>
  `${crafted ? CRAFTED : ''}${kind === 'gift' ? '' : `${kind}/`}${name}`
/** Something you came across. Only these fill your pockets: what you made or bought never does. */
export const isFind = (id: string): boolean => { const item = itemOf(id); return item.kind === 'gift' && !item.crafted }
export const findsIn = (pocket: readonly string[]): string[] => pocket.filter(isFind)
export const ringsIn = (pocket: readonly string[]): string[] => pocket.filter((id) => itemOf(id).kind === 'ring')
/** B4: the jewellery you've given her, oldest first. Her scenes with an alternate splash play it while she has any. */
export const jewelleryOf = (state: { keepsakes: readonly { gift: string; to: HeroineId }[] }, heroine: HeroineId): string[] =>
  state.keepsakes.flatMap((k) => (k.to === heroine && itemOf(k.gift).kind === 'jewellery' ? [k.gift] : []))

/** The one thing she's been after, the same all through a save. */
export const wishOf = (game: Game, seed: number, heroine: HeroineId): string => pick(GIFTS[game], seed, heroine, 'wish')

interface Finder { seed: number; day: number; part: string; cast: Cast; bonds: Readonly<Record<HeroineId, { tier: unknown }>>; pocket: readonly string[]; keepsakes: readonly { gift: string; to: HeroineId }[] }
/** What you came across, if you did: more often than not, something that somebody you know has mentioned. */
export function findOn(state: Finder, game: Game, where: string, chance: number): string | undefined {
  const { seed, day, part } = state
  if (roll(seed, day, part, where, 'find') >= chance) return undefined
  const wanted = Object.keys(state.bonds).filter((id) => state.bonds[id]!.tier && state.cast[id]).map((id) => ({ id, gift: wishOf(game, seed, id) })).filter(({ id, gift }) => !state.pocket.includes(gift) && !state.keepsakes.some((k) => k.to === id && k.gift === gift))
  const list = wanted.length && roll(seed, day, part, where, 'whose') < 0.65 ? wanted.map((w) => w.gift) : GIFTS[game].filter((g) => !state.pocket.includes(g))
  return list.length ? pick(list, seed, day, part, where, 'what') : undefined
}
