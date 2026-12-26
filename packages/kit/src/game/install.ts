// Keeping the game on the phone. Android and computers can be asked; on an iPhone the player does it from Safari's share menu.
import type { AppParts } from '@luismlorenzana/uma-engine/react'
import { useMemo, useSyncExternalStore } from 'react'

type InstallEvent = Event & { prompt(): Promise<unknown> }
let offered: InstallEvent | undefined
const listeners = new Set<() => void>()
const tell = () => { for (const l of listeners) l() }

// The browser says this once, early, so it's heard as soon as the shell's code loads.
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); offered = e as InstallEvent; tell() })
  window.addEventListener('appinstalled', () => { offered = undefined; tell() })
}

const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }
/** Only Safari on an iPhone or iPad has `standalone`, and it's false until the game is on the home screen. */
const inSafari = () => (navigator as { standalone?: boolean }).standalone === false

/** Undefined when it's installed already, or this browser can't. */
export function useInstall(): AppParts['install'] {
  const event = useSyncExternalStore(subscribe, () => offered, () => undefined)
  return useMemo(() => {
    if (event) return { how: 'ask' as const, ask: () => { offered = undefined; tell(); void event.prompt() } }
    return typeof navigator !== 'undefined' && inSafari() ? { how: 'share' as const, ask() {} } : undefined
  }, [event])
}
