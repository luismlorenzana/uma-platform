// Nothing is worn at a Cyberpunk throat: there, a band at the neck is a Collar, which the occupation puts on people.
// The outfit slots, dressed for each game: the shared looks (docs/ecosystem/art-authoring.md), three wardrobes.
import type { Game, Look } from '../ids.js'
import { MAT, type Outfit, type Traits } from './body.js'

const bare = MAT.skin, main = MAT.cloth, dark = MAT.cloth2, trim = MAT.trim
const casual: Outfit = { skirt: { long: 0.44, flare: 0.55 }, legs: dark, arms: bare, top: main, boots: 0.6 }

export interface Dressed { readonly outfit: Outfit; readonly wings?: Traits['wings'] }
export function dress(game: Game, look: Look): Dressed {
  switch (look) {
    case 'spring': return { outfit: game === 'cyberpunk' ? { legs: dark, arms: main, top: main, boots: 0.7, coat: 0.34 } : game === 'quest' ? { skirt: { long: 0.4, flare: 0.6 }, legs: bare, arms: bare, top: main, boots: 0.75, cape: 0.42 } : { ...casual, bow: true } }
    case 'summer': return { outfit: { skirt: { long: 0.52, flare: 0.8 }, legs: bare, arms: bare, top: main, boots: 0.1, ...(game === 'cyberpunk' ? {} : { hat: 'sun' as const }) } }
    case 'fall': return { outfit: { skirt: { long: 0.62, flare: 0.5, mat: dark }, legs: dark, arms: main, top: main, boots: 0.8, scarf: game !== 'cyberpunk' } }
    case 'winter': return { outfit: { skirt: { long: 0.72, flare: 0.3 }, legs: dark, arms: main, top: main, boots: 0.85, scarf: game !== 'cyberpunk', hat: 'knit', bulk: 0.08 } }
    case 'pajamas': return { outfit: { legs: main, arms: main, top: main, boots: 0, bulk: 0.08 } }
    case 'swimwear': return { outfit: { skirt: { long: 0.5, flare: 0.35, mat: trim }, legs: bare, arms: bare, top: main, boots: 0 } }
    case 'workwear': return { outfit: game === 'cyberpunk' ? { legs: main, arms: dark, top: main, boots: 0.7, apron: false } : game === 'quest' ? { legs: dark, arms: main, top: main, boots: 0.8, hat: 'hard', apron: true } : { legs: main, arms: dark, top: main, boots: 0.75, hat: 'sun', apron: true } }
    case 'day-out': return { outfit: game === 'cyberpunk'
      ? { legs: dark, arms: main, top: trim, boots: 0.65, coat: 0.18 }
      : { skirt: { long: 0.56, flare: 0.75 }, legs: bare, arms: bare, top: trim, boots: 0.28, bow: true } }
    case 'night-out': return { outfit: game === 'cyberpunk'
      ? { legs: dark, arms: trim, top: dark, boots: 1, coat: 0.52 }
      : { skirt: { long: 1, flare: 0.76 }, legs: dark, arms: main, top: dark, boots: 0.28 } }
    case 'outing': return { outfit: game === 'cyberpunk' ? { legs: dark, arms: dark, top: dark, boots: 0.95, coat: 0.16 } : { skirt: { long: 0.98, flare: game === 'quest' ? 0.75 : 0.6 }, legs: bare, arms: game === 'quest' ? trim : bare, top: main, boots: 0.1, bow: game === 'farm' } }
    case 'combat': return { outfit: game === 'farm' ? { skirt: { long: 0.34, flare: 1.15 }, legs: dark, arms: trim, top: main, boots: 0.95, bow: true } : game === 'quest' ? { skirt: { long: 0.4, flare: 0.6, mat: dark }, legs: MAT.metal, arms: dark, top: main, boots: 0.95, plates: true, cape: 0.72 } : { legs: main, arms: main, top: main, boots: 1, plates: true, visor: true, bulk: 0.16 } }
    case 'awakened': return { outfit: game === 'farm' ? { skirt: { long: 0.46, flare: 1.25 }, legs: dark, arms: trim, top: main, boots: 1, bow: true, cape: 0.5 } : game === 'quest' ? { skirt: { long: 0.5, flare: 0.7, mat: dark }, legs: MAT.metal, arms: MAT.metal, top: main, boots: 1, plates: true } : { legs: main, arms: main, top: main, boots: 1, plates: true, visor: true, bulk: 0.2, coat: 0.5 }, wings: game === 'farm' ? 'fairy' : game === 'quest' ? 'dragon' : 'bat' }
    case 'wedding': return { outfit: { skirt: { long: 1.02, flare: 1 }, legs: bare, arms: bare, top: main, boots: 0.1, veil: true } }
    case 'pilot': return { outfit: { legs: main, arms: main, top: main, boots: 0.8, scarf: game !== 'cyberpunk', visor: game === 'cyberpunk' } }
  }
}
