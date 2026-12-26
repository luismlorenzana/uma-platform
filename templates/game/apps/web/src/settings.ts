// This game's own words, and the parts it's made of.
import type { Extension, GameWords } from '@luismlorenzana/uma-engine/react'
import { lifeExtension } from '@luismlorenzana/uma-life/react'

export const GAME = '__GAME__'

/** Placeholders, until the game's own packet writes them. */
export const WORDS: GameWords = {
  title: '__TITLE__',
  tagline: '',
  office: '',
  askName: 'What should everybody call you?',
  askHeroine: 'Who do you want to see?',
  begin: 'New game',
  tiers: { met: 'You two have met', friend: 'Friends', trusted: 'She trusts you', dating: 'You’re together', 'true-love': 'You promised' },
}

// The battle adds itself with `battle/extension.tsx`. Nothing here changes for it.
const battle = import.meta.glob<{ default: Extension }>('./battle/extension.tsx', { eager: true })

/** Pictures drawn by code for whatever has no approved art yet, loaded once the game is open. */
const standIns: Extension = {
  id: 'stand-ins',
  layers: async (about) => {
    const [{ createStandIns }, { sketchLayer }] = await Promise.all([import('@luismlorenzana/uma-stand-in-art'), import('@luismlorenzana/uma-engine/sample')])
    // Whoever the library restricts is drawn as a friend and never more.
    const known = (id: string) => { const main = about.person(id)?.colour; return { ...(main && { theme: { main } }), courtshipRestricted: about.restrictsCourtship(id) } }
    return { art: [createStandIns({ game: GAME, known, backdrop: false }), sketchLayer(GAME)] }
  },
}

/** In order: the first that has a picture or a screen gives it. */
export const EXTENSIONS: readonly Extension[] = [lifeExtension, ...Object.values(battle).map((file) => file.default), standIns]
