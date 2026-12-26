import { refuse, type Module } from '@luismlorenzana/uma-engine'

/** The battle's slice of a save. The spec page says what belongs in it. */
export interface RpgState { fought: number; won: number }
export type RpgCommand = { type: 'rpg/fought'; won: boolean }

/** The battle's rules, plugged into the save every game shares. This is where the game's own battle goes. */
export const rpg: Module<RpgState, RpgCommand> = {
  id: 'rpg',
  version: 1,
  start: () => ({ fought: 0, won: 0 }),
  apply: (state, command) => (command.type === 'rpg/fought' ? { state: { fought: state.fought + 1, won: state.won + (command.won ? 1 : 0) } } : refuse('Not something you can do here.')),
}
