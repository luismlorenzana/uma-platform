// @luismlorenzana/uma-kit/places: getting into a game and keeping it current. Every word comes from props, with English
// defaults.
export { BootGates, BOOT_WORDS, Splash, type BootGatesProps, type BootWords, type GateAuth } from './BootGates.js'
export { INITIAL_GATES, nextGate, type Gate, type GateState } from './gates.js'
export { UpdateNotice, UPDATE_WORDS, useAppUpdate, type UpdateWords } from './UpdateNotice.js'
export {
  appUpdateLifecycle, criticalAction, UpdateLifecycle, watchAppUpdates, type RegisterSW, type UpdateSnapshot, type UpdateSource, type UpdateStatus,
} from './update-lifecycle.js'
