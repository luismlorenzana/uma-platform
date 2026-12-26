import { parseCloudSave } from '../game.js'
import type { Game } from '../ids.js'
import type { CloudSave } from '../save.js'

/** The server's copy. `put` answers null when its revision isn't the one named: read again and decide. */
export interface Cloud { get(): Promise<CloudSave>; put(next: CloudSave): Promise<CloudSave | null> }

export function apiCloud({ game, owner, path = '/api/save', headers = async () => ({}), fetch: go = (...a) => globalThis.fetch(...a) }: {
  game: Game; owner: string; path?: string; headers?: () => Promise<Record<string, string>>; fetch?: typeof fetch
}): Cloud {
  const ask = async (init: RequestInit) => {
    const answer = await go(path, { ...init, cache: 'no-store', headers: { ...(await headers()), ...(init.body ? { 'Content-Type': 'application/json' } : {}) }, signal: AbortSignal.timeout(12_000) })
    if (answer.status === 409) return null
    if (!answer.ok) throw new Error(`The online save answered ${answer.status}`)
    return parseCloudSave(await answer.json(), game, owner)
  }
  return {
    get: async () => { const now = await ask({}); if (!now) throw new Error('The online save is busy'); return now },
    put: (next) => {
      const body = JSON.stringify(next)
      // The browser finishes a small one even after the game is closed. It refuses that for anything over 64 KB.
      return ask({ method: 'PUT', body, keepalive: body.length < 60_000 })
    },
  }
}
