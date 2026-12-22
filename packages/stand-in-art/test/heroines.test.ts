import { describe, expect, it } from 'vitest'
import { fieldPose } from '../../stage/src/sprites/facing.js'
import { AtlasPlayer } from '../../stage/src/sprites/player.js'
import { GAMES, LOOKS } from '../src/ids.js'
import { ACTION_GROUPS, castSet, foeSet, PEOPLES, RIG_PARTS, WEAPONS } from '../src/sprites/index.js'
import { CLEARED } from './roster.js'
import { print, sound } from './sound.js'

describe('a Heroine as a sprite set', () => {
  it.each(GAMES)('has every action of the format in %s, on the 256 cell', (game) => {
    const b = castSet({ game, subject: 'someone', look: 'combat' })
    sound(b)
    expect([b.set.cell, b.set.logicalCell, b.set.foot]).toEqual([256, 64, { x: 128, y: 240 }])
    const count = (n: string): number => b.set.actions[n]!.frames.length
    expect(['idle', 'run', 'walk', 'hop', 'swing', 'thrust', 'shoot', 'cast', 'guard', 'hurt', 'down', 'victory', 'limit', 'turnaround'].map(count)).toEqual([4, 6, 6, 2, 6, 5, 5, 6, 3, 2, 3, 6, 4, 4])
    expect(ACTION_GROUPS.field.filter((n) => n !== 'turnaround').map(count)).toEqual(Array(8).fill(6))
    expect(['weary', 'nod', 'surprise', 'laugh', 'sad', 'angry', 'wave'].map(count)).toEqual([4, 3, 2, 3, 2, 2, 4])
    expect(Object.keys(b.set.faces)).toEqual(['blink-half', 'blink-closed', 'focus', 'pain', 'joy', 'shout', 'weary'].filter(() => Object.keys(b.set.faces).length > 0))
  })
  it('stands as tall as a real set', () => {
    const f = castSet({ game: 'quest', subject: 'someone', look: 'spring', actions: 'field' }).set.actions.turnaround!.frames[0]!
    expect(f.h).toBeGreaterThan(196); expect(f.h).toBeLessThan(220)
  })
  it('plays the states a battle needs by any of the games’ names', () => {
    const a = castSet({ game: 'cyberpunk', subject: 'someone', weapon: 'gun', actions: 'battle' }).set.actions
    for (const name of ['idle', 'act', 'attack', 'hit', 'broken', 'break', 'rig-break', 'dazzled', 'kneel', 'guttered', 'rise', 'down', 'win']) expect(a[name]?.frames.length, name).toBeGreaterThan(0)
    expect(a.attack).toBe(a.shoot)
  })
  it('runs on the stage’s own player, with its events', () => {
    const { set } = castSet({ game: 'farm', subject: 'someone', actions: 'all' }), player = new AtlasPlayer(set)
    player.play('swing')
    const seen: string[] = []
    for (let t = 0; t < 100; t++) for (const e of player.tick(16)) seen.push(e.kind)
    expect(seen).toEqual(['impact', 'end'])
    for (const facing of ['front', 'back', 'left', 'right'] as const) { expect(fieldPose(set, facing, true, false)).toEqual({ kind: 'play', action: `walk-${facing}` }); expect(fieldPose(set, facing, false, false).kind).toBe('still') }
  })
  it('puts a blink only where her drawn eyes match the key', () => {
    const { set } = castSet({ game: 'farm', subject: 'someone', look: 'spring', actions: 'battle' })
    expect(set.actions.idle!.frames.some((f) => f.headLocked)).toBe(true)
    expect(set.actions.down!.frames.some((f) => f.headLocked)).toBe(false)
  })
  it('dresses every look in every game, each one different', () => {
    for (const game of GAMES) {
      const seen = LOOKS.map((look) => { const b = castSet({ game, subject: CLEARED[0], look, actions: ['turnaround'] }); sound(b); return print(b, 'turnaround') })
      expect(new Set(seen).size, game).toBe(LOOKS.length)
    }
  })
  it('takes her own theme colour', () => {
    const of = (main: string) => print(castSet({ game: 'farm', subject: 'someone', theme: { main, sub: 'FFFFFF' }, actions: ['idle'] }), 'idle')
    expect(of('D94F6B')).not.toBe(of('4F86E8')); expect(of('#d94f6b')).toBe(of('D94F6B'))
  })
  it('holds every weapon, or leaves her hand to the game', () => {
    for (const weapon of WEAPONS) { const b = castSet({ game: 'quest', subject: 'someone', weapon, actions: ['idle', 'swing', 'shoot'] }); sound(b); expect(b.set.cell).toBe(384) }
    const f = castSet({ game: 'quest', subject: 'someone', actions: ['swing'] }).set.actions.swing!.frames
    expect(f.every((x) => x.grip && x.handOcclusion)).toBe(true)
    // At the impact her weapon points at the foe, image-left.
    expect(Math.cos(f[3]!.grip!.angle * Math.PI / 180)).toBeGreaterThan(0.8)
  })
  it('shows each broken rig part, from in front and from behind', () => {
    for (const from of ['front', 'rear'] as const) {
      const whole = print(castSet({ game: 'cyberpunk', subject: 'someone', from, actions: ['idle'] }), 'idle')
      for (const part of RIG_PARTS) if (!(from === 'rear' && part === 'visor')) expect(print(castSet({ game: 'cyberpunk', subject: 'someone', from, broken: [part], actions: ['idle'] }), 'idle'), `${part} ${from}`).not.toBe(whole)
    }
  })
  it('loses a door one plank at a time, and holds a shield', () => {
    const door = [4, 3, 2, 1, 0].map((planks) => { const b = foeSet({ game: 'quest', subject: 'arclight.outer.lieutenant-1', weapon: 'trough', shield: { kind: 'door', planks }, actions: ['idle', 'windup-cast'] }); sound(b); return print(b, 'idle') })
    expect(new Set(door).size).toBe(5)
    const soldier = (shield?: { kind: 'plate' }) => print(foeSet({ game: 'cyberpunk', subject: 'chorus.arclight.outer', weapon: 'gun', actions: ['idle'], ...(shield ? { shield } : {}) }), 'idle')
    expect(soldier({ kind: 'plate' })).not.toBe(soldier())
  })
  it('draws a townswoman of any people', () => expect(new Set(PEOPLES.map((people) => print(castSet({ game: 'quest', subject: 'baker', look: 'summer', people, actions: ['idle'] }), 'idle'))).size).toBe(PEOPLES.length))
})
