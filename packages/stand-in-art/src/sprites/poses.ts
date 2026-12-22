// Every action of the sprite format (docs/sprites/format.md §7), posed for the stand-in figure, with the format's frame
// counts, times and events. Three more a battle needs: `broken` (a shield broken, a rig down, Dazzled), `kneel` (out of
// the fight, never dead) and `rise`.
import { between, planted, pose, STAND, type Pose, type PoseEdit } from './body.js'

export type View = 'battle' | 'front' | 'back' | 'left' | 'right'
export interface PosedFrame { readonly pose: Pose; readonly ms: number | null; readonly hold: 'front' | 'back' | 'none'; readonly air?: boolean; readonly view: View; readonly cast?: boolean; readonly shut?: boolean }
export interface PosedAction { readonly loop: boolean; readonly events: { impact?: number; release?: number; hold?: [number, number]; repeat?: [number, number] }; readonly frames: readonly PosedFrame[]; readonly locked: boolean }

const f = (p: Pose, ms: number | null, hold: PosedFrame['hold'] = 'front', extra: Partial<PosedFrame> = {}): PosedFrame => ({ pose: p, ms, hold, view: 'battle', ...extra })

const step = (p: Pose, near: number, far: number): Pose => planted(p, near, far, 6)
/** The fight stance: weight low, the near hand ready with the weapon, the far hand open. */
const READY = planted(pose({ lean: 5, spine: 4, head: -5, y: -4, nearArm: { swing: 16, out: 16, bend: 62 }, farArm: { swing: 28, out: 18, bend: 58 }, tail: 32, grip: 70 }), 11, -13, 6)
const breathe = (p: Pose, t: number): Pose => step(pose({ y: p.y - t * 1.1, spine: p.spine + t * 1.6, tail: p.tail - t * 5, nearArm: { swing: p.nearArm.swing - t * 3 }, farArm: { swing: p.farArm.swing - t * 3 }, sway: p.sway + t * 1.5 }, p), 11, -13)

/** One step of a walk or a run at a phase from 0 to 1. */
export function gait(phase: number, run: boolean, armed: boolean): Pose {
  const a = phase * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), reach = run ? 42 : 27, k = run ? 1 : 0.5
  const leg = (sin: number, cos: number) => ({ swing: sin * reach + (run ? 6 : 0), out: 2, bend: 5 + Math.max(0, cos) * (run ? 86 : 44) + (run ? 10 : 0), twist: 0 })
  return pose({
    y: Math.abs(c) * (run ? 3.2 : 1.6) - (run ? 2.4 : 1.2), lean: run ? 13 : 3, spine: run ? 5 : 1, head: run ? -12 : -2, spineTurn: s * (run ? 12 : 7), tip: s * 1.5,
    nearLeg: leg(s, c), farLeg: leg(-s, -c),
    nearArm: armed && !run ? { swing: -s * 12 + 4, out: 12, bend: 26 } : { swing: -s * reach * (run ? 1 : 0.8), out: 9, bend: run ? 78 : 18 + Math.max(0, -s) * 14 },
    farArm: { swing: s * reach * (run ? 1 : 0.8), out: 9, bend: run ? 78 : 18 + Math.max(0, s) * 14 }, flat: 0.45,
    tail: run ? 62 : 36, sway: (run ? 26 : 8) + s * 3 * k, grip: run ? 40 : 60,
  })
}
const cycle = (run: boolean, view: View): PosedAction => ({
  loop: true, events: {}, locked: view === 'battle',
  frames: Array.from({ length: 6 }, (_, i) => f(gait(i / 6 + 0.04, run, false), run ? 75 : 110, 'back', { view, air: run && i % 3 === 1 })),
})
const once = (frames: PosedFrame[], events: PosedAction['events'] = {}, locked = false): PosedAction => ({ loop: false, events, frames, locked })
const loop = (frames: PosedFrame[], events: PosedAction['events'] = {}, locked = false): PosedAction => ({ loop: true, events, frames, locked })
const front = (p: Pose, ms: number, extra: Partial<PosedFrame> = {}): PosedFrame => f(p, ms, 'none', { view: 'front', ...extra })

