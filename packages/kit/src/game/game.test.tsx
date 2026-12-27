// @vitest-environment jsdom
// The shell as a game mounts it: a whole opening in each game, then who owns the game as people sign in and out, and what a
// new version may and may not do.
import 'fake-indexeddb/auto'
import { GAMES, type Game } from '@luismlorenzana/uma-engine'
import { GameDatabase, GUEST } from '@luismlorenzana/uma-engine/device'
import type { GameWords } from '@luismlorenzana/uma-engine/react'
import { samplePack } from '@luismlorenzana/uma-engine/sample'
import { playOpening } from '@luismlorenzana/uma-engine/testing'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { appUpdateLifecycle, type RegisterSW } from '../places/update-lifecycle.js'
import { gamePwa } from '../pwa/index.js'
import { ARRIVING } from '../checks/playthrough.js'
import { askForApi } from './has-api.js'
import { GameShell, type GameShellProps } from './index.js'

type Listener = (user: { uid: string; displayName: string; email: string; getIdToken(): Promise<string> } | null) => void
const google = vi.hoisted(() => ({ user: null as { uid: string; displayName: string } | null, tell: undefined as Listener | undefined, asked: 0 }))
vi.mock('firebase/app', () => ({ getApps: () => [], initializeApp: () => ({}) }))
vi.mock('firebase/auth', () => {
  const auth = { get currentUser() { return google.user && { ...google.user, email: '', getIdToken: async () => `token-${google.user!.uid}` } }, authStateReady: async () => {} }
  return {
    getAuth: () => auth, getRedirectResult: async () => null, GoogleAuthProvider: class { setCustomParameters() {} },
    onAuthStateChanged: (_: unknown, tell: Listener) => { google.tell = tell; queueMicrotask(() => tell(auth.currentUser)); return () => {} },
    signInWithRedirect: async () => { google.asked++ }, signOut: async () => { google.user = null; google.tell?.(null) },
  }
})

const words: GameWords = { title: 'The test game', tagline: '', office: 'the tester', askName: 'Name?', askHeroine: 'Who?', begin: 'New game',
  tiers: { met: 'You two have met', friend: 'Friends', trusted: 'Trusted', dating: 'Together', 'true-love': 'Promised' } }
const firebase = { apiKey: 'k', authDomain: 'test.example', projectId: 'p' }
const settle = async (ms = 0) => { for (let i = 0; i < 5; i++) await act(async () => { await new Promise((r) => setTimeout(r, i ? 0 : ms)) }) }
const text = () => document.body.textContent ?? ''
const press = async (label: string) => {
  for (let i = 0; i < 100; i++) {
    const found = [...document.querySelectorAll('button')].find((b) => !b.disabled && (b.getAttribute('aria-label') ?? b.textContent ?? '').includes(label))
    if (found) { await act(async () => found.click()); await settle(10); return }
    await settle(20)
  }
  throw new Error(`No button "${label}" in: ${text().slice(0, 300)}`)
}
const until = async (what: string, look: () => unknown) => { for (let i = 0; i < 100; i++) { if (look()) return; await settle(20) } throw new Error(`${what} never came: ${text().slice(0, 300)}`) }

let root: Root | undefined
let online: Record<string, { revision: number; device: string; save: { player: { name: string } } | null }>
let calls: { who: string | null; method: string }[]
/** What the site has behind /api: this game's API, nobody, or no signal at all. */
let behind: 'api' | 'nobody' | 'no signal'
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
  Object.defineProperty(HTMLImageElement.prototype, 'decode', { value: async () => {}, configurable: true })
  localStorage.clear()
  Object.assign(google, { user: null, tell: undefined, asked: 0 }); online = {}; calls = []; behind = 'api'
  // Each account has a save of its own, as on the real API, and nobody else gets in.
  vi.stubGlobal('fetch', async (url: string, init: RequestInit = {}) => {
    if (behind === 'no signal') throw new TypeError('offline')
    if (behind === 'nobody') return new Response('<title>Page Not Found</title>', { status: 404, headers: { 'content-type': 'text/html' } })
    if (url === '/api/health') return Response.json({ ok: true, game: opened, build: 'test' })
    if (url !== '/api/save') return new Response('', { status: 404 })
    const who = new Headers(init.headers).get('authorization')
    calls.push({ who, method: init.method ?? 'GET' })
    if (!who) return new Response('', { status: 401 })
    const now = online[who] ?? { revision: 0, device: '', save: null }
    if (init.method !== 'PUT') return Response.json(now)
    const next = JSON.parse(String(init.body)) as typeof now
    if (next.revision !== now.revision) return new Response('', { status: 409 })
    return Response.json(online[who] = { ...next, revision: now.revision + 1 })
  })
})
afterEach(async () => {
  await act(async () => root?.unmount()); root = undefined; document.body.innerHTML = ''
  for (const game of GAMES) await new GameDatabase(game).delete()
  vi.unstubAllGlobals()
})

