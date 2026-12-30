// What a pack has to hold before it's released: everything resolves, every name belongs to this game, the golden text keeps the
// voice page's numbers and the lines, and every one of the 200 has a road to play.
import { ALLIES, ANYONE, ART_FRAMES, DATE_LOOKS, artKey, checkPieces, memoryFiles, openLayer, openLibrary, type Piece } from '@luismlorenzana/uma-engine'
import { wordProblems } from '@luismlorenzana/uma-kit/checks'
import { registerProblems, checkRoad, nameOwners, OWNER } from '@uma-platform/stand-in-story/tools'
import { build, festivalsOf, type Sources } from './compile.ts'
import { plainFoes } from './foes.ts'
import { slotOf, wardrobe } from './pictures.ts'

/** A finding says which piece and what's wrong with it. It's for the person at this machine: never paste one anywhere public. */
export interface Problem { rule: 'register' | 'reference' | 'name' | 'golden' | 'road' | 'private' | 'picture' | 'sheet' | 'words' | 'fair'; piece: string; says: string }

/** What a full road has at least. Every one of the 200 has one, hers or the golden one. */
const ROAD = ['opening-1', 'opening-2', 'gathering', 'met', 'friend-1', 'friend-2', 'friend-3', 'trusted', 'courtship', 'true-love', 'birthday', 'ending'] as const

/** Every string a player could read, in a piece. */
function* said(value: unknown): Generator<string> {
  if (typeof value === 'string') yield value
  else if (value && typeof value === 'object') for (const inner of Object.values(value)) yield* said(inner)
}
/** What no story says in any world: an id, something unfinished, code, or a stand-in's name for itself. A pack of cards is fine. */
const NEVER_SAID = new Set(['an id', 'unfinished', 'code']), OF_OURS = /\bstand-?ins?\b|\bplaceholders?\b/i
/** Fields of the books' registers that are nobody's business but the owner's. None is ever read; this makes sure of it. */
const PRIVATE = new Set(['pick', 'picks', 'board', 'ranker', 'outfit', 'faces', 'facing', 'was', 'kept', 'tier'])
function* keys(value: unknown): Generator<string> {
  if (value && typeof value === 'object') for (const [key, inner] of Object.entries(value)) { if (!Array.isArray(value)) yield key; yield* keys(inner) }
}

