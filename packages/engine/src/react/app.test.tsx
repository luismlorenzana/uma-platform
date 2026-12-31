// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { buildPack, checkPieces, GAMES, memoryFiles, type Game, type CloudSave, type Piece, type StoryState } from '../index.js'
import { GameDatabase, openStore } from '../device/index.js'
import { samplePack, samplePieces, SAMPLES } from '../sample.js'
import { readFileSync } from 'node:fs'
import { frameLayout, GameApp, useGame, type Extension, type GameAppProps, type GameWords } from './index.js'
import { autoWait, beatsOf, emphasis, unstarred } from './typing.js'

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
async function open(game: Game, { db = new GameDatabase(game, `app-${n++}`), at = '/', extensions = [] as Extension[], picture = async (path: string) => path, files = new Map<string, Uint8Array>(), sound = undefined as boolean | undefined, cloud = false, ...more } = {} as Partial<GameAppProps> & { db?: GameDatabase; at?: string; extensions?: Extension[]; files?: Map<string, Uint8Array>; cloud?: boolean; picture?: (path: string) => Promise<string> }) {
  await act(async () => { root?.unmount() })
  const box = document.body.appendChild(document.createElement('div'))
  root = createRoot(box)
  const { ref, read } = await samplePack(game)
  await db.notes.put({ key: 'settings', value: { text: 'whole', still: true } })
  await act(async () => {
    root!.render(createElement(MemoryRouter, { initialEntries: [at] }, createElement(Routes, null, createElement(Route, { path: '/*', element: createElement(GameApp, { game, words, extensions, owner: 'me', headers: async () => ({}), sample: { ref, read }, ...more, ...(sound !== undefined && { sound }),
      open: { db, cloud, files: { read: memoryFiles(files), picture } } }) }))))
  })
  await settle()
  // Its rules and its pack come first.
  await until(() => !document.querySelector('.ue-wait') && document.querySelector('.ue-root')?.childElementCount)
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
/** Waits for something to be there. A busy machine takes as long as it takes, and a test that never sees it fails on the next line. */
const until = async (there: () => unknown) => { for (let i = 0; i < 200; i++) { try { if (there()) return } catch { /* not yet */ } await settle(5) } }
const press = async (name: string | RegExp, wait = 0) => { await until(() => button(name)); await act(async () => { button(name).click() }); await settle(wait) }
const type = async (value: string) => { await until(() => document.querySelector('input')); await act(async () => {
  const input = document.querySelector('input')!
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value)
  input.dispatchEvent(new Event('input', { bubbles: true }))
}) }
const line = () => document.querySelector('.ue-hear')?.textContent ?? ''
/** Through lines nobody's read yet, to the choice. */
const toChoice = async () => { for (let i = 0; i < 20 && !document.querySelector('.ue-choices'); i++) await press('Next') }
const begin = async (_game: Game) => {
  await press('New game'); await type('Rook'); expect(document.querySelector('[aria-pressed]')).toBeNull(); await press('That’s me')
}

describe('the invented packs', () => {
  it.each(GAMES)('%s has nothing its author would have to fix', (game) => { expect(checkPieces(samplePieces(game))).toEqual([]) })
})

