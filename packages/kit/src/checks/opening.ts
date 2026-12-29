import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { GamePage } from './chrome.js'

/** Only digests leave the browser. */
export type Opening = Record<'save' | 'day' | 'first' | 'second', string | undefined>

export function expectedPack(folder: string) {
  const release = JSON.parse(readFileSync(join(folder, 'stand-in.json'), 'utf8'))
  const sha: unknown = release?.pack?.sha256
  if (typeof sha !== 'string' || !/^[a-f0-9]{64}$/.test(sha)) throw new Error('Missing or invalid stand-in pack digest')
  return sha
}

export function verifyOpening(opening: Opening, expected: string, startsAt: 'first-day' | 'opening-1' = 'first-day') {
  // The generated skeleton goes straight to part one. A game always starts on day one.
  if (startsAt === 'opening-1' && opening.day !== undefined) throw new Error('Unexpected first day in a direct opening')
  for (const part of ['save', 'day', 'first', 'second'] as const) {
    if (part === 'day' && startsAt === 'opening-1') continue
    if (opening[part] !== expected) throw new Error(`Pack mismatch at ${part}: the supplied opening was not played`)
  }
  return expected
}

/** Read the latest save for the calendar and the first fight without sending story text to Node. */
export function lastSave(page: GamePage) {
  return page.eval<{ day: number; opening: Opening }>(`(async () => {
    const name = (await indexedDB.databases()).map(d => d.name).find(n => /^uma-\\w+-v\\d+$/.test(n))
    if (!name) return { day: 0, opening: {} }
    const db = await new Promise((ok, no) => {
      const r = indexedDB.open(name)
      r.onsuccess = () => ok(r.result)
      r.onerror = () => no(r.error)
    })
    try {
      const rows = await new Promise((ok, no) => {
        const r = db.transaction('saves').objectStore('saves').getAll()
        r.onsuccess = () => ok(r.result)
        r.onerror = () => no(r.error)
      })
      const save = rows.map(r => r.save).sort((a, b) => b.savedAt - a.savedAt)[0]
      const story = save?.state?.story
      return { day: save?.state?.life?.day ?? 0, opening: {
        save: save?.packs?.standIn?.sha256,
        day: story?.played?.find(p => p.scene === 'story/first-day/scene')?.pack?.sha256,
        first: story?.played?.find(p => p.scene.endsWith('/opening-1'))?.pack?.sha256,
        second: story?.run?.scene?.endsWith('/opening-2') ? story.run.pack?.sha256 : undefined,
      } }
    } finally { db.close() }
  })()`)
}