const EASY = planted(pose({ lean: 1, y: -0.6, nearArm: { swing: 3, out: 13, bend: 14 }, farArm: { swing: 3, out: 13, bend: 14 } }), 2.5, -2.5, 4)
const from = (p: Pose, e: PoseEdit): Pose => pose(e, p)

// The swing: wind up behind her, cut through, follow, settle.
const WIND = step(from(READY, { spineTurn: 30, turn: 6, lean: -5, y: -5, nearArm: { swing: 158, out: 14, bend: 66 }, farArm: { swing: 52, out: 14, bend: 44 }, grip: 74, tail: 44, sway: -6 }), 7, -17)
const CUT = step(from(READY, { spineTurn: -26, turn: -10, lean: 16, y: -9, nearArm: { swing: 78, out: 8, bend: 8 }, farArm: { swing: -34, out: 28, bend: 34 }, grip: 26, tail: 58, sway: 22, head: -12 }), 24, -22)
const THROUGH = step(from(CUT, { spineTurn: -40, lean: 21, y: -11, nearArm: { swing: 38, out: 4, bend: 10, twist: 16 }, grip: 20, sway: 12, tail: 46 }), 24, -22)
// The thrust: draw back, drive through.
const DRAW = step(from(READY, { spineTurn: 28, lean: -4, y: -6, nearArm: { swing: -18, out: 12, bend: 100 }, farArm: { swing: 72, out: 8, bend: 16 }, grip: 88, sway: -4 }), 9, -18)
const DRIVE = step(from(READY, { spineTurn: -30, lean: 18, y: -11, nearArm: { swing: 78, out: 4, bend: 4 }, farArm: { swing: -44, out: 20, bend: 30 }, grip: 10, tail: 62, sway: 24, head: -14 }), 27, -24)
// The shot: raise, hold on the line, loose.
const NOCK = from(READY, { spineTurn: -10, lean: -2, nearArm: { swing: 84, out: 6, bend: 6 }, farArm: { swing: 78, out: -6, bend: 48 }, grip: 84 })
const FULL = from(NOCK, { spineTurn: -24, lean: -4, farArm: { swing: 86, out: 20, bend: 128 }, sway: -2 })
const LOOSE = from(FULL, { spineTurn: -18, farArm: { swing: 40, out: 46, bend: 60 }, lean: -6, sway: 10, tail: 46 })
// The cast: gather low, lift, open.
const GATHER = step(from(READY, { lean: 9, spine: 7, head: 2, y: -8, nearArm: { swing: 44, out: 2, bend: 66 }, farArm: { swing: 44, out: 2, bend: 66 }, grip: 100, sway: 3 }), 11, -13)
const LIFTED = step(from(READY, { lean: -4, spine: -6, head: -8, y: -1.5, nearArm: { swing: 124, out: 26, bend: 26 }, farArm: { swing: 104, out: 26, bend: 30 }, grip: 62, tail: 50, sway: 14 }), 6, -7)
const OPEN = step(from(READY, { lean: 13, spine: 6, head: -10, y: -7, nearArm: { swing: 84, out: 8, bend: 4 }, farArm: { swing: 74, out: 34, bend: 10 }, grip: 20, tail: 60, sway: 24 }), 20, -19)
const GUARD = step(from(READY, { lean: 2, spine: 8, head: 2, y: -10, nearArm: { swing: 62, out: -8, bend: 88, twist: 14 }, farArm: { swing: 58, out: 0, bend: 92 }, grip: 120, tail: 18 }), 14, -17)
const REEL = step(from(READY, { lean: -14, spine: -11, spineTip: 6, head: 14, y: -5, nearArm: { swing: -20, out: 34, bend: 40 }, farArm: { swing: 46, out: 30, bend: 60 }, tail: 60, sway: -14, grip: 40 }), 12, -9)
/** Down on one knee, held up by the weapon hand: broken, dazed, but not beaten. */
const KNEEL = from(READY, { lean: 12, spine: 8, head: 3, y: -23.6, flat: 0.2, nearArm: { swing: 42, out: 10, bend: 22 }, farArm: { swing: 34, out: 6, bend: 66 }, nearLeg: { swing: 78, out: 8, bend: 86 }, farLeg: { swing: 2, out: 6, bend: 96 }, tail: 6, grip: -34 })
/** Sitting back on her heels, head bowed: out of the fight. */
const REST = from(KNEEL, { lean: 5, spine: 14, head: 18, y: -36, flat: 0, nearArm: { swing: 30, out: 4, bend: 26 }, farArm: { swing: 30, out: 4, bend: 26 }, nearLeg: { swing: 72, out: 8, bend: 158 }, farLeg: { swing: 72, out: 8, bend: 158 }, tail: -8 })
const FOLD = step(from(REEL, { y: -17, lean: 10, spine: 12, head: 14, sway: 4 }), 6, -8)
const LIE = from(STAND, { fall: 86, y: 5.4, z: 48, spine: 4, headTip: 14, head: 4, nearArm: { swing: 20, out: 34, bend: 70 }, farArm: { swing: 4, out: 26, bend: 30 }, nearLeg: { swing: 30, out: 4, bend: 52 }, farLeg: { swing: 6, out: 4, bend: 12 }, tail: -30 })
const CHEER = planted(from(STAND, { y: -0.6, spine: -7, head: -6, headTip: -6, turn: 34, nearArm: { swing: 168, out: 18, bend: 8 }, farArm: { swing: 6, out: 44, bend: 92, twist: 74 }, tail: 60, sway: 8, grip: 4 }), 1, -3, 5)
const SPIN = step(from(READY, { turn: 24, y: -8, spineTurn: 20, nearArm: { swing: 30, out: 44, bend: 40 }, farArm: { swing: 24, out: 44, bend: 40 }, tail: 54, sway: 18 }), 7, -9)
const CHARGE = step(from(GATHER, { y: -16, lean: 18, nearArm: { swing: -34, out: 20, bend: 40 }, farArm: { swing: -30, out: 24, bend: 40 }, tail: 70, sway: 10, grip: 70 }), 16, -17)
const FINALE = step(from(CUT, { lean: 24, y: -15, spineTurn: -34, nearArm: { swing: 92, out: 12, bend: 0 }, farArm: { swing: -70, out: 26, bend: 10 }, tail: 76, sway: 34, grip: 8, head: -18 }), 31, -29)
const TIRED = step(from(READY, { lean: 14, spine: 11, head: 6, y: -7, nearArm: { swing: 10, out: 9, bend: 16 }, farArm: { swing: 30, out: 0, bend: 80 }, tail: 4, grip: 40 }), 11, -13)
const HOP = from(READY, { y: 9, lean: -9, flat: 0.4, nearLeg: { swing: 34, bend: 56 }, farLeg: { swing: 10, bend: 62 }, nearArm: { swing: 30, out: 26, bend: 50 }, farArm: { swing: 30, out: 30, bend: 40 }, sway: -10, tail: 74 })
const NOD = from(EASY, { head: 18, spine: 3 })
const JUMP = from(EASY, { y: 5, spine: -5, head: -6, flat: 0.3, nearArm: { swing: 40, out: 34, bend: 96 }, farArm: { swing: 40, out: 34, bend: 96 }, nearLeg: { bend: 22, swing: 10 }, farLeg: { bend: 30, swing: 8 }, tail: 78 })
const LAUGH = from(EASY, { spine: -5, head: -10, headTip: 5, farArm: { swing: 52, out: -14, bend: 124 }, nearArm: { swing: 4, out: 34, bend: 84, twist: 74 }, tail: 56 })
const BOW_HEAD = from(EASY, { spine: 8, head: 20, nearArm: { swing: 22, out: -4, bend: 34, twist: 20 }, farArm: { swing: 22, out: -4, bend: 34, twist: 20 }, tail: 0 })
const STAMP = planted(from(EASY, { spine: 5, lean: 4, head: 2, y: -2, nearArm: { swing: 0, out: 38, bend: 84, twist: 80 }, farArm: { swing: 0, out: 38, bend: 84, twist: 80 }, tail: 72 }), 3, -3, 10)
const WAVE = (t: number): Pose => from(EASY, { headTip: 7, nearArm: { swing: 128, out: 26 + t * 14, bend: 34 + t * 14 }, farArm: { swing: 4, out: 14, bend: 30 }, tail: 42 + t * 10 })
const tense = (p: Pose, t: number): Pose => from(p, { lean: p.lean - t * 1.6, spine: p.spine - t * 1.4, tail: p.tail + t * 7, nearArm: { swing: p.nearArm.swing + t * 3 }, farArm: { swing: p.farArm.swing + t * 2 } })
const shake = (p: Pose, t: number): Pose => from(p, { spineTip: p.spineTip + t * 2.2, head: p.head + t * 3, tail: p.tail - t * 4 })

