// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { buildPack, checkPieces, GAMES, memoryFiles, type Game, type Piece, type StoryState } from '../index.js'
import { NextDatabase, openStore } from '../device/index.js'
import { samplePack, samplePieces, SAMPLES } from '../sample.js'
import { frameLayout, NextApp, type Extension, type GameWords } from './index.js'
import { autoWait, beatsOf } from './typing.js'

const words: GameWords = { title: 'Uma Test', tagline: 'A test', office: 'the Mayor', askName: 'What do they call you?', askHeroine: 'Who first?', begin: 'New game',
  tiers: { met: 'You two have met', friend: 'Friends', trusted: 'She trusts you', dating: 'Together', 'true-love': 'True love' } }

beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
  Element.prototype.scrollIntoView = () => {}
  Object.defineProperty(HTMLImageElement.prototype, 'decode', { value: async () => {}, configurable: true })
})
let root: Root | undefined
afterEach(async () => { await act(async () => { root?.unmount() }); root = undefined; document.body.innerHTML = '' })

let n = 0
async function open(game: Game, { db = new NextDatabase(game, `app-${n++}`), at = '/next', extensions = [] as Extension[], files = new Map<string, Uint8Array>() } = {}) {
  await act(async () => { root?.unmount() })
  const box = document.body.appendChild(document.createElement('div'))
  root = createRoot(box)
  const { ref, read } = await samplePack(game)
  await db.notes.put({ key: 'settings', value: { text: 'whole', still: true } })
  await act(async () => {
    root!.render(createElement(MemoryRouter, { initialEntries: [at] }, createElement(Routes, null, createElement(Route, { path: '/next/*', element: createElement(NextApp, { game, words, extensions, owner: 'me', headers: async () => ({}), sample: { ref, read },
      open: { db, cloud: false, files: { read: memoryFiles(files), picture: async (p) => p } } }) }))))
  })
  await settle()
  return db
}
const settle = async (ms = 0) => { for (let i = 0; i < 6; i++) await act(async () => { await new Promise((r) => setTimeout(r, i ? 0 : ms)) }) }
const text = () => document.body.textContent ?? ''
const button = (name: string | RegExp) => {
  const all = [...document.querySelectorAll('button')]
  const found = all.find((b) => { const label = b.getAttribute('aria-label') ?? b.textContent ?? ''; return typeof name === 'string' ? label.includes(name) : name.test(label) })
  if (!found) throw new Error(`No button ${String(name)} in: ${all.map((b) => b.getAttribute('aria-label') ?? b.textContent).join(' | ')}`)
  return found
}
const press = async (name: string | RegExp, wait = 0) => { await act(async () => { button(name).click() }); await settle(wait) }
const type = async (value: string) => act(async () => {
  const input = document.querySelector('input')!
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value)
  input.dispatchEvent(new Event('input', { bubbles: true }))
})
const line = () => document.querySelector('.ue-hear')?.textContent ?? ''
const begin = async (game: Game) => {
  await press('New game'); await type('Rook'); await press('She / her'); await press('That’s me')
  await press(SAMPLES[game].her.name)
}

describe('the invented packs', () => {
  it.each(GAMES)('%s has nothing its author would have to fix', (game) => { expect(checkPieces(samplePieces(game))).toEqual([]) })
})

describe.each(GAMES)('%s at /next', (game) => {
  it('names the player, plays her first scene, saves, opens again in the middle and finishes', async () => {
    const db = await open(game)
    expect(text()).toContain('Uma Test')
    expect(text()).not.toContain('Continue')
    await begin(game)
    const sample = SAMPLES[game].met
    expect(document.querySelector('.ue-scene')?.getAttribute('aria-label')).toBe(sample.title)
    const first = line()
    await press('Next')
    expect(line()).not.toBe(first)
    // Up to the choice, and no further.
    await press('Skip')
    expect(document.querySelectorAll('.ue-choices button')).toHaveLength(2)
    expect(button('Skip').disabled).toBe(true)

    // The page goes away mid-scene.
    await open(game, { db })
    await press('Continue')
    expect(document.querySelectorAll('.ue-choices button')).toHaveLength(2)
    await settle(340)
    await press((document.querySelector('.ue-choices button') as HTMLButtonElement).textContent!)
    expect(document.querySelectorAll('.ue-choices button')).toHaveLength(0)
    await press('Log')
    expect(document.querySelectorAll('.ue-log li').length).toBeGreaterThan(4)
    await press('Close')
    for (let i = 0; i < 20 && document.querySelector('.ue-scene'); i++) await press('Next')
    expect(text()).toContain('You two have met')
    await press('You two have met')
    expect(text()).toContain(SAMPLES[game].friend1.title)
    expect(text()).toContain('Stand-in story')
    const save = (await openStore(db, 'me').load())!.save
    expect(save).toMatchObject({ game, family: `${game}-next`, player: { name: 'Rook', pronouns: 'she' } })
    expect((save.state.story as StoryState).played).toHaveLength(1)

    // The Journal plays it back with the same answer, and changes nothing.
    await press('Journal')
    await press(sample.title)
    expect(text()).toContain('Replay')
    await press('Skip')
    expect(line()).not.toBe('')
    await press('Menu'); await press('Close the replay')
    expect((await openStore(db, 'me').load())!.save.seq).toBe(save.seq)
  })
})

