// @vitest-environment jsdom
import 'fake-indexeddb/auto'
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { buildPack, checkPieces, GAMES, memoryFiles, type Game, type CloudSave, type Piece, type StoryState } from '../index.js'
import { GameDatabase, openStore } from '../device/index.js'
import { samplePack, samplePieces, SAMPLES } from '../sample.js'
import { frameLayout, GameApp, useGame, type Extension, type GameWords } from './index.js'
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
async function open(game: Game, { db = new GameDatabase(game, `app-${n++}`), at = '/', extensions = [] as Extension[], files = new Map<string, Uint8Array>(), sound = undefined as boolean | undefined, cloud = false } = {}) {
  await act(async () => { root?.unmount() })
  const box = document.body.appendChild(document.createElement('div'))
  root = createRoot(box)
  const { ref, read } = await samplePack(game)
  await db.notes.put({ key: 'settings', value: { text: 'whole', still: true } })
  await act(async () => {
    root!.render(createElement(MemoryRouter, { initialEntries: [at] }, createElement(Routes, null, createElement(Route, { path: '/*', element: createElement(GameApp, { game, words, extensions, owner: 'me', headers: async () => ({}), sample: { ref, read }, ...(sound !== undefined && { sound }),
      open: { db, cloud, files: { read: memoryFiles(files), picture: async (p) => p } } }) }))))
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
    expect(save).toMatchObject({ game, family: `${game}-v1`, player: { name: 'Rook', pronouns: 'she' } })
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
    await open('farm', { db, extensions: [rpg], at: '/rpg' })
    expect(text()).toContain('Into the dark')
  })
  const hers = (name: string, steps: Piece<'scene'>['data']['steps']): Piece => ({ id: `heroine/mara/${name}`, kind: 'scene', source: 'stand-in', heroine: 'mara', data: { title: name, place: 'here', cast: ['mara'], steps } })
  const packed = async (...pieces: Piece[]) => (await buildPack({ game: 'farm', source: 'stand-in', release: 's9', pieces: [{ id: 'person/mara', kind: 'person', source: 'stand-in', data: { name: 'Mara' } }, ...pieces] })).files
  const start = async () => { await press('New game'); await type('Rook'); await press('That’s me'); await press('Mara') }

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
    await press('New game'); await type('Rook'); await press('That’s me')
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

describe('two games that went different ways', () => {
  /** A server that already has another device's game on it. */
  async function twoGames() {
    const db = new GameDatabase('farm', `app-${n++}`)
    await open('farm', { db }); await begin('farm')
    const mine = (await openStore(db, 'me').load())!.save
    let online: CloudSave = { revision: 7, device: 'tablet', save: { ...mine, id: 'save-tablet', device: 'tablet', player: { name: 'Wren', pronouns: 'they' } } }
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
