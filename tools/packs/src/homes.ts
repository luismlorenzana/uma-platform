// Where the private folders are: the canon and the story home, beside this checkout, or wherever UMA_CANON and UMA_STORY point.
// They're only ever read.
import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const beside = fileURLToPath(new URL('../../../../', import.meta.url))
export interface Homes { canon: string; story: string }
export const homes = (): Homes => ({ canon: resolve(process.env.UMA_CANON ?? join(beside, 'uma-canon')), story: resolve(process.env.UMA_STORY ?? join(beside, 'uma-story')) })

export const readJson = <T>(file: string): T => {
  try { return JSON.parse(readFileSync(file, 'utf8')) as T } catch (error) {
    throw new Error(existsSync(file) ? `${file} isn't readable JSON: ${(error as Error).message}` : `${file} isn't here. Pull the canon and the story first (tools/canon-viewer and tools/story-viewer, sync.mjs pull).`)
  }
}
/** The same, for a file that may not have been written yet. */
export const readIfThere = <T>(file: string): T | undefined => (existsSync(file) ? readJson<T>(file) : undefined)
