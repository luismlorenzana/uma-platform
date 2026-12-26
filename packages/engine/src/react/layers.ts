import { useEffect, useRef } from 'react'

/**
 * The phone's back gesture closes whatever is on top. A layer that opens adds a step to the browser's history, at the same
 * address, and going back from it closes the layer. A layer closed any other way takes its step back with it.
 */
interface Layer { id: number; close: () => void }
const layers: Layer[] = []
let last = 0
let listening = false
/** A step whose layer just closed. The next one to open takes it over, so one sheet can turn into another. */
let spare: number | undefined

export const layerStep = (): number => (window.history.state as { ueLayer?: number } | null)?.ueLayer ?? 0

function went() {
  const now = layerStep()
  while (layers.length && layers.at(-1)!.id > now) layers.pop()!.close()
}

/** Without `close` there's no layer: the player has to answer, and back does what it did before. */
export function useLayer(close: (() => void) | undefined) {
  const latest = useRef(close)
  latest.current = close
  const on = !!close
  useEffect(() => {
    if (!on) return
    if (!listening) { window.addEventListener('popstate', went); listening = true }
    let id = spare !== undefined && layerStep() === spare ? spare : 0
    spare = undefined
    if (!id) {
      // A reload keeps the browser's steps and forgets ours, so the count goes on from there.
      id = last = Math.max(last, layerStep()) + 1
      window.history.pushState({ ...window.history.state, ueLayer: id }, '')
    }
    const layer: Layer = { id, close: () => latest.current?.() }
    layers.push(layer)
    return () => {
      const at = layers.indexOf(layer)
      if (at < 0) return // Going back closed it, and its step is gone already.
      layers.splice(at, 1)
      spare = id
      setTimeout(() => {
        if (spare !== id) return
        spare = undefined
        if (layerStep() === id) window.history.back()
      })
    }
  }, [on])
}
