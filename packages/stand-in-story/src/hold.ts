import type { Hold } from './contracts.ts'

/** Heroines this road isn't served to. A stand-in flirts from her first scene and every date ends in a night, and these ten
 *  are drawn as girls in the games they come from: the ones W122 kept as friends and UC37 made routes. They get their
 *  openings, which carry no romance, and nothing after. README, "Who gets the road", says what would replace it. */
export const HOLD: Hold = {
  heroines: [
    'hi3-cosmic-expression', 'pc-105901', 'pc-100201', 'gbf-kaguya', 'pc-106401',
    'pc-106101', 'pc-104401', 'pc-107001', 'pc-106001', 'gbf-djeeta',
  ],
  serves: ['opening-1', 'opening-2', 'gathering', 'battle/*'],
  why: 'Drawn as a girl in her source games, so the stand-in romance is not for her.',
}

export const isHeld = (heroine: string, piece: string, hold: Hold = HOLD): boolean =>
  hold.heroines.includes(heroine) && !hold.serves.some((name) => name === piece || (name.endsWith('/*') && piece.startsWith(name.slice(0, -1))))
