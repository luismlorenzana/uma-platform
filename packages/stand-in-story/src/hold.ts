import type { Hold } from './contracts.ts'

/** Current content eligibility for the stand-in courtship route. The opening and battle pieces remain available.
 *  The canon defines the standard for the authored portrayal (UC10, UC68). */
export const HOLD: Hold = {
  heroines: [
    'hi3-cosmic-expression', 'pc-105901', 'pc-100201', 'gbf-kaguya', 'pc-106401',
    'pc-106101', 'pc-104401', 'pc-107001', 'pc-106001', 'gbf-djeeta',
  ],
  serves: ['opening-1', 'opening-2', 'gathering', 'battle/*'],
  why: 'This scene is unavailable for the current character portrayal.',
}

export const isHeld = (heroine: string, piece: string, hold: Hold = HOLD): boolean =>
  hold.heroines.includes(heroine) && !hold.serves.some((name) => name === piece || (name.endsWith('/*') && piece.startsWith(name.slice(0, -1))))
