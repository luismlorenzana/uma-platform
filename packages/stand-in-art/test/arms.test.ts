import { describe, expect, it } from 'vitest'
import { castSet, foeSet, type BuiltSet, type Facing, type SpriteRequest } from '../src/sprites/index.js'

/** A frame laid out round her feet, so two pictures of her can be laid over each other whatever their cells. */
const N = 512
function laid(b: BuiltSet, action: string, at = 0): Uint32Array {
  const f = b.set.actions[action]!.frames[at]!, page = b.pages[f.page]!, px = new Uint32Array(page.data.buffer), out = new Uint32Array(N * N), X = N / 2 - b.set.foot.x + f.dx, Y = 480 - b.set.foot.y + f.dy
  for (let y = 0; y < f.h; y++) out.set(px.subarray((f.y + y) * page.width + f.x, (f.y + y) * page.width + f.x + f.w), (Y + y) * N + X)
  return out
}
/** The picture as a word: a failure prints two words, not half a million numbers. */
const cell = (b: BuiltSet, action: string, at = 0): string => laid(b, action, at).reduce((h, v) => Math.imul(h ^ v, 16777619), 2166136261).toString(36)
/** Where two pictures differ, left or right of where she stands: below 0 is the viewer's left. */
function changed(a: BuiltSet, b: BuiltSet, action: string, at = 0): number {
  const p = laid(a, action, at), q = laid(b, action, at)
  let sum = 0, count = 0
  p.forEach((v, i) => { if (v !== q[i]) { sum += i % N - N / 2; count++ } })
  expect(count).toBeGreaterThan(0)
  return sum / count
}
const rig = (more: Partial<SpriteRequest> = {}): BuiltSet => castSet({ game: 'cyberpunk', subject: 'someone', actions: ['idle'], ...more })
const FACES: readonly Facing[] = ['front', 'back', 'left', 'right']

describe('her own left and right', () => {
  it('breaks the arm she was hit on, whichever way she looks', () => {
    for (const from of ['front', 'rear'] as const) {
      // Looking image-left her left arm is the near one, and looking image-right it's the far one.
      expect(cell(rig({ from, faces: 'left', broken: ['left'] }), 'idle')).toBe(cell(rig({ from, faces: 'left', broken: ['nearArm'] }), 'idle'))
      expect(cell(rig({ from, faces: 'left', broken: ['right'] }), 'idle')).toBe(cell(rig({ from, faces: 'left', broken: ['farArm'] }), 'idle'))
      expect(cell(rig({ from, faces: 'right', broken: ['left'] }), 'idle')).toBe(cell(rig({ from, faces: 'right', broken: ['farArm'] }), 'idle'))
      expect(cell(rig({ from, faces: 'right', broken: ['right'] }), 'idle')).toBe(cell(rig({ from, faces: 'right', broken: ['nearArm'] }), 'idle'))
    }
  })
  it('puts it on the viewer’s right when she looks at you, and on the viewer’s left when she looks away', () => {
    for (const arms of [undefined, { right: 'rifle' }, { left: 'blade' }]) {
      const at = (faces: Facing, broken?: 'left' | 'right') => rig({ faces, ...(arms ? { arms } : {}), ...(broken ? { broken: [broken] } : {}) })
      expect(changed(at('front'), at('front', 'left'), 'idle')).toBeGreaterThan(0); expect(changed(at('front'), at('front', 'right'), 'idle')).toBeLessThan(0)
      expect(changed(at('back'), at('back', 'left'), 'idle')).toBeLessThan(0); expect(changed(at('back'), at('back', 'right'), 'idle')).toBeGreaterThan(0)
    }
    const walk = (broken: SpriteRequest['broken']) => rig({ actions: ['turnaround'], still: true, ...(broken ? { broken } : {}) })
    expect(changed(walk([]), walk(['left']), 'turnaround', 0)).toBeGreaterThan(0)
    expect(changed(walk([]), walk(['left']), 'turnaround', 1)).toBeLessThan(0)
  })
  it('keeps a weapon in the same hand all the way round', () => {
    for (const [side, sign] of [['right', 1], ['left', -1]] as const) {
      const with_ = (faces: Facing) => changed(rig({ faces, arms: {}, hand: side }), rig({ faces, arms: { [side]: 'rifle' } }), 'idle')
      expect(with_('front') * sign).toBeLessThan(0); expect(with_('back') * sign).toBeGreaterThan(0)
    }
  })
  it('drops what a broken arm held, and never what the other one holds', () => {
    for (const faces of FACES) {
      expect(cell(rig({ faces, arms: { right: 'rifle' }, broken: ['right'] }), 'idle'), faces).toBe(cell(rig({ faces, arms: {}, broken: ['right'] }), 'idle'))
      expect(cell(rig({ faces, arms: { right: 'rifle' }, broken: ['left'] }), 'idle'), faces).not.toBe(cell(rig({ faces, arms: {}, broken: ['left'] }), 'idle'))
      const soldier = (more: Partial<SpriteRequest>) => cell(foeSet({ game: 'cyberpunk', subject: 'chorus.arclight.outer', faces, actions: ['idle'], ...more }), 'idle')
      expect(soldier({ arms: { left: 'shield', right: 'machine-gun' }, broken: ['left'] }), faces).toBe(soldier({ arms: { right: 'machine-gun' }, broken: ['left'] }))
      expect(soldier({ arms: { left: 'shield', right: 'machine-gun' }, broken: ['right'] }), faces).toBe(soldier({ arms: { left: 'shield' }, broken: ['right'] }))
    }
  })
  it('fights on with the other arm when both are armed', () => {
    const both = rig({ faces: 'front', actions: ['shoot'], arms: { left: 'blade', right: 'rifle' }, broken: ['right'] }), one = rig({ faces: 'front', actions: ['shoot'], arms: { left: 'blade' }, broken: ['right'] })
    expect(cell(both, 'shoot', 2)).toBe(cell(one, 'shoot', 2))
  })
  it('draws the actions asked for by a fight’s own words', () => {
    expect(rig({ arms: { right: 'rifle' }, actions: ['attack', 'hit'] }).set.actions).toMatchObject({ shoot: {}, attack: {}, hurt: {}, hit: {} })
    expect(rig({ arms: { right: 'blade' }, actions: ['attack'] }).set.actions).toMatchObject({ swing: {}, attack: {} })
  })
  it('sparks amber where it broke, in every frame and from every side', () => {
    const AMBER = new Uint32Array(new Uint8Array([0xff, 0x8a, 0x4d, 255]).buffer)[0]!, amber = (b: BuiltSet, action: string, at: number): number => laid(b, action, at).reduce((n, v) => n + Number(v === AMBER), 0) / 9
    for (const faces of FACES) {
      expect(amber(rig({ faces, arms: { right: 'rifle' } }), 'idle', 0)).toBe(0)
      for (const broken of ['left', 'right'] as const) {
        const b = rig({ faces, arms: { right: 'rifle' }, broken: [broken], actions: ['idle', 'walk', 'attack', 'hurt', 'kneel'] })
        for (const action of ['idle', 'walk', 'attack', 'hurt', 'kneel']) b.set.actions[action]!.frames.forEach((_, i) => expect(amber(b, action, i), `${faces} ${broken} ${action} ${i}`).toBeGreaterThanOrEqual(2))
      }
    }
  })
})
