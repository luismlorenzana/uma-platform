import type { Hold } from './contracts.ts'

/** Current content eligibility for authored portrayals (UC10, UC68). The engine, Life and art read it from the pack.
 *  Openings and battles are shared. Where courtship is unavailable, `roads/<game>/friends` supplies the complete bond route. */
export const HOLD: Hold = {
  heroines: [
    'hi3-cosmic-expression', 'pc-105901', 'pc-100201', 'gbf-kaguya', 'pc-106401',
    'pc-106101', 'pc-104401', 'pc-107001', 'pc-106001', 'gbf-djeeta',
  ],
  serves: ['opening-1', 'opening-2', 'gathering', 'battle/*'],
  why: 'The current character portrayal uses the friendship route.',
}

/** Whether her road is the friendship road. */
export const isFriend = (heroine: string, hold: Hold = HOLD): boolean => hold.heroines.includes(heroine)
export const isHeld = (heroine: string, piece: string, hold: Hold = HOLD): boolean =>
  isFriend(heroine, hold) && !hold.serves.some((name) => name === piece || (name.endsWith('/*') && piece.startsWith(name.slice(0, -1))))
