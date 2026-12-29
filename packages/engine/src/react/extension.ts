import type { ComponentType } from 'react'
import type { ArtLayer, Look } from '../art.js'
import type { BattleReport } from '../battle.js'
import type { CastId, Game, HeroineId, PlaceId } from '../ids.js'
import type { Library } from '../content.js'
import type { Module } from '../rules.js'
import type { Person, Place, Tier } from '../scene.js'
import type { Played } from '../story.js'
import type { SoundLayer } from './audio.js'

/** Where a place sits in the menu. The shell adds the Journal, Settings and the way back to the title. */
export type MenuPlace = 'heroines' | 'calendar' | 'map' | 'record' | 'more'
export interface MenuEntry {
  at: MenuPlace
  /** One word for all three games, or each game's own. */
  title: string | Readonly<Record<Game, string>>
  path: string
}

type Load<P = object> = () => Promise<{ default: ComponentType<P> }>

export interface GameScreen {
  /** `rpg` opens at `/rpg` and owns everything below it. */
  path: string
  title: string
  load: Load
  /** Shown in the menu, after the places it always has. Off for screens reached some other way. */
  menu?: boolean
  /** This is the main screen: where a scene, a battle or Continue comes back to. The shell draws the day and the menu's button on it. */
  home?: true
  /** The main screen says what day it is in its own way, so the shell only adds the menu's button. */
  ownDay?: true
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
}

/** What a track adds to the game. A game's battle exports one as the default of `apps/web/src/battle/extension.tsx`. */
export interface Extension {
  id: string
  /**
   * Its rules: a module, or how to load one, `() => import('@farm/rules/battle').then((m) => m.rpg)`. Loaded, they stay out of the
   * first load. The save isn't opened until every module's here, and never without one.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- each module types its own state and commands
  module?: Module<any, any> | (() => Promise<Module<any, any>>)
  /** Reads what its rules need from the pack, such as the calendar. Nothing plays until it's done. */
  ready?: (library: Library) => Promise<void>
  screens?: GameScreen[]
  /** Places inside its screens that belong in the menu, such as everyone's page or the calendar. */
  menu?: MenuEntry[]
  heroineTabs?: HeroineTab[]
  /**
   * Plays a scene's `battle` step. `fights` says which of the game's own fights a story's word means, such as
   * `{ opening: 'last-lift' }`; a word that isn't there is passed on as it is. The report may use either name.
   */
  battle?: { load: Load<StoryBattleProps>; fights?: Readonly<Record<string, string>> }
  /** Shows a new tier, in place of the shell's own card. */
  earned?: { load: Load<EarnedProps> }
  /** Pictures drawn in code, asked before the shell's plain card. */
  /** The look a person wears without a scene direction. The track owns its calendar and date rules. */
  wardrobe?: (state: unknown, subject: string) => Look | undefined
  art?: ArtLayer[]
  /**
   * The same, and sounds, from code that's only loaded when the game opens:
   * `layers: async (about) => { const { … } = await import('…'); return { art: [...], sounds: [...] } }`
   */
  layers?: (about: About) => Promise<{ art?: ArtLayer[]; sounds?: SoundLayer[] }>
}