describe('the shell', () => {
  it('swaps in her real scene without losing what the stand-in earned', async () => {
    const db = await open('farm')
    await begin('farm')
    await press('Next')
    const real: Piece<'scene'> = { id: 'heroine/sample-heroine/met', kind: 'scene', source: 'authored', heroine: 'sample-heroine', data: { title: 'The real one', place: 'here', cast: ['sample-heroine'], steps: [{ say: 'her', line: 'Hello again.' }] } }
    const { files } = await buildPack({ game: 'farm', source: 'authored', release: 'a1', pieces: [real] })
    await open('farm', { db, files })
    await press('Continue')
    // Still the scene that was being played.
    expect(document.querySelector('.ue-scene')?.getAttribute('aria-label')).toBe(SAMPLES.farm.met.title)
    await press('Skip'); await settle(340)
    await press('Hold the lantern')
    for (let i = 0; i < 20 && document.querySelector('.ue-scene'); i++) await press('Next')
    await press('You two have met')
    expect(text()).toContain('Her own story is here now')
    expect(text()).toContain('You two have met')
    await press('The real one')
    expect(line()).toContain('Hello again.')
    await press('Next')
    expect(text()).toContain('You two have met')
    expect(text()).not.toContain('Her own story is here now')
  })
  it('opens a track’s own screen, module and battle without the shell knowing them', async () => {
    const rpg: Extension = {
      id: 'rpg',
      module: { id: 'rpg', version: 1, start: () => ({ wins: 0 }), apply: (s: { wins: number }) => ({ state: { wins: s.wins + 1 } }), tell: (s: { wins: number }) => `${s.wins} wins` },
      screens: [{ path: 'rpg', title: 'The Hollow', load: async () => ({ default: () => createElement('p', null, 'Into the dark') }) }],
    }
    const db = await open('farm', { extensions: [rpg] })
    await begin('farm')
    await press('Menu'); await press('Save and go to the title')
    expect(text()).toContain('0 wins')
    await open('farm', { db, extensions: [rpg], at: '/next/rpg' })
    expect(text()).toContain('Into the dark')
  })
  it('keeps a screen that breaks away from the rest', async () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {})
    await open('farm', { at: '/next/bad', extensions: [{ id: 'bad', screens: [{ path: 'bad', title: 'Bad', load: async () => ({ default: () => { throw new Error('no') } }) }] }] })
    expect(text()).toContain('Your game is saved')
    quiet.mockRestore()
  })
  it('refuses a name it can’t keep, and starts nothing', async () => {
    const db = await open('quest')
    await press('New game'); await type('   ')
    expect(button('That’s me').disabled).toBe(true)
    expect(await openStore(db, 'me').load()).toBeUndefined()
  })
})

describe('the frame and the pace', () => {
  it('turns on an upright phone, safe areas included', () => {
    expect(frameLayout(390, 844, { top: 59, right: 0, bottom: 34, left: 0 })).toMatchObject({ turned: true, width: 844, height: 390, insets: { left: 59, right: 34, top: 0, bottom: 0 } })
    expect(frameLayout(844, 390)).toMatchObject({ turned: false, width: 844, height: 390 })
  })
  it('rests after a sentence, and not at the end of the line', () => {
    const at = beatsOf('No. Go.')
    expect(at[3]! - at[2]!).toBeGreaterThan(5)
    expect(at.at(-1)! - at.at(-2)!).toBe(1)
    expect(autoWait('x'.repeat(500))).toBeLessThanOrEqual(5000)
  })
})