const idle = [breathe(READY, 0), breathe(READY, 0.5), breathe(READY, 1), breathe(READY, 0.5)]
const field = (view: View): Record<string, PosedAction> => ({ [`walk-${view}`]: cycle(false, view), [`run-${view}`]: cycle(true, view) })

/** The traveler profile: battle set, field set, `weary`, emotes. */
export const ACTIONS: Readonly<Record<string, PosedAction>> = {
  idle: loop([f(idle[0]!, 220, 'back'), f(idle[1]!, 180, 'back'), f(idle[2]!, 220, 'back'), f(idle[3]!, 180, 'back')], {}, true),
  run: cycle(true, 'battle'), walk: cycle(false, 'battle'),
  hop: once([f(step(from(READY, { y: -12 }), 10, -10), 90, 'back'), f(HOP, 160, 'back', { air: true })]),
  swing: once([f(between(READY, WIND, 0.6), 160, 'back'), f(WIND, 90, 'back'), f(between(WIND, CUT, 0.55), 60), f(CUT, 140), f(THROUGH, 120), f(between(THROUGH, READY, 0.7), 160)], { impact: 3, repeat: [2, 3] }),
  thrust: once([f(DRAW, 150), f(between(DRAW, DRIVE, 0.6), 80), f(DRIVE, 140), f(between(DRIVE, READY, 0.4), 120), f(between(DRIVE, READY, 0.85), 150)], { impact: 2, repeat: [1, 2] }, true),
  shoot: once([f(NOCK, 150), f(FULL, 200), f(LOOSE, 60), f(between(LOOSE, NOCK, 0.4), 120), f(between(LOOSE, READY, 0.8), 150)], { release: 2 }, true),
  cast: once([f(between(READY, GATHER, 0.6), 140), f(GATHER, 140), f(between(GATHER, LIFTED, 0.8), 160, 'front', { cast: true }), f(LIFTED, 160, 'front', { cast: true }), f(OPEN, 90, 'front', { cast: true }), f(between(OPEN, READY, 0.5), 180, 'front', { cast: true })], { hold: [2, 3], release: 4 }, true),
  guard: once([f(between(READY, GUARD, 0.6), 120), f(GUARD, 400), f(between(GUARD, READY, 0.7), 140)], { hold: [1, 1] }, true),
  // What a foe shows before she strikes: held until the game lets it go.
  'windup-swing': loop([f(WIND, 200), f(tense(WIND, 0.6), 120), f(tense(WIND, 1), 200), f(tense(WIND, 0.4), 120)]),
  'windup-thrust': loop([f(DRAW, 200), f(tense(DRAW, 0.6), 120), f(tense(DRAW, 1), 200), f(tense(DRAW, 0.4), 120)]),
  'windup-shoot': loop([f(FULL, 200), f(tense(FULL, 0.6), 120), f(tense(FULL, 1), 200), f(tense(FULL, 0.4), 120)]),
  'windup-cast': loop([f(LIFTED, 200, 'front', { cast: true }), f(tense(LIFTED, 0.6), 120, 'front', { cast: true }), f(tense(LIFTED, 1), 200, 'front', { cast: true }), f(tense(LIFTED, 0.4), 120, 'front', { cast: true })]),
  // Turned round and walking away: the game moves and fades her.
  leave: loop(Array.from({ length: 6 }, (_, i) => f(from(gait(i / 6 + 0.04, false, false), { turn: 112 }), 120, 'none'))),
  hurt: once([f(REEL, 90, 'none', { shut: true }), f(between(REEL, READY, 0.45), 200, 'none', { shut: true })]),
  down: once([f(FOLD, 120, 'none', { shut: true }), f(from(FOLD, { fall: 30, y: -24, z: 24, lean: 0, spine: 14, nearLeg: { swing: 74, bend: 70 }, farLeg: { swing: 60, bend: 84 }, nearArm: { swing: -30, out: 24, bend: 10 }, farArm: { swing: 40, out: 20, bend: 40 }, flat: 0.2 }), 140, 'none', { shut: true }), f(LIE, 600, 'none', { shut: true })], { hold: [2, 2] }),
  victory: once([f(SPIN, 140), f(between(SPIN, CHEER, 0.5), 140), f(between(SPIN, CHEER, 0.85), 160), f(CHEER, 160), f(from(CHEER, { y: 0.8, tail: 70 }), 400), f(from(CHEER, { tail: 52, headTip: 9 }), 400)], { hold: [4, 5] }),
  limit: once([f(CHARGE, 160, 'front', { cast: true }), f(from(CHARGE, { sway: 16, tail: 80 }), 160, 'front', { cast: true }), f(FINALE, 90, 'front', { cast: true }), f(from(FINALE, { sway: 24, tail: 66 }), 500, 'front', { cast: true })], { release: 2, hold: [3, 3] }),
  weary: loop([f(TIRED, 260, 'back'), f(breathe(TIRED, 0.8), 220, 'back'), f(breathe(TIRED, 1.6), 260, 'back'), f(breathe(TIRED, 0.8), 220, 'back')], {}, true),
  broken: loop([f(KNEEL, 260, 'front', { shut: true }), f(shake(KNEEL, 0.6), 200, 'front', { shut: true }), f(shake(KNEEL, 1), 260, 'front', { shut: true }), f(shake(KNEEL, 0.4), 200, 'front', { shut: true })]),
  kneel: loop([f(REST, 520, 'none', { shut: true }), f(shake(REST, 0.5), 520, 'none', { shut: true })]),
  rise: once([f(between(KNEEL, READY, 0.3), 140), f(between(KNEEL, READY, 0.75), 140), f(READY, 160)]),
  ...field('front'), ...field('back'), ...field('right'), ...field('left'),
  turnaround: { loop: false, events: {}, locked: false, frames: (['front', 'back', 'left', 'right'] as const).map((view) => f(EASY, null, 'none', { view })) },
  nod: once([front(from(EASY, { head: 8 }), 120), front(NOD, 160), front(EASY, 120)]),
  surprise: once([front(from(EASY, { y: -3, nearLeg: { bend: 20, swing: 10 }, farLeg: { bend: 20, swing: 10 } }), 90), front(JUMP, 400, { air: true })], { hold: [1, 1] }),
  laugh: loop([front(LAUGH, 140, { shut: true }), front(from(LAUGH, { spine: -2, y: -0.8 }), 140, { shut: true }), front(from(LAUGH, { spine: -7 }), 140, { shut: true })]),
  sad: once([front(between(EASY, BOW_HEAD, 0.6), 200), front(BOW_HEAD, 600, { shut: true })], { hold: [1, 1] }),
  angry: once([front(between(EASY, STAMP, 0.6), 120), front(STAMP, 400)], { hold: [1, 1] }),
  wave: loop([front(WAVE(0), 120), front(WAVE(0.7), 120), front(WAVE(1), 120), front(WAVE(0.4), 120)]),
}
/** What a foe needs: her fight and her standing, facing the party. */
export const FOE_ACTIONS = ['idle', 'swing', 'thrust', 'shoot', 'cast', 'guard', 'hurt', 'broken', 'down', 'kneel', 'rise', 'limit', 'hop', 'walk', 'victory', 'weary', 'leave', 'windup-swing', 'windup-thrust', 'windup-shoot', 'windup-cast'] as const
