import type { Game, HeroineId } from '@luismlorenzana/uma-engine'
import { pick, roll } from './dice.js'
import type { Cast } from './cast.js'

/** Things you come across. Each game names its own in its words. */
export const GIFTS: Readonly<Record<Game, readonly string[]>> = {
  farm: ['brass-tap', 'ridiculous-hat', 'somebodys-jam', 'duck-whistle', 'half-a-map', 'small-trophy', 'odd-buttons', 'sea-postcard'],
  quest: ['signed-boot', 'turnip-face', 'goose-whistle', 'palace-spoon', 'wrong-map', 'sung-horseshoe', 'arrow-hat', 'royal-jam'],
  cyberpunk: ['real-lemon', 'paper-map', 'one-song', 'purple-paint', 'admirals-button', 'blank-postcard', 'weather-radio', 'handled-cup'],
}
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
