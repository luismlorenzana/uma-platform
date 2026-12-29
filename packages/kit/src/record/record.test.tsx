// @vitest-environment jsdom
// The record the three games share: three test games on one account, each lighting its own two sides, against an API that keeps the
// record by the same rules as the real one (apps/api, prism).
import 'fake-indexeddb/auto'
import { buildPack, ENDING, fillSides, GAMES, memoryFiles, readRecord, readSides, sideScene, TRUE_ENDING, unlitRecord, type Game, type Module, type Piece, type SharedRecord } from '@luismlorenzana/uma-engine'
import { GameDatabase } from '@luismlorenzana/uma-engine/device'
import { useGame, type Extension, type GameWords } from '@luismlorenzana/uma-engine/react'
import { samplePieces } from '@luismlorenzana/uma-engine/sample'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GameShell } from '../game/index.js'
import { playedShare, type Sides } from './index.js'
import { RECORD_URL, RecordStore, type RecordOptions } from './store.js'

vi.mock('firebase/app', () => ({ getApps: () => [], initializeApp: () => ({}) }))
vi.mock('firebase/auth', () => {
  const auth = { currentUser: { uid: 'u1', displayName: 'Wren', email: '', getIdToken: async () => 'token-u1' }, authStateReady: async () => {} }
  return {
    getAuth: () => auth, getRedirectResult: async () => null, GoogleAuthProvider: class { setCustomParameters() {} },
    onAuthStateChanged: (_: unknown, tell: (user: unknown) => void) => { queueMicrotask(() => tell(auth.currentUser)); return () => {} }, signInWithRedirect: async () => {}, signOut: async () => {},
  }
})

/** One record for each account. `down` is a phone with no signal. */
class Api {
  game: Game = 'farm'
  records = new Map<string, SharedRecord>()
  asked: string[] = []
  down = false
  readonly fetch = async (url: string | URL | Request, init: RequestInit = {}): Promise<Response> => {
    const at = String(url)
    if (at === '/api/access' && new Headers(init.headers).get('authorization') === 'Bearer token-u1') {
      return Response.json({ game: this.game, uid: 'u1' })
    }
    if (!at.startsWith(RECORD_URL)) return new Response('', { status: 404 })
    if (this.down) throw new TypeError('offline')
    const who = new Headers(init.headers).get('authorization'), game = at.slice(RECORD_URL.length + 1)
    this.asked.push(`${init.method ?? 'GET'} ${game}`.trim())
    if (!who) return new Response('', { status: 401 })
    const record = this.records.get(who) ?? unlitRecord()
    if (init.method !== 'PUT') return Response.json(record)
    const said = readSides(JSON.parse(String(init.body)))
    if (!said) return new Response('', { status: 400 })
    const next = fillSides(record, game as Game, said, '2027-01-01T00:00:00.000Z')
    this.records.set(who, next)
    return Response.json(next)
  }
}

