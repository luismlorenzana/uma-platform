// @vitest-environment jsdom
import { act, createRef } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ArtLayer } from '../art.js'
import { CLASH_TIME, clashPictures, clashShown, hitPose, type Clash, type ClashSize, type Splashes } from '../battle.js'
import { artResolver } from '../resolver.js'
import { ClashCut, type ClashCutHandle } from './clash.js'

const game = vi.hoisted(() => ({ current: {} as Record<string, unknown> }))
vi.mock('./context.js', () => ({ useGame: () => game.current }))

const blow = (size: ClashSize = 'full', by: 'ours' | 'theirs' = 'ours'): Clash => ({
  by: by === 'ours' ? { id: 'her', side: 'ours' } : { id: 'arclight.outer.queen', side: 'theirs' },
  at: [by === 'ours' ? { id: 'arclight.outer.queen', side: 'theirs', hp: { before: 40, after: 12, most: 50 }, weak: true } : { id: 'her', side: 'ours', hp: { before: 30, after: 30, most: 30 }, miss: true }],
  skill: { name: 'A blow', element: 'flame', kind: 'blade' },
  size,
})

/** Every picture made, by its address, so a test can count decodes. */
const decoded: string[] = []
const failing = new Set<string>()
class FakeImage { src = ''; decode() { decoded.push(this.src); return failing.has(this.src) ? Promise.reject(new Error('bad file')) : Promise.resolve() } }

let host: HTMLDivElement, root: Root, cut: React.RefObject<ClashCutHandle | null>, stage: { pause: ReturnType<typeof vi.fn>; resume: ReturnType<typeof vi.fn> }
const standIns: string[] = []
const standIn: ArtLayer = { source: 'stand-in', find: (key) => { standIns.push(key); return { url: `stand-in:${key}`, width: 512, height: 768, cutout: true } } }

