// What a folder of packs covers, in numbers only: a game's `content/packs`, or what `pnpm pack:build <game> --out <folder>` wrote.
// A story counts once it's in the authored layer, which holds accepted text and nothing else. A stand-in is counted apart.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

/** Her own two chapters, and the steps from there to her promise. */
const OPENING = ['opening-1', 'opening-2'], ROAD = ['gathering', 'met', 'friend-1', 'friend-2', 'friend-3', 'trusted', 'courtship', 'true-love']

/** Every piece of one layer, by its id. */
function layer(folder, source) {
  const pointer = join(folder, `${source}.json`)
  if (!existsSync(pointer)) return new Map()
  const { release, sha256 } = JSON.parse(readFileSync(pointer, 'utf8')).pack, { parts } = JSON.parse(readFileSync(join(folder, 'packs', `${release}.${sha256}.json`), 'utf8'))
  return new Map(Object.entries(parts).filter(([name]) => name !== 'art').flatMap(([, { path }]) => JSON.parse(readFileSync(join(folder, path), 'utf8')).pieces.map((piece) => [piece.id, piece])))
}

export function counts(folder) {
  const standIn = layer(folder, 'stand-in'), authored = layer(folder, 'authored'), both = [...standIn.values(), ...authored.values()]
  if (!standIn.size && !authored.size) throw new Error(`There are no packs in ${folder}`)
  const kinds = (kind) => new Set(both.filter((p) => p.kind === kind).map((p) => p.id)).size
  const hers = [...new Set([...authored.keys()].flatMap((id) => /^heroine\/([^/]+)\//.exec(id)?.[1] ?? []))], has = (steps) => hers.filter((her) => steps.every((step) => authored.has(`heroine/${her}/${step}`))).length
  const chaptersOf = (pieces) => { const by = new Map(); for (const { id, kind } of pieces.values()) { const n = kind === 'chapter' && /^party\/(\d+)\//.exec(id)?.[1]; if (n) by.set(n, (by.get(n) ?? 0) + 1) } return by }
  const golden = chaptersOf(standIn), written = chaptersOf(authored)
  const own = { openings: has(OPENING), roads: has(ROAD), endings: has(['ending']), chapters: [...written].filter(([n, count]) => count >= (golden.get(n) ?? 1)).length }
  // A stand-in is lent: an opening to anybody, and a road or an ending to whoever's portrayal has been reviewed.
  const lent = (steps) => steps.every((step) => standIn.has(`heroine/anyone/${step}`)), open = [...standIn.values()].find(({ kind }) => kind === 'eligibility')?.data.approved.length ?? 0
  const people = [...standIn.values()].filter(({ id, data }) => id.startsWith('person/') && data.party !== undefined).length
  return {
    places: kinds('place'), sheets: [...standIn.keys(), ...authored.keys()].filter((id) => id.startsWith('sheet/')).length, ...own,
    standIns: { openings: lent(OPENING) ? people - own.openings : 0, roads: lent(ROAD) ? open - own.roads : 0, endings: lent(['ending']) ? open - own.endings : 0, chapters: golden.size - own.chapters },
  }
}