describe('what one game keeps', () => {
  const memory = () => { const kept = new Map<string, string>(); return { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => { kept.set(k, v) } } }
  const store = (api: Api, more: Partial<RecordOptions> = {}) => new RecordStore({ game: 'farm', owner: 'u1', headers: async () => ({ Authorization: 'Bearer a' }), fetch: api.fetch as typeof fetch, storage: memory(), quiet: 0, ...more })
  it('keeps what it’s told while it’s offline, and sends where it stands once it’s back', async () => {
    const api = new Api(), storage = memory(), phone = store(api, { storage })
    api.down = true
    phone.report({ heart: 0.4 }); phone.report({ heart: 0.7, deed: 0.1 })
    await phone.sync()
    expect(phone.look()).toMatchObject({ from: 'device', record: { sides: { farm: { heart: { progress: 0.7 }, deed: { progress: 0.1 } } } } })
    // The app is closed, and opened again with a signal.
    phone.close()
    api.down = false
    const again = store(api, { storage })
    expect(again.look().record.sides.farm.heart.progress).toBe(0.7)
    await again.sync()
    expect(api.asked).toEqual(['PUT farm'])
    expect(api.records.get('Bearer a')!.sides.farm).toEqual({ heart: { progress: 0.7 }, deed: { progress: 0.1 } })
    expect(again.look().from).toBe('shared')
    // Nothing new to say, so it only listens.
    await again.sync()
    expect(api.asked).toEqual(['PUT farm', 'GET'])
  })
  it('never empties a side, and sends again what the API lost', async () => {
    const api = new Api(), phone = store(api)
    phone.report({ heart: 1 }); await phone.sync()
    phone.report({ heart: 0.2 })
    expect(phone.look().record.sides.farm.heart).toMatchObject({ progress: 1, lit: expect.any(String) })
    api.records.clear()
    await phone.sync()
    expect(api.records.get('Bearer a')!.sides.farm.heart.progress).toBe(1)
  })
  it('sends what came in while it was asking', async () => {
    const api = new Api(), phone = store(api, { quiet: 60_000 })
    phone.report({ heart: 0.3 })
    const asking = phone.sync()
    phone.report({ heart: 0.6 })
    await asking
    expect(api.records.get('Bearer a')!.sides.farm.heart.progress).toBe(0.6)
    phone.close()
  })
  it('asks nothing of anybody while nobody’s signed in, and keeps each account’s own', async () => {
    const api = new Api(), storage = memory(), guest = store(api, { owner: 'guest', headers: async () => ({}), storage })
    guest.report({ deed: 1 }); await guest.sync()
    expect(api.asked).toEqual([])
    expect(guest.look().record.sides.farm.deed.progress).toBe(1)
    expect(store(api, { owner: 'u2', storage }).look().record).toEqual(unlitRecord())
  })
  it('starts dark from a copy it can’t read, or with nowhere to keep one', () => {
    const broken = { getItem: () => '{', setItem: () => { throw new Error('full') } }, phone = store(new Api(), { storage: broken })
    expect(phone.look().record).toEqual(unlitRecord())
    phone.report({ heart: 0.5 })
    expect(phone.look().record.sides.farm.heart.progress).toBe(0.5)
    phone.close()
  })
  it('counts a list of scenes', () => {
    const state = { story: { played: [{ scene: 'story/act-1/end' }] } }
    expect([playedShare({ state }, ['story/act-1/end', 'story/act-2/end']), playedShare({ state }, []), playedShare({ state: {} }, ['story/act-1/end'])]).toEqual([0.5, 0, 0])
  })
})

// A test game: a page of buttons that fill its sides, and scenes for what they light.
type Filled = { heart: number; deed: number }
type Fill = { type: 'trial/fill'; side: keyof Filled; to: number }
const trial: Module<Filled, Fill> = { id: 'trial', version: 1, start: () => ({ heart: 0, deed: 0 }), apply: (state, { side, to }) => ({ state: { ...state, [side]: to } }) }
const filled = (state: Readonly<Record<string, unknown>>) => (state.trial as Filled | undefined) ?? { heart: 0, deed: 0 }
const sides: Sides = { heart: ({ state }) => filled(state).heart, deed: ({ state }) => filled(state).deed }
const load = async () => ({ default: sides })
function Bench() {
  const { send, session, go } = useGame()
  const fill = (side: keyof Filled, to: number) => { send({ type: 'trial/fill', side, to } as Fill) }
  return <><p>The bench</p>{(['heart', 'deed'] as const).map((side) => <button type="button" key={side} onClick={() => fill(side, 1)}>{`Light the ${side}`}</button>)}
    <button type="button" onClick={() => fill('heart', 0.5)}>Half the heart</button>
    <button type="button" onClick={() => { void session.play(ENDING).then(() => go('scene')) }}>End it</button></>
}
const bench: Extension = { id: 'trial', module: trial, screens: [{ path: 'bench', title: 'The bench', load: async () => ({ default: Bench }), home: true, menu: false }] }
const SCENES = { [sideScene('heart')]: 'A lamp nobody lit', [sideScene('deed')]: 'A door nobody shut', [ENDING]: 'The end of it', [TRUE_ENDING]: 'All of it' }
const words: GameWords = { title: 'The test game', tagline: '', office: 'the tester', askName: 'Name?', askHeroine: 'Who?', begin: 'New game',
  tiers: { met: 'You two have met', friend: 'Friends', trusted: 'Trusted', dating: 'Together', 'true-love': 'Promised' } }

