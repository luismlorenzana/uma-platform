// @vitest-environment jsdom
// Plays the Farm's first day the way a player does, in the engine's own shell, from the title to the second morning.
import 'fake-indexeddb/auto'
import { NextApp } from '@luismlorenzana/uma-engine/react'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, expect, it, vi } from 'vitest'
import { lifeExtension } from '../src/react/index.js'
import { drawnLayer } from './draw.js'
import { demoPack } from './pack.js'

let root: Root | undefined
afterEach(() => { act(() => root?.unmount()); document.body.innerHTML = '' })
const tiers = { met: 'Met', friend: 'Friends', trusted: 'Trusted', dating: 'Together', 'true-love': 'Promised' }
const words = { title: 'Uma Farm', tagline: '', office: 'the mayor', askName: 'Name?', askHeroine: 'Who?', begin: 'New game', tiers }
const nap = (ms = 20) => act(() => new Promise<void>((r) => { setTimeout(r, ms) }))
const labelled = (b: Element) => (b.getAttribute('aria-label') ?? b.textContent ?? '').trim()
const find = (what: RegExp) => [...document.querySelectorAll<HTMLButtonElement>('button')].find((b) => !b.disabled && what.test(labelled(b)))
async function tap(what: RegExp) {
  for (let i = 0; i < 150; i++) { const b = find(what); if (b) { await act(async () => { b.click() }); await nap(); return } await nap() }
  throw new Error(`No button says ${what}. There were: ${[...document.querySelectorAll('button')].map(labelled).join(' | ')}`)
}
/** Reads a scene to its end, taking the first answer each time, and past whatever it earned. */
async function read() {
  for (let i = 0; i < 40 && !document.querySelector('.ue-scene'); i++) await nap()
  for (let i = 0; i < 200; i++) {
    const next = document.querySelector<HTMLButtonElement>('.ue-choices button, .ue-tap, .ue-earned')
    if (!next && !document.querySelector('.ue-scene')) return
    if (next) await act(async () => { next.click() })
    await nap(document.querySelector('.ue-choices') ? 360 : 5)
  }
}

it('gives a new player someone to meet, her page, an evening and a second morning', { timeout: 30_000 }, async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }))
  const { ref, read: file } = await demoPack('farm'), box = document.body.appendChild(document.createElement('div'))
  root = createRoot(box)
  await act(async () => { root!.render(<MemoryRouter initialEntries={['/next/new']}><Routes><Route path="/next/*" element={
    <NextApp game="farm" words={words} owner="test" headers={async () => ({})} sample={{ ref, read: file }} extensions={[lifeExtension, { id: 'drawn', art: [drawnLayer] }]} open={{ cloud: false }} />} /></Routes></MemoryRouter>) })
  for (let i = 0; i < 100 && !document.querySelector('input'); i++) await nap()
  const input = document.querySelector('input')!
  await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, 'Ren'); input.dispatchEvent(new Event('input', { bubbles: true })) })
  await tap(/That’s me/); await tap(/^Hanne/); await read()

  // One thing to do on the first morning, and she's already on the street.
  await tap(/^Hanne, /); await tap(/Say hello/); await read()
  // Her page opens by itself, and says what's next.
  expect(document.querySelector('.ul-page')?.textContent).toContain('2 more times together')
  await tap(/Supper tonight/); await tap(/Back to the day/)
  await tap(/On to the afternoon/); await tap(/On to the evening/); await tap(/^Go on$|kettle/)
  if (find(/kettle/)) await tap(/kettle/)
  await vi.waitFor(() => expect(document.querySelector('.ul-done')?.textContent).toContain('Spark'), { timeout: 4000 })
  // Her first light catches a moment after the plates are down.
  await nap(600)
  expect(document.querySelectorAll('.ul-lights i[data-on]')).toHaveLength(1)
  await tap(/Goodnight/)
  for (let i = 0; i < 100 && !/Spring 2/.test(document.querySelector('.ul-ribbon')?.textContent ?? ''); i++) await nap(30)
  // Somebody has something to show you, and somebody new is asking for you.
  const list = document.querySelector('.ul-today')!.textContent!
  expect(list).toContain('Hanne has something to show you')
  expect(list).toContain('asking for you')
  vi.unstubAllGlobals()
})
