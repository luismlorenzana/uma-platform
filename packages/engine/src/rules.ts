import type { BattleReport, BondView } from './battle.js'
import type { Game, HeroineId, PieceId, Source } from './ids.js'
import type { Player } from './player.js'
import type { Earned } from './scene.js'

/** Everything that changes a save is a command: `<module>/<what>`. */
export interface Command { type: string }

/** A command the rules won't take. Nothing changes, and `message` can be shown to the player. */
export class Refusal extends Error {
  constructor(message: string, readonly code = 'refused') {
    super(message)
    this.name = 'Refusal'
  }
}
/** Ends a rule with a reason in plain words: `if (!free) refuse('Tonight is already taken.')`. */
export function refuse(message: string, code?: string): never {
  throw new Refusal(message, code)
}

/** What happened, for the other modules. Declare this interface again to add your own. */
export interface GameEvents {
  /**
   * A scene ended. `earned` is what its reached `earn` steps gave. `again` means it has given all of this before, so a
   * "not yet" that becomes a yes another day still counts.
   */
  'story/done': { scene: PieceId; heroine?: HeroineId; source: Source; earned: Earned[]; again: boolean }
  /** A battle ended. Life turns `moments` into talk; no battle writes a bond. */
  'battle/done': { report: BattleReport }
}
export type GameEvent = { [K in keyof GameEvents]: { type: K } & GameEvents[K] }[keyof GameEvents]

/** The only things a rule may know besides its own state. No clock, no storage, no screen. */
export interface World {
  game: Game
  player: Player
  /** When the command was made, in ms. The same again on a replay. */
  at: number
  /** This command's number in the save. */
  seq: number
  /** Seeded by the save and this command: the same rolls on every replay. */
  random(label?: string): () => number
  /** Another module's state, read only. Undefined when the game hasn't got that module. */
  read<T>(module: string): T | undefined
  /** Her bond with the player, as a battle may see it. Whoever isn't known yet is at her base. */
  bond(heroine: HeroineId): BondView
}

/** A rule's answer: the next state, and what the other modules should hear. */
export interface Applied<S> { state: S; events?: GameEvent[] }

/** One slice of the game and its rules. Pure: the same state and command always give the same answer. */
export interface Module<S = unknown, C extends Command = Command> {
  /** Its slice's name and its commands' first word: `story`, `life`, `rpg`. */
  id: string
  /** Raise it by one when a stored slice needs changing, and say how in `upgrade`. */
  version: number
  start(world: World): S
  /** The next state, or {@link refuse}. */
  apply(state: S, command: C, world: World): Applied<S>
  /** Something another module did. Can't refuse. */
  hear?(state: S, event: GameEvent, world: World): S
  /**
   * A stored slice, from version `from` to the one after it and no further. A save three versions behind goes through three
   * of these, so a new version only ever adds a step, and never touches the ones before it.
   */
  upgrade?(state: unknown, from: number): unknown
  /** Two commands in a row that one can stand for, such as moving on a line. Null keeps both. */
  squash?(last: C, next: C): C | null
  /** Her bond, from whichever module keeps bonds: Life. Everybody else asks `world.bond(her)`. */
  bond?(state: S, heroine: HeroineId): BondView
  /** A few words for the save's card, such as `Spring 12`. Shown on Continue, and when two devices differ. */
  tell?(state: S): string | undefined
}