const settle = async (ms = 0) => { for (let i = 0; i < 5; i++) await act(async () => { await new Promise((r) => setTimeout(r, i ? 0 : ms)) }) }
const text = () => document.body.textContent ?? ''
const button = (label: string) => [...document.querySelectorAll('button')].find((b) => !b.disabled && (b.getAttribute('aria-label') ?? b.textContent ?? '').includes(label))
const until = async <T,>(what: string, look: () => T): Promise<NonNullable<T>> => { for (let i = 0; i < 150; i++) { const found = look(); if (found) return found; await settle(20) } throw new Error(`${what} never came: ${text().slice(0, 300)}`) }
const press = async (label: string) => { const found = await until(`"${label}"`, () => button(label)); await act(async () => found.click()); await settle(10) }
const scene = () => document.querySelector('.ue-scene')?.getAttribute('aria-label')
/** Through the scene that's on, to whatever comes after it. */
const through = async () => {
  for (let i = 0; i < 200 && scene(); i++) {
    const answer = document.querySelector<HTMLButtonElement>('.ue-choices button'), on = answer ?? button('Next') ?? button('Show the whole')
    if (answer) await settle(340)
    if (on) await act(async () => on.click())
    await settle(answer ? 300 : 5)
  }
}
const lit = () => [...document.querySelectorAll('[data-side][data-lit]')].map((g) => g.getAttribute('data-side')).sort()

