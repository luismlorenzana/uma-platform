import type { ComponentType } from 'react'
import type { ArtLayer } from '../art.js'
import type { BattleReport } from '../battle.js'
import type { HeroineId } from '../ids.js'
import type { Module } from '../rules.js'

type Load<P = object> = () => Promise<{ default: ComponentType<P> }>

export interface NextScreen {
  /** `rpg` opens at `/next/rpg` and owns everything below it. */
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

/** What a track adds to the game. A game's RPG exports one as the default of `apps/web/src/rpg/next.tsx`. */
export interface Extension {
  id: string
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- each module types its own state and commands
  module?: Module<any, any>
  screens?: NextScreen[]
  heroineTabs?: HeroineTab[]
  /** Plays a scene's `battle` step. */
  battle?: { load: Load<StoryBattleProps> }
  /** Pictures drawn in code, asked before the shell's plain card. */
  art?: ArtLayer[]
}
