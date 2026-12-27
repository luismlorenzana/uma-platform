import { useEffect, useRef } from 'react'

/**
 * The phone's back gesture closes whatever is on top. A layer that opens adds a step to the browser's history, at the same
 * address, and going back from it closes the layer. A layer closed any other way takes its step back with it.
 *
 * The browser takes that step back in its own time, which on a slow phone is long enough to press something else. It would undo
 * whatever was done in between, so anything that touches the history waits for it: `afterStep`.
 */
interface Layer { id: number; close: () => void }
const layers: Layer[] = []
let last = 0
let listening = false
/** A step whose layer just closed. The next one to open takes it over, so one sheet can turn into another. */
let spare: number | undefined
/** A step back of ours is on its way. The timer is for one that never comes, so nobody's left waiting for good. */
let leaving: ReturnType<typeof setTimeout> | undefined
const waiting: (() => void)[] = []
const LONGEST = 3000

export const layerStep = (): number => (window.history.state as { ueLayer?: number } | null)?.ueLayer ?? 0

function listen() {
  if (!listening) { window.addEventListener('popstate', went); listening = true }
}
/** In order, and one of them may be another step back, which the rest then wait for. */
function arrived() {
  clearTimeout(leaving); leaving = undefined
  while (waiting.length && leaving === undefined) waiting.shift()!()
}
function went() {
  const now = layerStep()
  while (layers.length && layers.at(-1)!.id > now) layers.pop()!.close()
  arrived()
}

/** Does this once a closed layer's step is out of the history: now, unless one's still on its way. */
export function afterStep(then: () => void): void {
  if (leaving === undefined) then(); else waiting.push(then)
}

/** One step back, which whatever comes next waits for. */
export function stepBack(): void {
  listen()
  leaving = setTimeout(arrived, LONGEST)
  window.history.back()
}

/** Without `close` there's no layer: the player has to answer, and back does what it did before. */
export function useLayer(close: (() => void) | undefined) {
  const latest = useRef(close)
  latest.current = close
  const on = !!close
  useEffect(() => {
    if (!on) return
    listen()
    let layer: Layer | undefined, closed = false
    afterStep(() => {
      // Closed again before it had a step.
      if (closed) return
      let id = spare !== undefined && layerStep() === spare ? spare : 0
      spare = undefined
      if (!id) {
        // A reload keeps the browser's steps and forgets ours, so the count goes on from there.
        id = last = Math.max(last, layerStep()) + 1
        window.history.pushState({ ...window.history.state, ueLayer: id }, '')
      }
      layer = { id, close: () => latest.current?.() }
      layers.push(layer)
    })
    return () => {
      closed = true
      const at = layer ? layers.indexOf(layer) : -1
      if (at < 0) return // It never had a step, or going back closed it and the step is gone already.
      layers.splice(at, 1)
      const { id } = layer!
      spare = id
      setTimeout(() => {
        if (spare !== id) return
        spare = undefined
        afterStep(() => { if (layerStep() === id) stepBack() })
      })
    }
  }, [on])
}
