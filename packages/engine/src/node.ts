import { readFileSync } from 'node:fs'
import { mkdir, rename, writeFile } from 'node:fs/promises'
import { dirname, join, resolve, sep } from 'node:path'
import type { Game } from './ids.js'

/**
 * Writes a built pack into a folder the game's API serves: its git-ignored `content/next/`. The pointer goes last, so a
 * game that reads halfway through still sees the pack before it.
 */
export async function writePack(folder: string, files: ReadonlyMap<string, Uint8Array>): Promise<void> {
  const root = resolve(folder)
  const order = [...files].sort(([a], [b]) => rank(a) - rank(b))
  for (const [path, bytes] of order) {
    const to = join(root, path)
    if (!to.startsWith(root + sep)) throw new Error(`${path} leaves the folder`)
    await mkdir(dirname(to), { recursive: true })
    await writeFile(`${to}.tmp`, bytes)
    await rename(`${to}.tmp`, to)
  }
}
const rank = (path: string) => (path.startsWith('files/') ? 0 : path.startsWith('packs/') ? 1 : 2)

interface PackageJson { dependencies?: Record<string, string>; devDependencies?: Record<string, string> }
export interface Versions { libraries: Record<string, string>; packages: Record<string, string>; behind: Record<Game, Record<string, string>> }
/** The one list of library versions, `versions.json` in this package. */
export function versions(): Versions {
  // Beside `dist` in the published package, beside `src` here.
  for (const at of ['../../versions.json', '../versions.json']) {
    try { return JSON.parse(readFileSync(new URL(at, import.meta.url), 'utf8')) as Versions } catch { /* The other one. */ }
  }
  throw new Error('versions.json is missing from uma-engine')
}

/** Where a game's package files differ from the list. A package named under `behind` may, and says why there. */
export function versionProblems(files: Record<string, PackageJson>, game: Game, list: Versions = versions()): string[] {
  const agreed = { ...list.libraries, ...list.packages }
  return Object.entries(files).flatMap(([file, json]) =>
    Object.entries({ ...json.dependencies, ...json.devDependencies }).flatMap(([name, version]) =>
      Object.hasOwn(agreed, name) && !version.startsWith('workspace:') && agreed[name] !== version && !Object.hasOwn(list.behind[game], name)
        ? [`${file}: ${name} is ${version}, and the list says ${agreed[name]}`] : []))
}