let opened: Game | undefined
async function open(game: Game, props: Partial<GameShellProps> = {}) {
  opened = game
  await act(async () => root?.unmount())
  document.body.innerHTML = '<div id="root"></div>'
  root = createRoot(document.getElementById('root')!)
  const { ref, read } = await samplePack(game)
  await act(async () => { root!.render(<MemoryRouter><Routes><Route path="/*" element={<GameShell game={game} words={words} extensions={[]} sample={{ ref, read }} firebase={firebase} {...props} />} /></Routes></MemoryRouter>) })
  await settle(20)
}
const begin = async (name: string) => {
  await press('New game')
  await act(async () => { const input = document.querySelector('input')!; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, name); input.dispatchEvent(new Event('input', { bubbles: true })) })
  await press('That’s me'); await until('The scene', () => document.querySelector('.ue-scene'))
}
const owners = async (game: Game) => (await new GameDatabase(game).saves.toArray()).map((r) => [r.owner, r.save.player.name])

describe.each(GAMES)('%s, on the shell', (game) => {
  it('plays from the title through a new game and its first scene, to the menu and back', async () => {
    const played = await playOpening({ open: () => open(game), settle, act: async (work) => { await act(async () => work()) } })
    expect(played).toMatchObject({ cameBackAt: played.leftAt, end: 'You two have met', menu: ['Journal', 'Settings', 'Title'] })
    expect(played.leftAt).toBeGreaterThan(0)
    // Nobody signed in, so nothing went anywhere.
    expect(calls).toEqual([])
    expect(await owners(game)).toEqual([[GUEST, 'Rook']])
  }, 30_000)
})

it('has nothing on its way once a scene is open, so the playthrough goes on through it', async () => {
  await open('farm'); await begin('Rook'); await settle(40)
  expect(document.querySelector('.ue-scene .ue-back[data-place]')).not.toBeNull()
  expect(document.querySelector('.ue-tap')).not.toBeNull()
  expect(document.querySelector(ARRIVING)).toBeNull()
})

