// @vitest-environment jsdom
// The shell as a game mounts it: a whole opening in each game, then who owns the game as people sign in and out, and what a
// new version may and may not do.
import 'fake-indexeddb/auto'
import { GAMES, type Game } from '@luismlorenzana/uma-engine'
import { GameDatabase } from '@luismlorenzana/uma-engine/device'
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
    if (url === '/api/access') {
      const who = new Headers(init.headers).get('authorization')
      calls.push({ who, method: 'access' })
      if (who !== 'Bearer token-u1') return new Response('', { status: 403 })
      return Response.json({ game: opened, uid: 'u1' })
    }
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
    const played = await playOpening({ open: () => open(game, { firebase: 'local', open: { cloud: false } }), settle, act: async (work) => { await act(async () => work()) } })
    expect(played).toMatchObject({ cameBackAt: played.leftAt, end: 'You two have met', menu: ['Journal', 'Settings', 'Title'] })
    expect(played.leftAt).toBeGreaterThan(0)
    // The isolated phone check never writes to the cloud.
    expect(calls).toEqual([])
    expect(await owners(game)).toEqual([['local-dev', 'Rook']])
  }, 30_000)
})

it('has nothing on its way once a scene is open, so the playthrough goes on through it', async () => {
  await open('farm', { firebase: 'local', open: { cloud: false } }); await begin('Rook'); await settle(40)
  expect(document.querySelector('.ue-scene .ue-back[data-place]')).not.toBeNull()
  expect(document.querySelector('.ue-tap')).not.toBeNull()
  expect(document.querySelector(ARRIVING)).toBeNull()
})

describe('signing in', () => {
  it('keeps the title and local saves locked until the server has said yes', async () => {
    localStorage.setItem('uma-farm-owner', 'u1')
    await open('farm')
    expect(text()).not.toContain('New game')
    expect(text()).toContain('Sign in with Google')
    expect(calls).toEqual([])
  })
  const signedIn = async (uid = 'u1') => { google.user = { uid, displayName: 'Wren' }; await act(async () => google.tell?.({ ...google.user!, email: '', getIdToken: async () => '' })); await settle(40) }
  it('allows a verified game and user, then closes the game on sign-out', async () => {
    google.user = { uid: 'u1', displayName: 'Wren' }
    const { ref, read } = await samplePack('farm')
    await open('farm', { packs: { standIn: ref }, open: { files: { read, picture: async () => '' } } })
    await until('Start', () => text().includes('New game'))
    expect(calls[0]).toEqual({ who: 'Bearer token-u1', method: 'access' })
    await begin('Rook')
    await press('Menu'); await press('Save and go to the title'); await press('Settings')
    await press('Sign out')
    expect(text()).toContain('Sign in with Google')
    expect(text()).not.toContain('Continue')
    expect(await owners('farm')).toEqual([['u1', 'Rook']])
  }, 15_000)
  it('rechecks a resumed game before showing an existing save or accepting input', async () => {
    google.user = { uid: 'u1', displayName: 'Wren' }
    const { ref, read } = await samplePack('farm')
    await open('farm', { packs: { standIn: ref }, open: { files: { read, picture: async () => '' } } })
    await until('Approved', () => text().includes('New game'))
    await act(async () => { window.dispatchEvent(new Event('offline')) })
    expect(text()).not.toContain('New game')
    vi.stubGlobal('fetch', async () => new Response('', { status: 403 }))
    await act(async () => { window.dispatchEvent(new Event('online')) })
    await until('Locked', () => text().includes('Use another account'))
    expect(text()).not.toContain('New game')
  })
  it('ignores an old approval after the user changes during the request', async () => {
    let grant: (r: Response) => void = () => {}
    const first = new Promise<Response>((ok) => { grant = ok })
    const check = vi.fn().mockReturnValueOnce(first).mockResolvedValue(new Response('', { status: 403 }))
    vi.stubGlobal('fetch', check)
    await open('farm')
    await signedIn('u1')
    await until('First check', () => check.mock.calls.length === 1)
    await signedIn('u2')
    await until('Refusal', () => text().includes('Use another account'))
    await act(async () => { grant(Response.json({ game: 'farm', uid: 'u1' })); await first })
    await settle(20)
    expect(check).toHaveBeenCalledTimes(2)
    expect(await owners('farm')).toEqual([])
    expect(text()).not.toContain('New game')
  })
  it('never replaces a save with a later scene when the released first day is missing', async () => {
    google.user = { uid: 'u1', displayName: 'Wren' }
    const { ref, read } = await samplePack('farm')
    await open('farm', { opening: 'story/first-day/scene', packs: { standIn: ref }, open: { files: { read, picture: async () => '' } } })
    await press('New game')
    await act(async () => {
      const input = document.querySelector('input')!
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, 'Rook')
      input.dispatchEvent(new Event('input', { bubbles: true }))
    })
    await press('That’s me')
    await until('Missing scene', () => text().includes('story can’t be opened'))
    expect(document.querySelector('.ue-scene')).toBeNull()
    expect(await owners('farm')).toEqual([])
  })
  it.each(['wrong game', 'wrong user', 'hosting page', 'expired'])('refuses a %s before loading anything private', async (answer) => {
    google.user = { uid: 'u1', displayName: 'Wren' }
    const verify = vi.fn(async () => {
      if (answer === 'expired') return new Response(null, { status: 401 })
      if (answer === 'hosting page') return new Response('<html></html>')
      return Response.json({ game: answer === 'wrong game' ? 'quest' : 'farm', uid: answer === 'wrong user' ? 'u2' : 'u1' })
    })
    // Only this endpoint can answer the gate. Keep late image loads out of its count and fail on any other API call.
    const api: string[] = []
    vi.stubGlobal('fetch', (url: string, init: RequestInit = {}) => {
      const path = new URL(url, 'https://test.invalid').pathname
      if (path.startsWith('/api/')) api.push(path)
      if (path === '/api/access' && new Headers(init.headers).get('authorization') === 'Bearer token-u1') return verify()
      return Promise.resolve(new Response(null, { status: 404 }))
    })
    await open('farm')
    await until('Locked', () => text().includes('Use another account'))
    expect(text()).not.toContain('New game')
    expect(verify).toHaveBeenCalledTimes(1)
    expect(api).toEqual(['/api/access'])
    expect(await owners('farm')).toEqual([])
  })
  it('can start a Google redirect without ever making a guest save', async () => {
    await open('farm')
    await press('Sign in with Google')
    expect(google.asked).toBe(1)
    expect(await owners('farm')).toEqual([])
  })
  it('keeps a signed-in but denied user out and lets them change accounts', async () => {
    await open('farm')
    await signedIn('u2')
    await until('Refusal', () => text().includes('can’t open'))
    expect(calls.map(c => c.method)).toEqual(['access'])
    expect(text()).not.toContain('New game')
    expect(await owners('farm')).toEqual([])
    await press('Use another account')
    expect(text()).toContain('Sign in with Google')
  })
  it('never opens a remembered account or an offline phone before approval', async () => {
    google.user = { uid: 'u1', displayName: 'Wren' }
    behind = 'no signal'
    await open('farm')
    await until('Connection', () => text().includes('Try again'))
    expect(text()).not.toContain('New game')
    expect(calls).toEqual([])
    behind = 'api'
    await press('Try again')
    await until('The release', () => text().includes('opening couldn’t load'))
    expect(text()).not.toContain('New game')
    expect(calls[0]?.method).toBe('access')
    expect(await owners('farm')).toEqual([])
    await press('Sign out')
    expect(text()).toContain('Sign in with Google')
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