describe.each(GAMES)('%s', (game) => {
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
    // None of it's been read, so there's nothing to skip.
    expect(button('Skip').disabled).toBe(true)
    await toChoice()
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
    // Which story it is isn't the player's to wonder about.
    expect(text()).not.toContain('Stand-in story')
    const save = (await openStore(db, 'me').load())!.save
    expect(save).toMatchObject({ game, family: `${game}-v1`, player: { name: 'Rook' } })
    expect((save.state.story as StoryState).played).toHaveLength(1)

    // The Journal plays it back with the same answer, and changes nothing.
    await press('Menu'); await press('Journal')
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
    await toChoice(); await settle(340)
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
    await open('farm', { db, extensions: [rpg], at: '/rpg' })
    expect(text()).toContain('Into the dark')
  })
  it('asks once more for its rules or a screen that didn’t arrive, and opens with no failure screen', async () => {
    // Each fails the first time it's asked for, once it's armed, and loads the next.
    let armed = false, rules = 0, screen = 0
    const missed = () => new TypeError('Failed to fetch dynamically imported module')
    const rpg: Extension = {
      id: 'rpg',
      module: async () => { if (armed && rules++ === 0) throw missed(); return { id: 'rpg', version: 1, start: () => ({ wins: 0 }), apply: (s: { wins: number }) => ({ state: { wins: s.wins + 1 } }), tell: (s: { wins: number }) => `${s.wins} wins` } },
      screens: [{ path: 'rpg', title: 'The Hollow', load: async () => { if (armed && screen++ === 0) throw missed(); return { default: () => createElement('p', null, 'Into the dark') } } }],
    }
    const db = await open('farm', { extensions: [rpg] })
    await begin('farm')
    await press('Menu'); await press('Save and go to the title')
    expect(text()).toContain('0 wins')
    // Opened again, straight to its screen: the rules and the screen each miss once, and it opens all the same.
    armed = true
    const said = vi.spyOn(console, 'error').mockImplementation(() => {})
    await open('farm', { db, extensions: [rpg], at: '/rpg' })
    await vi.waitFor(() => expect(text()).toContain('Into the dark'), { timeout: 4000 })
    expect([rules, screen]).toEqual([2, 2]); expect(text()).not.toContain('Your save is safe'); expect(said).not.toHaveBeenCalled()
    said.mockRestore()
  })
  it('opens with rules that load as it opens, and never without them', async () => {
    const wins = { id: 'rpg', version: 1, start: () => ({ wins: 0 }), apply: (s: { wins: number }) => ({ state: { wins: s.wins + 1 } }), tell: (s: { wins: number }) => `${s.wins} wins` }
    let there = true, asked = 0
    const Fight = () => { const { send, state, go } = useGame(); return createElement('button', { type: 'button', onClick: () => { send({ type: 'rpg/win' } as never); go('') } }, `Win ${state<{ wins: number }>('rpg')?.wins}`) }
    const rpg: Extension = { id: 'rpg', module: async () => { asked++; if (!there) throw new TypeError('Failed to fetch'); return wins }, screens: [{ path: 'rpg', title: 'The Hollow', load: async () => ({ default: Fight }) }] }
    // It plays, saves, and opens again where it was, on what's already on the device.
    const db = await open('farm', { extensions: [rpg] })
    await begin('farm'); await press('Menu'); await press('Save and go to the title')
    await open('farm', { db, extensions: [rpg], at: '/rpg' }); await press('Win 0')
    expect(text()).toContain('1 wins')
    const kept = async () => JSON.stringify(await Promise.all(db.tables.filter((t) => t.name !== 'notes').map((t) => t.toArray())))
    const before = await kept()
    expect(before).toContain('"wins":1')
    // The rules don't come. It says so, and there's no Continue to open the save without them.
    there = false
    const said = vi.spyOn(console, 'error').mockImplementation(() => {})
    await open('farm', { db, extensions: [rpg] })
    expect(text()).toContain('Your save is safe')
    expect(text()).not.toContain('Continue')
    expect(await kept()).toBe(before)
    there = true; asked = 0
    await press('Try again', 20)
    expect(asked).toBe(1)
    expect(text()).toContain('1 wins')
    expect(await kept()).toBe(before)
    // Something that loads and isn't a module is no better.
    await open('farm', { db, extensions: [{ id: 'rpg', module: async () => undefined as never }] })
    expect(text()).toContain('Your save is safe')
    said.mockRestore()
  })
  const hers =(name: string, steps: Piece<'scene'>['data']['steps']): Piece => ({ id: `heroine/mara/${name}`, kind: 'scene', source: 'stand-in', heroine: 'mara', data: { title: name, place: 'here', cast: ['mara'], steps } })
  const packed = async (...pieces: Piece[]) => (await buildPack({ game: 'farm', source: 'stand-in', release: 's9', pieces: [{ id: 'person/mara', kind: 'person', source: 'stand-in', data: { name: 'Mara' } }, ...pieces] })).files
  const start = async () => { await press('New game'); await type('Rook'); await press('That’s me') }

  it('runs her first chapter into her second, and lets a lost fight be tried again', async () => {
    let fights = 0
    const names: string[] = []
    const rpg: Extension = { id: 'rpg', battle: { fights: { opening: 'last-lift' }, load: async () => ({ default: ({ encounter, onDone }) => {
      const won = fights > 0
      names.push(encounter)
      return createElement('button', { onClick: () => { fights++; onDone({ encounter, won, fought: ['mara'], barSpent: {}, moments: [] }) } }, 'Strike')
    } }) } }
    const files = await packed(hers('opening-1', [{ say: 'her', line: 'It starts.' }]), hers('opening-2', [{ say: 'her', line: 'Behind me!' }, { battle: 'opening' }, { say: 'her', line: 'We won.' }, { earn: 'tier/met' }]))
    const db = await open('farm', { files, extensions: [rpg] })
    await start()
    expect(line()).toContain('It starts.')
    await press('Next')
    expect(line()).toContain('Behind me!')
    await press('Next')
    // Only the menu stays while a fight is on.
    expect([...document.querySelectorAll('.ue-tools button')].map((b) => b.getAttribute('aria-label') ?? b.textContent)).toEqual(['Menu'])
    await press('Strike')
    expect(text()).toContain('Get up and try again')
    await press('Get up'); await press('Strike')
    expect(line()).toContain('We won.')
    // The game's own name for it, there and back.
    expect(new Set(names)).toEqual(new Set(['last-lift']))
    await press('Next')
    expect(text()).toContain('You two have met')
    await settle(20)
    expect(((await openStore(db, 'me').load())!.save.state.story as StoryState).played.map((p) => p.answers)).toEqual([{}, { 'battle:opening': 'won' }])
  })
  it('leaves a lost fight for later at the title, and still in it', async () => {
    const rpg: Extension = { id: 'rpg', battle: { load: async () => ({ default: ({ encounter, onDone }) => createElement('button', { onClick: () => onDone({ encounter, won: false, fought: ['mara'], barSpent: {}, moments: [] }) }, 'Strike') }) } }
    const db = await open('farm', { files: await packed(hers('opening-1', [{ say: 'her', line: 'Behind me!' }, { battle: 'yard' }, { say: 'her', line: 'We won.' }])), extensions: [rpg] })
    await start(); await press('Next'); await press('Strike')
    await press('Come back to it later')
    // The title, and not the day: Life's day goes straight back to a scene that's open.
    expect(document.querySelector('.ue-title')).not.toBeNull()
    expect(button('Continue')).toBeTruthy()
    expect(((await openStore(db, 'me').load())!.save.state.story as StoryState).run?.scene).toBe('heroine/mara/opening-1')
  })
  it('has the fight read before the scene gets to it, and keeps her on screen if it still isn’t ready', async () => {
    const reads: string[] = []
    let ready: () => void = () => {}
    const rpg: Extension = { id: 'rpg', battle: { load: async () => {
      reads.push(line()); await new Promise<void>((r) => { ready = r })
      return { default: ({ encounter, onDone }) => createElement('button', { onClick: () => onDone({ encounter, won: true, fought: [], barSpent: {}, moments: [] }) }, 'Strike') }
    } } }
    await open('farm', { files: await packed(hers('opening-1', [{ say: 'her', line: 'Morning.' }]), hers('opening-2', [{ say: 'her', line: 'Behind you.' }, { battle: 'b' }, { say: 'her', line: 'That’s that.' }])), extensions: [rpg] })
    await start()
    expect(line()).toContain('Morning.')
    expect(reads).toHaveLength(1)
    await press('Next'); await press('Next')
    expect(document.querySelector('.ue-scene[data-fighting] .ue-figures')).not.toBeNull()
    expect(document.querySelector('.ue-wait')).toBeNull()
    expect(document.querySelector('.ue-soon')).not.toBeNull()
    await act(async () => ready()); await settle(20)
    await press('Strike')
    expect(line()).toContain('That’s that.')
    expect(reads).toHaveLength(1)
  })
  it('says where she works only when it’s hers', async () => {
    const people: Piece[] = [['anyone', 'the mill'], ['ines', 'the mill'], ['noa', 'the ferry']].map(([id, work]) => ({ id: `person/${id}`, kind: 'person', source: 'stand-in', data: { name: id!, work: work! } }) as Piece)
    const met = (id: string): Piece => ({ id: `heroine/${id}/met`, kind: 'scene', source: 'stand-in', heroine: id, data: { title: 'Met', place: 'here', cast: [id], steps: [{ narrate: 'Hello.' }] } })
    await open('farm', { files: await packed(...people, met('ines'), met('noa')) })
    await start()
    await press('Next'); await press('Someone else')
    expect([...document.querySelectorAll('.ue-card')].map((c) => c.textContent)).toEqual(['ines', 'noathe ferry'])
  })
  it('is silent until sound is switched on: nothing plays, loads or offers a control', async () => {
    const made = vi.fn(), asked: string[] = []
    vi.stubGlobal('AudioContext', class { constructor() { made() } })
    const files = { 'music/title': { path: 'music/title', sha256: '', bytes: 1, seconds: 1 } }
    let told: boolean | undefined, muted: boolean | undefined
    const tunes: Extension = { id: 'tunes', layers: async ({ hasSound }) => { told = hasSound; return { sounds: [{ index: { schema: 1, game: 'farm', source: 'stand-in', release: 'r', files }, read: async (p) => { asked.push(p); return new Uint8Array() } }] } } }
    const rpg: Extension = { id: 'rpg', battle: { load: async () => ({ default: ({ encounter, onDone }) => {
      const { sound, settings, set } = useGame()
      muted = settings.muted
      return createElement('button', { onClick: () => { set({ muted: false }); sound.play('effect/hit'); void sound.load(['music/title']); onDone({ encounter, won: true, fought: [], barSpent: {}, moments: [] }) } }, 'Strike')
    } }) } }
    await open('farm', { files: await packed(hers('met', [{ sound: 'music/title' }, { battle: 'b' }, { say: 'her', line: 'Quiet again.' }])), extensions: [tunes, rpg] })
    await start(); await press('Strike'); await press('Menu')
    expect(document.querySelector('.ue-settings')?.textContent).toContain('Words appear')
    expect(document.querySelector('.ue-settings')?.textContent).not.toMatch(/sound|music|places|effects/i)
    expect({ told, muted, made: made.mock.calls.length, asked }).toEqual({ told: false, muted: true, made: 0, asked: [] })
    vi.unstubAllGlobals()
  })
  it('plays music on the title, and hands it back after a fight', async () => {
    const asked: (string | undefined)[] = []
    class Quiet { state = 'running'; currentTime = 0; destination = {}; createGain() { return { gain: { value: 0, setTargetAtTime() {}, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} } } createOscillator() { return { frequency: {}, connect() {}, start() {}, stop() {} } }
      createBufferSource() { return { connect() {}, start() {}, stop() {} } } async decodeAudioData(b: ArrayBuffer) { asked.push(new TextDecoder().decode(b)); return {} } async resume() {} async suspend() {} async close() {} }
    vi.stubGlobal('AudioContext', Quiet)
    const files = Object.fromEntries(['music/title', 'music/tender', 'music/fight'].map((slot) => [slot, { path: slot, sha256: '', bytes: 1, seconds: 1 }]))
    const tunes: Extension = { id: 'tunes', layers: async () => ({ sounds: [{ index: { schema: 1, game: 'farm', source: 'stand-in', release: 'r', files }, read: async (p) => new TextEncoder().encode(p) }] }) }
    let heard: (slot: string | undefined) => void = () => {}
    const rpg: Extension = { id: 'rpg', battle: { load: async () => ({ default: ({ encounter, onDone }) => {
      const { sound } = useGame()
      heard = (slot) => sound.music(slot as `music/${string}`)
      return createElement('button', { onClick: () => { sound.music('music/fight'); onDone({ encounter, won: true, fought: [], barSpent: {}, moments: [] }) } }, 'Strike')
    } }) } }
    await open('farm', { files: await packed(hers('met', [{ sound: 'music/tender' }, { battle: 'b' }, { say: 'her', line: 'Quiet again.' }])), extensions: [tunes, rpg], sound: true })
    expect(asked).toEqual(['music/title'])
    await start(); await press('Strike')
    expect(line()).toContain('Quiet again.')
    // The scene never touched the fight's music while it was on, and took its own back at the end.
    expect(asked).toEqual(['music/title', 'music/fight', 'music/tender'])
    heard(undefined)
    vi.unstubAllGlobals()
  })
  it('goes on from a lost fight when the scene has words for it', async () => {
    const rpg: Extension = { id: 'rpg', battle: { load: async () => ({ default: ({ encounter, onDone }) => createElement('button', { onClick: () => onDone({ encounter, won: false, fought: [], barSpent: {}, moments: [] }) }, 'Fall') }) } }
    await open('farm', { files: await packed(hers('met', [{ battle: 'b', lost: [{ say: 'her', line: 'Up you get.' }] }])), extensions: [rpg] })
    await start(); await press('Fall')
    expect(line()).toContain('Up you get.')
  })
  it('takes pictures loaded on demand, and lets a track show a new tier its own way', async () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {})
    const drew: string[] = []
    const art: Extension = { id: 'art', layers: async (about) => ({ art: [{ source: 'stand-in', find: (key, slot) => { drew.push(`${key} ${about.person(slot.subject)?.name ?? ''}`); return slot.kind === 'portrait' ? { url: 'data:,drawn', width: 525, height: 700 } : undefined } }] }) }
    const broken: Extension = { id: 'broken', layers: async () => { throw new Error('offline') } }
    const life: Extension = { id: 'life', earned: { load: async () => ({ default: ({ tier, heroine, onDone }) => createElement('button', { onClick: onDone }, `${heroine} is now ${tier}`) }) } }
    await open('farm', { files: await packed(hers('met', [{ say: 'her', line: 'Not *that* one.' }, { earn: 'tier/met' }])), extensions: [art, broken, life] })
    await start()
    expect(document.querySelector('.ue-figure img')?.getAttribute('src')).toBe('data:,drawn')
    expect(drew.some((d) => d.startsWith('portrait/mara') && d.endsWith('Mara'))).toBe(true)
    expect(line()).toBe('Mara: Not that one.')
    expect(document.querySelector('.ue-line em')?.textContent).toBe('that')
    await press('Next'); await press('mara is now met')
    expect(document.querySelector('.ue-home')).not.toBeNull()
    quiet.mockRestore()
  })
  it('waits for a picture with a still shape, takes the small copy for a small frame, and holds a moment that isn’t approved', async () => {
    const file = (name: string, width: number) => ({ path: `files/${name}.webp`, sha256: '', bytes: 1, width, height: width * 4 / 3 }), full = { ...file('full', 1050), small: file('small', 264) }
    const pieces = hers('met', [{ say: 'her', line: 'Hm.' }, { show: { kind: 'splash', subject: 'her', look: 'opening-2' } }, { say: 'her', line: 'Oh.' }, { show: { kind: 'splash', subject: 'her', look: 'festival' } }, { narrate: 'It stops.' }])
    const high = await buildPack({ game: 'farm', source: 'authored', release: 'a1', pieces: [], art: { schema: 1, game: 'farm', source: 'authored', release: 'a1', files: { 'portrait/mara/spring/-': full } } })
    const asked: string[] = [], arrive: ((url: string) => void)[] = []
    const size = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ width: 90, height: 120 } as DOMRect)
    const drawn: Extension = { id: 'drawn', art: [{ source: 'stand-in', find: (key, slot) => (slot.kind === 'splash' ? { url: `data:,${key}`, width: 1, height: 1 } : undefined) }] }
    await open('farm', { files: new Map([...await packed(pieces), ...high.files]), extensions: [drawn], picture: (path) => { asked.push(path); return new Promise((done) => { arrive.push(done) }) } })
    await start()
    const her = () => [...document.querySelectorAll('.ue-figure img')].at(-1)?.getAttribute('src') ?? ''
    expect(asked).toContain('files/small.webp')
    await settle(200)
    expect(her()).toMatch(/^data:image\/svg/)
    await act(async () => { for (const done of arrive) done('blob:her') }); await settle()
    expect(her()).toBe('blob:her')
    // Her opening's picture isn't approved, so the scene goes on over its place. A festival's is drawn.
    await press('Next')
    expect(document.querySelector('.ue-show')).toBeNull()
    expect(document.querySelector('.ue-figures')?.hasAttribute('data-hidden')).toBe(false)
    await press('Next')
    expect(document.querySelector('.ue-show img')?.getAttribute('src')).toBe('data:,splash/mara/festival/-')
    expect(document.querySelector('.ue-figures')?.hasAttribute('data-hidden')).toBe(true)
    size.mockRestore()
  })
  it('keeps a screen that breaks away from the rest', async () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {})
    await open('farm', { at: '/bad', extensions: [{ id: 'bad', screens: [{ path: 'bad', title: 'Bad', load: async () => ({ default: () => { throw new Error('no') } }) }] }] })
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

