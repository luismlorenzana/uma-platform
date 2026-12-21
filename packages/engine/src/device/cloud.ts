import { parseCloudSave } from '../game.js'
import type { Game } from '../ids.js'
import type { CloudSave } from '../save.js'

/** The server's copy. `put` answers null when its revision isn't the one named: read again and decide. */
export interface Cloud { get(): Promise<CloudSave>; put(next: CloudSave): Promise<CloudSave | null> }

export function apiCloud({ game, owner, path = '/api/next/save', headers = async () => ({}), fetch: go = (...a) => globalThis.fetch(...a) }: {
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
    put: (next) => ask({ method: 'PUT', body: JSON.stringify(next) }),
  }
}
