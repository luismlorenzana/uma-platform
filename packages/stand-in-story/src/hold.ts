import type { Hold } from './contracts.ts'

/** The ten Heroines with no romance in the new editions (UC68): they're drawn as girls in the games they come from. This is
 *  the one list. The engine, Life and the art read it from the pack. From the road anyone can play they get their openings and
 *  battle lines, which carry no romance; after those they have the friendship road, `roads/<game>/friends`. */
export const HOLD: Hold = {
  heroines: [
    'hi3-cosmic-expression', 'pc-105901', 'pc-100201', 'gbf-kaguya', 'pc-106401',
    'pc-106101', 'pc-104401', 'pc-107001', 'pc-106001', 'gbf-djeeta',
  ],
  serves: ['opening-1', 'opening-2', 'gathering', 'battle/*'],
  why: 'Drawn as a girl in her source games, so she is a friend and never more (UC68).',
}

/** Whether her road is the friendship road. */
export const isFriend = (heroine: string, hold: Hold = HOLD): boolean => hold.heroines.includes(heroine)
export const isHeld = (heroine: string, piece: string, hold: Hold = HOLD): boolean =>
  isFriend(heroine, hold) && !hold.serves.some((name) => name === piece || (name.endsWith('/*') && piece.startsWith(name.slice(0, -1))))