describe('the menu, the settings and what the app adds', () => {
  const rpg: Extension = { id: 'rpg', menu: [{ at: 'record', title: 'The three of us', path: 'record' }, { at: 'heroines', title: { farm: 'Everyone', quest: 'The company', cyberpunk: 'The crew' }, path: 'rpg/all' }],
    screens: [{ path: 'rpg', title: 'The board', load: async () => ({ default: () => createElement('p', null, 'The board itself') }) }] }
  const places = () => [...document.querySelectorAll('.ue-menu nav button')].map((b) => b.textContent)
  /** Through her first scene, to the day. */
  const toTheDay = async (o: Parameters<typeof open>[1] = {}, game: Game = 'farm') => {
    const db = await open(game, o)
    await begin(game); await toChoice(); await settle(340)
    await press((document.querySelector('.ue-choices button') as HTMLButtonElement).textContent!)
    for (let i = 0; i < 20 && document.querySelector('.ue-scene'); i++) await press('Next')
    await press('You two have met')
    return db
  }
  it('has every place there is and none there isn’t, in the same order in every game', async () => {
    await toTheDay({ extensions: [rpg] }, 'quest')
    expect(document.querySelector('.ue-tools')).toBeNull()
    await press('Menu')
    expect(places()).toEqual(['The company', 'Journal', 'The three of us', 'The board', 'Settings', 'Title'])
    await press('The board')
    expect(text()).toContain('The board itself')
    expect(document.querySelector('.ue-menu-button')).toBeNull()
  })
  it('says the day in one corner unless the main screen does', async () => {
    const day = (own: boolean): Extension => ({ id: 'day', module: { id: 'day', version: 1, start: () => 1, apply: (s) => ({ state: s }), tell: () => 'Spring 12' }, screens: [{ path: 'day', title: 'Today', home: true, ...(own && { ownDay: true as const }), load: async () => ({ default: () => createElement('p', null, 'The street') }) }] })
    await toTheDay({ extensions: [day(false)] })
    expect(document.querySelector('.ue-day')?.textContent).toBe('Spring 12')
    await toTheDay({ extensions: [day(true)] })
    expect(document.querySelector('.ue-day')).toBeNull()
    expect(document.querySelector('.ue-menu-button')).not.toBeNull()
  })
  it('sets the text, the pace and the skip, and keeps them', async () => {
    const db = await toTheDay()
    await press('Menu'); await press('Settings')
    expect(document.querySelector('.ue-frame')?.getAttribute('data-size')).toBe('normal')
    await press('Largest'); await press('By themselves'); await press('Only what I’ve read')
    expect(document.querySelector('.ue-frame')?.getAttribute('data-size')).toBe('largest')
    expect((await db.notes.get('settings'))?.value).toMatchObject({ size: 'largest', auto: true, skip: 'read' })
    // Nothing here can buzz, and sound is parked, so neither has a switch.
    expect(document.querySelector('.ue-settings')?.textContent).not.toMatch(/buzz|sound/i)
    await press('When I tap'); await press('Back')
    await press('Next with her')
    expect(button('Skip').disabled).toBe(true)
  })
  it('asks who comes first when more than one story is released, and runs the game’s first scene into hers', async () => {
    const who = (id: string, party: number): Piece => ({ id: `person/${id}`, kind: 'person', source: 'stand-in', data: { name: id.toUpperCase(), party, work: `the ${id} works` } })
    const scene = (id: string, title: string, her?: string): Piece => ({ id, kind: 'scene', source: 'stand-in', ...(her && { heroine: her }), data: { title, place: 'here', cast: her ? [her] : [], steps: [{ narrate: `${title}.` }] } }) as Piece
    const pieces = [who('mara', 2), who('ines', 1), who('noa', 7), { id: 'release/parties', kind: 'release', source: 'stand-in', data: { parties: [1, 2] } } as Piece, scene('story/first-day', 'You arrive'),
      ...['mara', 'ines', 'noa'].flatMap((id) => [scene(`heroine/${id}/opening-1`, `${id} one`, id), scene(`heroine/${id}/opening-2`, `${id} two`, id)])]
    const { files } = await buildPack({ game: 'farm', source: 'stand-in', release: 's9', pieces }), title = () => document.querySelector('.ue-scene')?.getAttribute('aria-label')
    await open('farm', { files, opening: 'story/first-day' })
    await begin('farm')
    // In the order their parties join, and nobody whose story isn't out.
    expect([...document.querySelectorAll('.ue-cards button')].map((b) => b.textContent)).toEqual(['INESthe ines works', 'MARAthe mara works'])
    await press('Back'); await press('That’s me'); await press('MARA')
    expect(title()).toBe('You arrive')
    await press('Next'); await settle(30); expect(title()).toBe('mara one')
    await press('Next'); await settle(30); expect(title()).toBe('mara two')
  })
  it('marks a golden story for a developer, and never for a player', async () => {
    window.history.replaceState(null, '', '?dev=1')
    const db = await toTheDay()
    expect(text()).toContain('Stand-in story')
    window.history.replaceState(null, '', '/')
    await open('farm', { db, at: '/home' })
    expect(text()).toContain('Stand-in story')
    window.history.replaceState(null, '', '?dev=0')
    await open('farm', { db, at: '/home' })
    expect(text()).not.toContain('Stand-in story')
    window.history.replaceState(null, '', '/')
  })
  it('closes the door on a night, writes it in the journal, offers a talk, and says her perk in her own words', async () => {
    const her = { kind: 'scene', source: 'stand-in', heroine: 'mara' } as const, scene = (id: string, title: string, steps: Piece<'scene'>['data']['steps'], more: object = {}): Piece => ({ id, ...her, data: { title, place: 'here', cast: ['mara'], steps, ...more } })
    const pieces: Piece[] = [
      { id: 'person/mara', kind: 'person', source: 'stand-in', data: { name: 'Mara', party: 1 } }, { id: 'person/ines', kind: 'person', source: 'stand-in', data: { name: 'Ines', party: 1 } },
      { id: 'heroine/mara/perk/friend', kind: 'line', source: 'stand-in', heroine: 'mara', data: { say: 'her', line: 'Behind me, {name}. *Always.*' } },
      scene('heroine/mara/opening-1', 'Late', [{ say: 'her', line: 'Come in, then.' }, { door: true }, { earn: 'tier/friend' }, { note: '{her} left the light on.', thread: 'She’ll want it back, {name}.' }]),
      { ...scene('party/1/chat/two/1', 'About the soup', [{ say: 'mara', line: 'It was soup.' }, { say: 'ines', line: 'It was not.' }], { cast: ['mara', 'ines'], opens: { after: ['heroine/mara/opening-1'] } }), heroine: undefined } as unknown as Piece,
    ]
    const { files } = await buildPack({ game: 'farm', source: 'stand-in', release: 's9', pieces })
    await open('farm', { files })
    await begin('farm')
    expect(line()).toBe('Mara: Come in, then.')
    await press('Next')
    // Nothing on screen but the door: no line, no log, nobody.
    expect(document.querySelector('.ue-door')?.getAttribute('aria-label')).toBe('The door closes')
    expect([document.querySelector('.ue-box'), document.querySelector('.ue-figure:not([data-out])')]).toEqual([null, null])
    await press('Next'); await settle(30)
    expect(text()).toContain('“Behind me, Rook. Always.”')
    await press('Friends'); await press('Menu')
    expect(places()).toEqual(['Journal', 'Talks', 'Settings', 'Title'])
    expect(button('Talks, 1 new')).toBeTruthy()
    await press('Journal')
    expect(document.querySelector('.ue-threads')?.textContent).toBe('She’ll want it back, Rook.')
    expect(document.querySelector('.ue-journal q')?.textContent).toBe('Mara left the light on.')
    await press('Back'); await press('Menu'); await press('Talks')
    expect(text()).toContain('Mara and Ines · New')
    await press('About the soup'); await press('Next'); await press('Next'); await settle(30)
    await press('Menu'); await press('Talks')
    expect(text()).toContain('Mara and Ines · Heard')
  })
  it('closes the sheet on top when the phone goes back, and stays where it was', async () => {
    await toTheDay()
    await press('Menu'); await press('Settings'); await press('See them')
    expect(document.querySelector('[role="dialog"]')).not.toBeNull()
    await act(async () => { window.history.back() }); await settle(30)
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    expect(text()).toContain('Text size')
    // Closed by hand, its step goes too, so the next one back isn't spent on it.
    const before = JSON.stringify(window.history.state)
    await press('See them'); expect(JSON.stringify(window.history.state)).not.toBe(before)
    await press('Close'); await settle(30)
    expect(JSON.stringify(window.history.state)).toBe(before)
  })
  it('offers a new version on the title and nowhere else, once the save is down', async () => {
    const update = vi.fn(), app = { update }
    const db = await toTheDay({ app })
    expect(text()).not.toMatch(/update|version/i)
    await press('Menu'); expect(text()).not.toMatch(/update|version/i)
    await press('Title')
    expect(update).not.toHaveBeenCalled()
    await press('Update to the new version')
    expect(update).toHaveBeenCalledOnce()
    expect((await openStore(db, 'me').load())!.save.state.story).toMatchObject({ played: [{}] })
  })
  it('offers to save online, and never asks for it', async () => {
    const signIn = vi.fn(), signOut = vi.fn(), account = { ready: true, signedIn: false, signIn, signOut }
    await open('farm', { app: { account } })
    await press('Sign in to save online')
    expect(signIn).toHaveBeenCalledOnce()
    expect(button('New game').disabled).toBe(false)
    await open('farm', { app: { account: { ...account, signedIn: true, name: 'Rook' }, install: { how: 'share', ask() {} } } })
    expect(text()).not.toContain('Sign in')
    await press('Settings')
    expect(text()).toMatch(/Signed in as Rook.*Add to Home Screen/)
    await press('Sign out')
    expect(signOut).toHaveBeenCalledOnce()
  })
  it('offers no sign-in while there’s nowhere online to save, and never calls that being offline', async () => {
    const signIn = vi.fn(), signOut = vi.fn(), account = { ready: true, signedIn: false, later: true, signIn, signOut }
    const db = await toTheDay({ app: { account } })
    await press('Menu'); await press('Title')
    expect(text()).toContain('Saved on this device')
    expect(text()).not.toMatch(/sign in|online|offline/i)
    await press('Settings')
    expect(text()).toContain('This comes later. Your game is kept on this device.')
    expect(text()).not.toMatch(/sign in/i)
    // Somebody who signed in before can still sign out, and is told the same.
    await open('farm', { db, app: { account: { ...account, signedIn: true, name: 'Rook' } } })
    expect(text()).toContain('Saved on this device')
    expect(text()).not.toMatch(/offline|saving/i)
    await press('Settings'); await press('Sign out')
    expect(signOut).toHaveBeenCalledOnce()
  })
  it('wears any theme without knowing its name', async () => {
    await open('farm', { theme: 'quest' })
    expect(document.querySelector('.ue-frame')?.getAttribute('data-game')).toBe('quest')
    expect(text()).toContain('Uma Test')
    const css = readFileSync('src/react/engine.css', 'utf8'), [tokens, rest] = [css.slice(0, css.indexOf('.ue-frame[data-size')), css.slice(css.indexOf('.ue-frame[data-size'))]
    // A mask's black is how much shows, not a colour.
    const own = rest.split('\n').flatMap((l) => l.replace(/(?:-webkit-)?mask:[^;]*;/g, '').match(/#[0-9a-f]{3,8}\b|\b(?:rgb|hsl)a?\((?!from)[^)]*\)|(?<![\w-])(?:black|white)\b(?!-)|\bfont-family:(?! var)[^;]*/gi) ?? [])
    expect(own).toEqual([])
    const names = [...rest.matchAll(/var\((--ue-[\w-]+)/g)].map((m) => m[1]!).filter((n) => !['--ue-her'].includes(n))
    for (const name of new Set(names)) expect(tokens, name).toContain(`${name}:`)
    for (const theme of ['farm', 'quest', 'cyberpunk']) {
      const file = readFileSync(`themes/${theme}.css`, 'utf8')
      for (const name of ['night', 'ink', 'soft', 'accent', 'on-accent', 'panel', 'panel-edge', 'plate', 'display', 'body', 'round', 'air-colour']) expect(file, `${theme} sets ${name}`).toContain(`--ue-${name}:`)
    }
  })
  it('opens on the game’s own scene, and on the first Heroine’s when that isn’t written', async () => {
    const met = (id: string, title: string): Piece => ({ id: `heroine/${id}/met`, kind: 'scene', source: 'stand-in', data: { title, place: 'here', cast: [id], steps: [{ narrate: 'Hello.' }] } })
    const files = (await buildPack({ game: 'farm', source: 'stand-in', release: 's9', pieces: [...['ines', 'noa'].map((id): Piece => ({ id: `person/${id}`, kind: 'person', source: 'stand-in', data: { name: id } })), met('ines', 'First'), met('noa', 'Second')] })).files
    for (const [opening, title] of [['heroine/noa/met', 'Second'], ['heroine/noa/nothing', 'First'], [undefined, 'First']] as const) {
      await open('farm', { files, ...(opening && { opening }) })
      await begin('farm')
      expect(document.querySelector('.ue-scene')?.getAttribute('aria-label')).toBe(title)
      expect(document.querySelector('[data-heroine]')?.getAttribute('data-heroine')).toBe(title === 'First' ? 'ines' : 'noa')
    }
  })
})

describe('two games that went different ways', () => {
  /** A server that already has another device's game on it. */
  async function twoGames() {
    const db = new GameDatabase('farm', `app-${n++}`)
    await open('farm', { db }); await begin('farm')
    const mine = (await openStore(db, 'me').load())!.save
    let online: CloudSave = { revision: 7, device: 'tablet', save: { ...mine, id: 'save-tablet', device: 'tablet', player: { name: 'Wren' } } }
    vi.stubGlobal('fetch', vi.fn(async (_url: string, init: RequestInit = {}) => {
      if (init.method === 'PUT') {
        const next = JSON.parse(String(init.body)) as CloudSave
        if (next.revision !== online.revision) return new Response('{}', { status: 409 })
        online = { ...next, revision: online.revision + 1 }
      }
      return new Response(JSON.stringify(online))
    }))
    await open('farm', { db, cloud: true }); await settle(20)
    return { db, online: () => online }
  }
  afterEach(() => { vi.unstubAllGlobals() })
  it('shows both, with how far each has come, and keeps the one not picked', async () => {
    const { db, online } = await twoGames()
    const cards = [...document.querySelectorAll('.ue-two button')].map((b) => b.textContent ?? '')
    expect(cards).toHaveLength(2)
    expect(document.querySelector('.ue-close')).toBeNull()
    expect(cards[0]).toMatch(/On this device.*Rook.*0 scenes finished.*Played/)
    expect(cards[1]).toMatch(/On your other device.*Wren.*0 scenes finished.*Played/)
    for (const card of cards) expect(card).toContain(SAMPLES.farm.met.title)
    await press('On your other device', 20)
    expect(document.querySelector('.ue-two')).toBeNull()
    expect((await openStore(db, 'me').load())!.save.player.name).toBe('Wren')
    expect(await openStore(db, 'me').copies()).toMatchObject([{ why: 'other-device', save: { player: { name: 'Rook' } } }])
  })
  it('sends this one over the other when it’s the pick, and keeps the other here', async () => {
    const { db, online } = await twoGames()
    await press('On this device', 20)
    expect(online().save!.player.name).toBe('Rook')
    expect(await openStore(db, 'me').copies()).toMatchObject([{ why: 'other-device', save: { player: { name: 'Wren' } } }])
  })
  it('goes online as the game is put away, and not at every line', async () => {
    const { db, online } = await twoGames()
    await press('On this device', 20)
    const sent = online().save!.seq
    await press('Continue'); await press('Next', 20)
    const here = (await openStore(db, 'me').load())!.save.seq
    expect(here).toBeGreaterThan(sent)
    expect(online().save!.seq).toBe(sent)
    const seen = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
    document.dispatchEvent(new Event('visibilitychange')); await settle(20)
    seen.mockRestore()
    expect(online().save!.seq).toBe(here)
  })
})

describe('the frame and the pace', () => {
  it('says to turn an upright phone, for a moment, and plays on either way', async () => {
    const { innerWidth, innerHeight } = window
    Object.assign(window, { innerWidth: 390, innerHeight: 844 })
    await open('farm')
    expect(document.querySelector('.ue-turn-hint')?.textContent).toBe('Turn your phone sideways')
    expect(button('New game').disabled).toBe(false)
    await act(async () => { Object.assign(window, { innerWidth: 844, innerHeight: 390 }); window.dispatchEvent(new Event('resize')) })
    expect(document.querySelector('.ue-turn-hint')).toBeNull()
    Object.assign(window, { innerWidth, innerHeight })
  })
  it('turns on an upright phone, safe areas included', () => {
    expect(frameLayout(390, 844, { top: 59, right: 0, bottom: 34, left: 0 })).toMatchObject({ turned: true, width: 844, height: 390, insets: { left: 59, right: 34, top: 0, bottom: 0 } })
    expect(frameLayout(844, 390)).toMatchObject({ turned: false, width: 844, height: 390 })
  })
  it('leans on a starred word, and leaves a lone star alone', () => {
    expect(emphasis('*Twice!* he said, 5 * 3 *times*')).toEqual([{ text: 'Twice!', lean: true }, { text: ' he said, 5 * 3 ', lean: false }, { text: 'times', lean: true }])
    expect(unstarred('a *b* c')).toBe('a b c')
  })
  it('rests after a sentence, and not at the end of the line', () => {
    const at = beatsOf('No. Go.')
    expect(at[3]! - at[2]!).toBeGreaterThan(5)
    expect(at.at(-1)! - at.at(-2)!).toBe(1)
    expect(autoWait('x'.repeat(500))).toBeLessThanOrEqual(5000)
  })
})
