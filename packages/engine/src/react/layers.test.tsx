// @vitest-environment jsdom
// Sheets and the browser's history on a slow phone: the step back that a closed sheet takes finishes a while after it's asked for, and
// whatever the player does in between has to stay done.
import { act, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { BrowserRouter, useLocation, useNavigate } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { afterStep, layerStep, stepBack } from './layers.js'
import { Sheet } from './Presenter.js'

const LATE = 60
const wait = (ms: number) => act(async () => { await new Promise((r) => setTimeout(r, ms)) })
const button = (label: string) => [...document.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') ?? b.textContent) === label)
const press = async (label: string) => { const b = button(label); if (!b) throw new Error(`No "${label}" in: ${document.body.textContent}`); await act(async () => b.click()) }
const sheet = () => document.querySelector('[role=dialog]')?.getAttribute('aria-label') ?? null

/** A day with two sheets on it, one of which opens another, and a menu at an address of its own, gone to as `useGame().go` does. */
function Day() {
  const [open, setOpen] = useState<string>(), [over, setOver] = useState(false), { pathname } = useLocation(), navigate = useNavigate()
  return <>
    <p>{pathname}</p>
    <button type="button" onClick={() => setOpen('Orders')}>orders</button><button type="button" onClick={() => setOpen('Who’s next')}>next</button>
    <button type="button" onClick={() => afterStep(() => { void navigate('/menu', { replace: layerStep() > 0 }) })}>menu</button>
    <button type="button" onClick={() => afterStep(stepBack)}>back</button>
    {open && <Sheet title={open} onClose={() => setOpen(undefined)}><button type="button" onClick={() => setOver(true)}>sure</button></Sheet>}
    {over && <Sheet title="Are you sure?" onClose={() => setOver(false)}><button type="button" onClick={() => { setOver(false) }}>yes</button></Sheet>}
  </>
}

describe('on a phone that takes its time', () => {
  let root: Root, steps: number
  beforeEach(async () => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
    window.history.pushState(null, '', '/day')
    const back = window.history.back.bind(window.history)
    steps = 0
    vi.spyOn(window.history, 'back').mockImplementation(() => { steps++; setTimeout(back, LATE) })
    document.body.innerHTML = '<div id="root"></div>'
    root = createRoot(document.getElementById('root')!)
    await act(async () => root.render(<BrowserRouter><Day /></BrowserRouter>))
  })
  afterEach(async () => { await act(async () => root.unmount()); await wait(LATE * 3); vi.restoreAllMocks(); vi.unstubAllGlobals() })

  it('keeps a sheet that opens just after another one closes', async () => {
    await press('orders'); await press('Close'); await wait(10)
    expect(steps).toBe(1)
    await press('next')
    expect(sheet()).toBe('Who’s next')
    await wait(LATE * 3)
    expect(sheet()).toBe('Who’s next')
    // It has a step of its own by now, so the phone's back gesture closes it and nothing else.
    await act(async () => { window.history.back() }); await wait(LATE * 2)
    expect(sheet()).toBeNull()
    expect([window.location.pathname, layerStep()]).toEqual(['/day', 0])
  })
  it('keeps the page that was gone to just after one closes', async () => {
    await press('orders'); await press('Close'); await wait(10)
    await press('menu'); await wait(LATE * 3)
    expect(window.location.pathname).toBe('/menu')
    expect(document.querySelector('p')!.textContent).toBe('/menu')
    // And going back from it is the day, with no sheet's step left in between.
    await act(async () => { window.history.back() }); await wait(LATE * 2)
    expect([window.location.pathname, layerStep()]).toEqual(['/day', 0])
  })
  it('takes both steps back when two close, one just after the other', async () => {
    await press('orders'); await press('sure')
    expect(sheet()).toBe('Orders')
    await press('yes'); await wait(10)
    await press('Close'); await wait(LATE * 4)
    expect([sheet(), window.location.pathname, layerStep()]).toEqual([null, '/day', 0])
  })
  it('waits for a page that’s being left, too', async () => {
    await press('menu')
    expect(window.location.pathname).toBe('/menu')
    await press('back'); await wait(10)
    await press('next'); await wait(LATE * 3)
    expect([sheet(), window.location.pathname]).toEqual(['Who’s next', '/day'])
    expect(layerStep()).toBeGreaterThan(0)
  })
  it('forgets a sheet that was closed again before it had a step', async () => {
    await press('orders'); await press('Close'); await wait(10)
    await press('next'); await press('Close'); await wait(LATE * 4)
    expect([sheet(), layerStep(), steps]).toEqual([null, 0, 1])
    await press('orders'); await wait(LATE * 2)
    expect(sheet()).toBe('Orders')
    await press('Close'); await wait(LATE * 3)
    expect(layerStep()).toBe(0)
  })
  it('goes on by itself when the step back never comes', async () => {
    vi.spyOn(window.history, 'back').mockImplementation(() => {})
    await press('orders'); await press('Close'); await wait(10)
    await press('menu'); await wait(50)
    expect(window.location.pathname).toBe('/day')
    await wait(3200)
    expect(window.location.pathname).toBe('/menu')
  })
})
