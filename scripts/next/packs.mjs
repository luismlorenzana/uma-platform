// Checks a stand-in pack and works out what publishing it would change. No network here.
import { readdir, readFile } from 'node:fs/promises'
import { join, relative, sep } from 'node:path'

/** Where each game's API looks for the new edition's packs, and the only place this writes. */
export const PLACES = {
  farm: { bucket: 'uma-farm-content', folder: 'next/' },
  quest: { bucket: 'uma-quest-content', folder: 'next/' },
  // It shares uma-platform's content bucket, and its account may read only its own folder there.
  cyberpunk: { bucket: 'uma-platform-content', folder: 'campaign/cyberpunk/next/' },
}
export const POINTER = 'stand-in.json'
const FILE = /^(?:files|packs)\/[a-z0-9]+(?:[._-][a-z0-9]+)*\.[a-f0-9]{64}\.json$/
/** Never for a Heroine whose road is friendship (UC68). */
const ROMANCE = /^(?:courtship|true-love|date\/|perk\/(?:dating|true-love)$|talk\/(?:dating|true-love)\/)/

export async function readPack(folder) {
  const files = new Map()
  for (const entry of await readdir(folder, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue
    const path = join(entry.parentPath, entry.name)
    files.set(relative(folder, path).split(sep).join('/'), await readFile(path))
  }
  return files
}

/** What's wrong with it, in words. `held` is Uma Life's own copy of the list, so the two can't drift apart unseen. */
export async function packProblems(engine, game, files, held) {
  const stray = [...files.keys()].filter((path) => path !== POINTER && !FILE.test(path))
  if (stray.length) return [`${stray.length} files a game would never serve, such as ${stray[0]}`]
  const read = async (path) => { const bytes = files.get(path); if (!bytes) throw new Error(`${path} isn't in the pack`); return new Uint8Array(bytes) }
  try {
    const layer = await engine.openLayer(await engine.readPointer(read, 'stand-in'), read, game), library = engine.openLibrary(layer)
    await library.meet()
    const everyone = library.heroines(), rule = await layer.find('hold/stand-in'), listed = new Set(rule?.data.heroines), cleared = new Set(rule?.data.cleared), problems = []
    if (everyone.length < 2) problems.push('no Heroines by name: build it with --names')
    if (listed.size !== held.size || [...held].some((id) => !listed.has(id))) problems.push(`its friendship list has ${listed.size} Heroines and Uma Life's has ${held.size}, or they differ (UC68)`)
    if (!cleared.size) problems.push('nobody is cleared, so it was built before the list was (UC68)')
    const both = everyone.filter((id) => listed.has(id) && cleared.has(id)).length, neither = everyone.filter((id) => !listed.has(id) && !cleared.has(id)).length
    if (both || neither) problems.push(`${both} Heroines are both held and cleared, and ${neither} are neither (UC68)`)
    for (const id of everyone) {
      const has = (await library.list(`heroine/${id}`)).map((row) => row.id.split('/').slice(2).join('/'))
      if (!has.includes('opening-1')) problems.push(`${id} has no opening`)
      if ((held.has(id) || !cleared.has(id)) && has.some((name) => ROMANCE.test(name))) problems.push(`${id} is a friend, and the pack courts her (UC68)`)
    }
    return problems
  } catch (error) { return [error.message] }
}

/** `there` is the bucket's names in the folder, without the folder. Files are named by their bytes, so one that's there is the same. */
export function planOf(files, there, pointer) {
  const upload = [...files.keys()].filter((path) => path !== POINTER && !there.has(path))
  return { upload, bytes: upload.reduce((sum, path) => sum + files.get(path).byteLength, 0), same: !!pointer && Buffer.compare(Buffer.from(pointer), files.get(POINTER)) === 0 }
}