export async function check(sources: Sources, owners = nameOwners()): Promise<Problem[]> {
  const { game, road, registers, standIn, authored, pictures } = sources, found: Problem[] = []
  const add = (rule: Problem['rule'], piece: string, says: string) => { found.push({ rule, piece, says }) }
  for (const says of registerProblems(registers)) add('register', 'the registers', says)
  for (const { piece, says } of sources.sheets.problems) add('sheet', piece, says)
  for (const { piece, at, says } of [...checkPieces(standIn), ...checkPieces(authored, standIn)]) add('reference', piece, `${at} ${says}`)
  for (const { piece, rule, detail } of checkRoad(road, owners).findings) add('golden', piece, `${rule}: ${detail}`)

  // A fair for a festival that isn't in the year is never played.
  const festivals = new Set(festivalsOf(sources))
  for (const { id, kind } of [...standIn, ...authored]) if (kind === 'fair' && !festivals.has(id.slice('fair/'.length))) add('fair', id, 'is for no festival in this game’s calendar')

  const here = new Set([...registers.people.map(({ id }) => id), ...registers.foes.map(({ slot }) => slot)]), heroines = new Set(registers.people.map(({ id }) => id)), plain = new Set(plainFoes(game))
  for (const [key, file] of Object.entries(pictures?.index.files ?? {})) {
    const slot = slotOf(key), frame = ART_FRAMES[slot.kind]
    if (!here.has(slot.subject) && !(slot.kind === 'foe' && plain.has(slot.subject)) && !(slot.kind === 'splash' && slot.subject === 'title' && !slot.look && !slot.mood)) add('picture', key, 'is of nobody in this game')
    if (slot.kind === 'foe' && heroines.has(slot.subject)) add('picture', key, 'is a Heroine, and a Heroine is never a foe')
    if (file.tile) {
      const { version, x, y, size } = file.tile
      if (slot.kind !== 'expression' || version !== 1 || ![x, y, size].every(Number.isSafeInteger) ||
        size < 1 || x < 0 || y < 0 || x + size > file.width || y + size > file.height) add('picture', key, 'has an invalid expression tile')
    } else if (Math.abs(file.width / file.height - frame.width / frame.height) > 0.02) add('picture', key, `is ${file.width} × ${file.height}, and its frame is ${frame.width} × ${frame.height}`)
    if (!file.from) add('picture', key, 'doesn’t say which approved picture it was made from')
  }

  // The 200 are the same women in every game, so a name of theirs is never another game's, on her own page or in anybody's mouth.
  const women = new Set(registers.people.map(({ id }) => `person/${id}`)), hers = new Set(registers.people.flatMap(({ name }) => [name, ...name.split(/\s+/)]))
  const foreign = Object.entries(owners).filter(([owner]) => owner !== OWNER[game]).flatMap(([, names]) => names).filter((name) => !hers.has(name)), pattern = foreign.length && new RegExp(`(?<![\\p{L}])(?:${foreign.map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})s?(?![\\p{Ll}])`, 'u')
  const all: Piece[] = [...standIn, ...authored]
  for (const piece of all) {
    const hit = pattern && !women.has(piece.id) && [...said(piece.data)].map((text) => pattern.exec(text)?.[0]).find(Boolean)
    if (hit) add('name', piece.id, `"${hit}" belongs to another game`)
    // Only what reads as words: an id on its own is where it should be.
    for (const text of said(piece.data)) if (/\p{L}\S*\s+\S*\p{L}/u.test(text)) {
      const bad = OF_OURS.exec(text)?.[0] ?? wordProblems([{ file: piece.id, line: 0, text }]).find(({ rule }) => NEVER_SAID.has(rule))?.found
      if (bad) add('words', piece.id, `says “${bad}”, which nobody in the game would`)
    }
    // A tier is something a scene asks about, never a field of a person.
    // Two of those words are also a public shape's own: a scene's faces, and the answers at a festival's dusk.
    for (const key of keys(piece.data)) if (PRIVATE.has(key) && !(key === 'faces' && piece.kind === 'scene') && !(key === 'picks' && piece.kind === 'fair')) add('private', piece.id, `has a field called ${key}`)
  }

  if (found.some(({ rule }) => rule === 'reference' || rule === 'register')) return found // A road can't be walked through a hole.
  const packs = await build(sources), open = (pack: typeof packs.standIn) => openLayer(pack.ref, memoryFiles(pack.files), game)
  const library = openLibrary(await open(packs.standIn), packs.authored && await open(packs.authored))
  await library.meet()
  const met = new Set(library.heroines())
  for (const { id } of registers.people) {
    if (!met.has(id)) { add('road', id, 'can’t be met'); continue }
    if (road.dateAlbum) {
      // Ask the real layered reader. A later authored card may shadow a single golden activity.
      const groups = new Set<string>()
      for (const key of road.dateAlbum.keys()) {
        const activity = await library.find(`heroine/${id}/${key}`, 'date').catch(() => undefined)
        const group = activity?.data.dateLook
        if (!group || !DATE_LOOKS.includes(group)) {
          add('road', key, 'the effective date card has no explicit visual pairing')
          continue
        }
        groups.add(group)
        for (const suffix of ['together', 'invite', 'night', 'morning', 'not-tonight']) {
          const scene = await library.find(`heroine/${id}/${key}/${suffix}`, 'scene').catch(() => undefined)
          if (!scene) add('road', key, 'missing date branch')
        }
      }
      for (const look of DATE_LOOKS) {
        if (!groups.has(look)) add('road', id, 'missing date group')
        if (!pictures) continue
        for (const slot of [
          { kind: 'splash', subject: id, look },
          { kind: 'portrait', subject: id, look: wardrobe[look]! },
        ] as const) {
          if (!pictures.index.files[artKey(slot)]?.from) add('picture', id, 'missing approved date pair')
        }
      }
    }
    for (const name of ROAD) {
      const scene = (await library.find(`heroine/${id}/${name}`, 'scene').catch(() => undefined))?.data
      if (!scene) add('road', id, `has no ${name}`)
      else if (JSON.stringify(scene).match(new RegExp(`"(?:${[ANYONE, ...ALLIES].join('|')})"|\\{ally\\d\\}`))) add('road', id, `${name} still names nobody`)
    }
  }
  return found
}