describe('three games and one account', () => {
  let root: Root | undefined, api: Api
  beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
    Object.defineProperty(HTMLImageElement.prototype, 'decode', { value: async () => {}, configurable: true })
    localStorage.clear()
    api = new Api(); vi.stubGlobal('fetch', api.fetch)
  })
  afterEach(async () => {
    await act(async () => root?.unmount()); root = undefined; document.body.innerHTML = ''
    for (const game of GAMES) await new GameDatabase(game).delete()
    vi.unstubAllGlobals()
  })
  async function open(game: Game, { without = [] as string[] } = {}) {
    await act(async () => root?.unmount())
    document.body.innerHTML = '<div id="root"></div>'
    root = createRoot(document.getElementById('root')!)
    api.game = game
    const place = samplePieces(game).find((p) => p.kind === 'place')!.id.slice('place/'.length)
    const scenes = Object.entries(SCENES).filter(([id]) => !without.includes(id)).map(([id, title]) => ({ id, kind: 'scene', source: 'stand-in', data: { title, place, cast: [], steps: [{ narrate: `${title}.` }] } }) as unknown as Piece)
    const { ref, files } = await buildPack({ game, source: 'stand-in', release: 'sample-1', pieces: [...samplePieces(game), ...scenes] })
    await act(async () => { root!.render(<MemoryRouter><Routes><Route path="/*" element={<GameShell game={game} words={words} extensions={[bench]} record={load} packs={{ standIn: ref }} open={{ files: { read: memoryFiles(files), picture: async () => '' } }} firebase={{ apiKey: 'k', authDomain: 'test.example', projectId: 'p' }} />} /></Routes></MemoryRouter>) })
    await settle(20)
  }
  /** A new game, through its opening, to the bench. */
  async function begin(game: Game, more?: { without: string[] }) {
    await open(game, more)
    await press('New game')
    await act(async () => { const input = document.querySelector('input')!; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, 'Rook'); input.dispatchEvent(new Event('input', { bubbles: true })) })
    await press('That’s me'); await until('The opening', scene); await through()
    await act(async () => { (await until('What it gave', () => [...document.querySelectorAll<HTMLButtonElement>('.ue-root button')].find((b) => b.querySelector('b')))).click() })
    await until('The bench', () => button('End it'))
  }
  const look = async () => { await press('Menu'); await press('The light'); await until('The record', () => document.querySelector('[data-side]')) }
  const leave = async () => { await press('Back'); await until('The menu, or the bench', () => button('End it') ?? button('Journal')); if (!button('End it')) { await press('Back'); await until('The bench', () => button('End it')) } }

  it('light one record, see the same one in each, and open the true ending only when it’s whole', async () => {
    const seen: (string | null)[][] = []
    for (const game of GAMES) {
      await begin(game)
      await press('Light the heart')
      // Its beat comes by itself, once, and the game goes on.
      await until('The heart’s beat', () => scene() === SCENES['record/heart']); await through()
      await until('The bench again', () => button('End it')); await settle(60)
      expect(scene()).toBeUndefined()
      if (game !== GAMES.at(-1)) { await press('Light the deed'); await until('The deed’s beat', () => scene() === SCENES['record/deed']); await through(); await until('The bench again', () => button('End it')) }
      // Its own ending first. Even so, the record isn't whole yet.
      await press('End it'); await until('The ending', () => scene() === SCENES[ENDING]); await through()
      await until('The bench again', () => button('End it'))
      await until('Its report', () => api.records.get('Bearer token-u1')?.sides[game].heart.progress === 1)
      await look()
      seen.push(lit())
      expect(button('Follow it')).toBeUndefined()
      await leave()
    }
    const all = GAMES.flatMap((game) => [`${game}/deed`, `${game}/heart`]), last = `${GAMES.at(-1)}/deed`
    expect(seen).toEqual([all.slice(0, 2), all.slice(0, 4), all.filter((side) => side !== last)].map((l) => [...l].sort()))

    // The sixth side, and every game has the way on.
    await press('Light the deed'); await until('The deed’s beat', () => scene() === SCENES['record/deed']); await through()
    await until('The bench again', () => button('End it'))
    await until('The whole record', () => GAMES.every((game) => readRecord(api.records.get('Bearer token-u1')).sides[game].deed.progress === 1))
    for (const game of GAMES) {
      await open(game); await press('Continue'); await until('The bench', () => button('End it'))
      await look()
      await until('All six', () => lit().length === 6)
      expect(lit()).toEqual([...all].sort())
      await press('Follow it'); await until('The true ending', () => scene() === SCENES[TRUE_ENDING]); await through()
      await until('The game again', () => !scene() && (button('End it') ?? document.querySelector('[data-side]')))
      if (button('End it')) await look()
      expect(button('Follow it')).toBeUndefined()
    }
  }, 120_000)

  it('goes on in a pack with none of its scenes, and offline', async () => {
    // The account check is online. The record goes offline as soon as that check succeeds.
    api.down = true
    await begin('quest', { without: Object.keys(SCENES).filter((id) => id !== ENDING) })
    await press('Half the heart'); await settle(30)
    await press('Light the deed'); await settle(60)
    expect(scene()).toBeUndefined()
    await look()
    expect(lit()).toEqual(['quest/deed'])
    expect(text()).toContain('Hearts: halfway')
    expect(text()).toContain('once you’re online')
    // The signal comes back while the game is open.
    api.down = false
    api.records.set('Bearer token-u1', fillSides(unlitRecord(), 'farm', { heart: 1 }, '2027-01-01T00:00:00.000Z'))
    await act(async () => { window.dispatchEvent(new Event('online')) })
    await until('The other game’s side', () => lit().length === 2)
    expect(api.records.get('Bearer token-u1')!.sides.quest).toMatchObject({ heart: { progress: 0.5 }, deed: { progress: 1 } })
    expect(text()).not.toContain('once you’re online')
  }, 60_000)

  it('isn’t in a game that takes no part', async () => {
    document.body.innerHTML = '<div id="root"></div>'
    root = createRoot(document.getElementById('root')!)
    const { ref, files } = await buildPack({ game: 'farm', source: 'stand-in', release: 'sample-1', pieces: samplePieces('farm') })
    await act(async () => { root!.render(<MemoryRouter initialEntries={['/menu']}><Routes><Route path="/*" element={<GameShell game="farm" words={words} extensions={[]} sample={{ ref, read: memoryFiles(files) }} firebase="local" />} /></Routes></MemoryRouter>) })
    await settle(40)
    expect(text()).not.toContain('The light')
    expect(api.asked).toEqual([])
  })
})