describe('signing in', () => {
  const signedIn = async (uid = 'u1') => { google.user = { uid, displayName: 'Wren' }; await act(async () => google.tell?.({ ...google.user!, email: '', getIdToken: async () => '' })); await settle(40) }
  it('is offered, never asked for, and takes the game along', async () => {
    await open('farm')
    await begin('Rook')
    await press('Menu'); await press('Save and go to the title')
    await press('Sign in to save online')
    expect(google.asked).toBe(1)
    await signedIn()
    await until('The online save', () => online['Bearer token-u1']?.save)
    expect(online['Bearer token-u1']!.save!.player.name).toBe('Rook')
    expect(await owners('farm')).toEqual([['u1', 'Rook']])
    expect(text()).not.toContain('Sign in')
  })
  it('opens on the account’s game at once next time, before Google has answered', async () => {
    google.user = { uid: 'u1', displayName: 'Wren' }
    await open('farm'); await settle(40); await begin('Rook'); await settle(40)
    // Google is slow, or the phone is offline: the game doesn't wait for either.
    google.user = null
    await open('farm')
    await until('Continue', () => text().includes('Continue'))
    expect(text()).toContain('Offline. Saved on this device')
    expect(await owners('farm')).toEqual([['u1', 'Rook']])
  })
  it('leaves the account’s game with the account when it signs out', async () => {
    google.user = { uid: 'u1', displayName: 'Wren' }
    await open('farm'); await settle(40); await begin('Rook')
    await press('Menu'); await press('Save and go to the title'); await press('Settings')
    expect(text()).toContain('Signed in as Wren')
    await press('Sign out'); await settle(40)
    await open('farm')
    expect(text()).not.toContain('Continue')
    await begin('Finch')
    expect(await owners('farm')).toEqual(expect.arrayContaining([['u1', 'Rook'], [GUEST, 'Finch']]))
  })
  it('isn’t offered by a game with no API yet, and is by the same build once there is one', async () => {
    behind = 'nobody'
    await open('quest'); await begin('Rook')
    await press('Menu'); await press('Save and go to the title')
    await settle(60)
    expect(text()).toContain('Saved on this device')
    expect(text()).not.toMatch(/sign in|online|offline/i)
    await press('Settings'); await until('What comes later', () => text().includes('This comes later'))
    behind = 'api'
    await open('quest')
    await press('Sign in to save online')
    expect(google.asked).toBe(1)
  })
  it('tells somebody who signed in before there was an API that the game is on this device', async () => {
    behind = 'nobody'; google.user = { uid: 'u1', displayName: 'Wren' }
    await open('farm'); await settle(40); await begin('Rook')
    await press('Menu'); await press('Save and go to the title')
    await until('Where it’s saved', () => text().includes('Saved on this device'))
    expect(text()).not.toMatch(/offline|saving/i)
  })
  it('waits to offer it while there’s no signal, and asks again when it’s back', async () => {
    behind = 'no signal'
    await open('farm'); await settle(60)
    expect(text()).not.toMatch(/sign in/i)
    behind = 'api'
    await act(async () => { window.dispatchEvent(new Event('online')) })
    await until('The offer', () => text().includes('Sign in to save online'))
  })
  it('knows this game’s API from another’s, a page and a server in trouble', async () => {
    const said = (answer: Response) => askForApi('farm', async () => answer)
    expect(await said(Response.json({ ok: true, game: 'farm' }))).toBe('yes')
    expect(await said(Response.json({ ok: true, game: 'quest' }))).toBe('no')
    expect(await said(new Response('<!doctype html>'))).toBe('no')
    expect(await said(new Response('', { status: 503 }))).toBe('unknown')
  })
  it('refuses a build that lost its settings', async () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {})
    await expect(open('farm', { firebase: { apiKey: '' } })).rejects.toThrow('sign-in settings')
    quiet.mockRestore(); root = undefined
  })
})

describe('a new version', () => {
  it('waits through a scene, and is taken from the title once the player says so', async () => {
    const activate = vi.fn(async () => {})
    let ready: (() => void) | undefined
    const registerSW: RegisterSW = (o) => { ready = o.onNeedRefresh; return activate }
    await open('farm', { firebase: 'local', registerSW })
    await begin('Rook')
    await act(async () => ready!()); await settle(10)
    expect(text()).not.toMatch(/update|new version/i)
    expect(document.querySelector('.ue-scene')).not.toBeNull()
    await press('Menu'); await press('Save and go to the title')
    expect(activate).not.toHaveBeenCalled()
    await press('Update to the new version')
    await until('The update', () => activate.mock.calls.length)
    expect(appUpdateLifecycle.getSnapshot().status).toBe('activating')
  })
  it('is only ever offered, by the settings every game installs with', () => {
    const pwa = gamePwa({ name: 'Uma Test', short: 'Test', description: 'A test', night: '#101010' })
    expect(pwa).toMatchObject({ registerType: 'prompt', workbox: { skipWaiting: false, clientsClaim: false }, manifest: { orientation: 'landscape', display: 'standalone', name: 'Uma Test' } })
    const kept = (path: string) => !pwa.workbox.navigateFallbackDenylist.some((r) => r.test(path))
    expect(['/', '/scene', '/api/save', '/__/auth/handler'].map(kept)).toEqual([true, true, false, false])
  })
})
