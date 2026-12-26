import type { ComponentType } from 'react'
import type { ArtLayer } from '../art.js'
import type { BattleReport } from '../battle.js'
import type { CastId, Game, HeroineId, PlaceId } from '../ids.js'
import type { Module } from '../rules.js'
import type { Person, Place, Tier } from '../scene.js'
import type { Played } from '../story.js'
import type { SoundLayer } from './audio.js'

type Load<P = object> = () => Promise<{ default: ComponentType<P> }>

export interface GameScreen {
  /** `rpg` opens at `/rpg` and owns everything below it. */
  path: string
  title: string
  load: Load
  /** Shown as a place to go from the main screen. Off for screens reached some other way. */
  menu?: boolean
  /** This is the main screen: where a scene, a battle or Continue comes back to. The Life track's. */
  home?: true
  /** Draws its own frame, such as uma-stage's `TurnedStage`. Otherwise it's drawn in the shell's. */
  ownFrame?: true
}
export interface HeroineTab { id: string; title: string; load: Load<{ heroine: HeroineId }> }

export interface StoryBattleProps { encounter: string; heroine?: HeroineId; onDone: (report: BattleReport) => void }

/** The moment a scene brings the two of you closer. Call `onDone` when the player has seen it. */
export interface EarnedProps { heroine: HeroineId; tier: Tier; played: Played; onDone: () => void }

/** What a layer may ask about who and what it draws. Asked as it draws, not before. */
export interface About {
  game: Game
  /** False while sound is switched off, so there's no need to load any. */
  hasSound: boolean
  person: (id: CastId) => Person | undefined
  place: (id: PlaceId) => Place | undefined
  /** Draw her as a friend and never more: no courting pictures, nothing for the bedroom or the beach. */
  restrictsCourtship: (id: HeroineId) => boolean
}

/** What a track adds to the game. A game's battle exports one as the default of `apps/web/src/battle/extension.tsx`. */
export interface Extension {
  id: string
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- each module types its own state and commands
  module?: Module<any, any>
  screens?: GameScreen[]
  heroineTabs?: HeroineTab[]
  /**
   * Plays a scene's `battle` step. `fights` says which of the game's own fights a story's word means, such as
   * `{ opening: 'last-lift' }`; a word that isn't there is passed on as it is. The report may use either name.
   */
  battle?: { load: Load<StoryBattleProps>; fights?: Readonly<Record<string, string>> }
  /** Shows a new tier, in place of the shell's own card. */
  earned?: { load: Load<EarnedProps> }
  /** Pictures drawn in code, asked before the shell's plain card. */
  art?: ArtLayer[]
  /**
   * The same, and sounds, from code that's only loaded when the game opens:
   * `layers: async (about) => { const { … } = await import('…'); return { art: [...], sounds: [...] } }`
   */
  layers?: (about: About) => Promise<{ art?: ArtLayer[]; sounds?: SoundLayer[] }>
}