async function mount(splashes: Splashes = 'full', authored: ArtLayer = { source: 'authored', find: () => undefined }) {
  game.current = { art: artResolver([authored, standIn]), files: { picture: async (path: string) => `blob:${path}` }, settings: { splashes } }
  await act(async () => root.render(<ClashCut ref={cut} stage={stage} />))
}
/** Plays a clash, and says when its promise settles. */
function playing(clash: Clash) {
  const state = { done: false }
  const job = cut.current!.play(clash).then(() => { state.done = true })
  return { state, job }
}
const tick = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms) })

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('Image', FakeImage)
  decoded.length = 0; standIns.length = 0; failing.clear()
  host = document.createElement('div'); document.body.append(host)
  root = createRoot(host); cut = createRef(); stage = { pause: vi.fn(), resume: vi.fn() }
})
afterEach(async () => {
  await act(async () => root.unmount())
  host.remove()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('ClashCut', () => {
  it.each(Object.keys(CLASH_TIME) as ClashSize[])('plays a %s clash for its own time, then resolves by itself', async (size) => {
    await mount()
    const { state } = playing(blow(size))
    await tick(0)
    expect(host.querySelector('.ue-clash')?.getAttribute('data-size')).toBe(size)
    expect((host.querySelector('.ue-clash') as HTMLElement).style.getPropertyValue('--clash-ms')).toBe(`${CLASH_TIME[size]}ms`)
    await tick(CLASH_TIME[size] - 1)
    expect(state.done).toBe(false)
    await tick(1)
    expect(state.done).toBe(true)
    expect(host.querySelector('.ue-clash')).toBeNull()
  })

  it('ends at once on a tap', async () => {
    await mount()
    const { state } = playing(blow('big'))
    await tick(0)
    await act(async () => { host.querySelector('.ue-clash')!.dispatchEvent(new Event('pointerdown', { bubbles: true, cancelable: true })) })
    expect(state.done).toBe(true)
    expect(host.querySelector('.ue-clash')).toBeNull()
  })

  it('pauses the stage while clashes play, and resumes it after the last', async () => {
    await mount()
    const first = playing(blow('quick')), second = playing(blow('quick', 'theirs'))
    await tick(0)
    expect(stage.pause).toHaveBeenCalledTimes(1)
    await tick(CLASH_TIME.quick)
    expect(first.state.done).toBe(true)
    expect(stage.resume).not.toHaveBeenCalled()
    await tick(CLASH_TIME.quick)
    expect(second.state.done).toBe(true)
    expect(stage.pause).toHaveBeenCalledTimes(1)
    expect(stage.resume).toHaveBeenCalledTimes(1)
  })

  it.each<[Splashes, boolean, boolean]>([['full', true, true], ['ours', true, false], ['off', false, false]])('with splashes %s, plays ours: %s, theirs: %s', async (splashes, ours, theirs) => {
    await mount(splashes)
    for (const [side, shown] of [['ours', ours], ['theirs', theirs]] as const) {
      const { state } = playing(blow('full', side))
      await tick(0)
      expect(!!host.querySelector('.ue-clash'), side).toBe(shown)
      expect(state.done, side).toBe(!shown)
      await tick(CLASH_TIME.full)
      expect(state.done).toBe(true)
    }
    expect(stage.pause).toHaveBeenCalledTimes(+ours + +theirs)
  })

  it('asks for the stand-in when a picture is missing, and draws the card for a file that won’t open', async () => {
    const authored: ArtLayer = { source: 'authored', find: (key) => (key === 'foe/arclight.outer.queen/hit/-' ? { url: 'queen-hit.webp', width: 512, height: 768, signed: true } : undefined) }
    await mount('full', authored)
    playing(blow())
    await tick(0)
    // Her attack isn't drawn yet, so the stand-in layer is asked for it; the queen's hit is approved, so it isn't.
    expect(standIns).toContain('battle/her/combat/attack/-')
    expect(standIns.filter((key) => key.startsWith('foe/'))).toEqual([])
    const [by, at] = [...host.querySelectorAll('img')]
    expect(by!.getAttribute('src')).toBe('stand-in:battle/her/combat/attack/-')
    expect(by!.hasAttribute('data-stand-in')).toBe(true)
    expect(at!.getAttribute('src')).toBe('blob:queen-hit.webp')
    expect(at!.hasAttribute('data-stand-in')).toBe(false)
    await tick(CLASH_TIME.full)
    failing.add('blob:queen-hit.webp')
    await act(async () => root.unmount())
    root = createRoot(host)
    await mount('full', authored)
    playing(blow())
    await tick(0)
    expect(host.querySelectorAll('img')[1]!.getAttribute('src')).toMatch(/^data:image\/svg\+xml,/)
  })

  it('decodes its pictures before it shows them, and keeps the last eight', async () => {
    await mount()
    await act(async () => { await cut.current!.warm(blow()) })
    expect(decoded).toEqual(['stand-in:battle/her/combat/attack/-', 'stand-in:foe/arclight.outer.queen/hit/-'])
    playing(blow())
    await tick(0)
    expect(decoded).toHaveLength(2)
    await tick(CLASH_TIME.full)
    // Eight more pictures push the first two out.
    for (let n = 0; n < 4; n++) await act(async () => { await cut.current!.warm({ ...blow(), by: { id: `her-${n}`, side: 'ours' }, at: [{ ...blow().at[0]!, id: `foe-${n}` }] }) })
    expect(decoded).toHaveLength(10)
    await act(async () => { await cut.current!.warm(blow()) })
    expect(decoded).toHaveLength(12)
  })

  it('shows what each blow did: the number, the words, and the bar from before to after', async () => {
    await mount()
    playing({ ...blow(), at: [{ id: 'one', side: 'theirs', hp: { before: 40, after: 12, most: 50 }, weak: true, crit: true }, { id: 'two', side: 'theirs', hp: { before: 10, after: 10, most: 10 }, miss: true }] })
    await tick(0)
    const [one, two] = [...host.querySelectorAll<HTMLElement>('.ue-clash-target')]
    expect(one!.querySelector('.ue-clash-number')!.textContent).toBe('28')
    expect(one!.querySelector('.ue-clash-tag')!.textContent).toBe('Critical · Weak')
    const bar = one!.querySelector<HTMLElement>('.ue-clash-hp i')!
    expect([bar.style.getPropertyValue('--from'), bar.style.getPropertyValue('--to')]).toEqual(['0.8', '0.24'])
    expect(two!.querySelector('.ue-clash-number')).toBeNull()
    expect(two!.querySelector('.ue-clash-tag')!.textContent).toBe('Miss')
    expect(host.querySelector('.ue-clash-skill')!.textContent).toBe('A blow')
  })
})

describe('the clash contract', () => {
  it('names the pictures: hers in her look and pose, theirs by the pose the blow left', () => {
    expect(clashPictures(blow())).toEqual([{ kind: 'battle', subject: 'her', look: 'combat/attack' }, { kind: 'foe', subject: 'arclight.outer.queen', look: 'hit' }])
    expect(clashPictures({ ...blow(), by: { id: 'her', side: 'ours', look: 'awakened', pose: 'limit' } })[0]).toEqual({ kind: 'battle', subject: 'her', look: 'awakened/limit' })
    const hp = { before: 9, after: 0, most: 9 }
    expect([hitPose({ id: 'x', side: 'theirs', hp, down: true }), hitPose({ id: 'x', side: 'ours', hp, down: true }), hitPose({ id: 'x', side: 'theirs', hp, broke: true }),
      hitPose({ id: 'x', side: 'theirs', hp, miss: true }), hitPose({ id: 'x', side: 'ours', hp: { before: 2, after: 9, most: 9 } }), hitPose({ id: 'x', side: 'theirs', hp })]).toEqual(['down', 'kneel', 'broken', 'idle', 'idle', 'hit'])
  })
  it('lets the setting decide', () => {
    expect([clashShown(blow(), 'full'), clashShown(blow(), 'ours'), clashShown(blow(), 'off'), clashShown(blow('full', 'theirs'), 'ours')]).toEqual([true, true, false, false])
  })
})
