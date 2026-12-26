// Whether this game has an API to save to. A game goes live before it has one, and until then there's nothing to sign in for. The build
// can't know: the same one is there on the day the API arrives. So it asks the one route that's open to anyone.
import type { Game } from '@luismlorenzana/uma-engine'
import { useEffect, useState } from 'react'

/** `unknown` until something answers: the phone may be offline, or the API still waking up. */
export type HasApi = 'unknown' | 'yes' | 'no'

export async function askForApi(game: Game, get: typeof fetch = (...a) => globalThis.fetch(...a)): Promise<HasApi> {
  try {
    const answer = await get('/api/health', { cache: 'no-store', signal: AbortSignal.timeout(20_000) })
    if (answer.status === 404) return 'no'
    if (!answer.ok) return 'unknown'
    // A page instead of an answer is a site with nobody behind /api.
    const said = await answer.json().catch(() => null) as { game?: unknown } | null
    return said?.game === game ? 'yes' : 'no'
  } catch { return 'unknown' }
}

/** Asks as the game opens, and again whenever the phone is back, until it's been told. */
export function useHasApi(game: Game, wanted: boolean): HasApi {
  const [has, setHas] = useState<HasApi>('unknown'), asking = wanted && has === 'unknown'
  useEffect(() => {
    if (!asking) return
    let here = true, busy = false
    const ask = () => {
      if (busy || document.visibilityState === 'hidden') return
      busy = true
      void askForApi(game).then((now) => { busy = false; if (here) setHas(now) })
    }
    ask()
    window.addEventListener('online', ask); document.addEventListener('visibilitychange', ask)
    return () => { here = false; window.removeEventListener('online', ask); document.removeEventListener('visibilitychange', ask) }
  }, [game, asking])
  return has
}
