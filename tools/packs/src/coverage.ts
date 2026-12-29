// What the first release shows in approved art, and what's still a stand-in: `pnpm art:coverage <game>`. By slot and soul ID,
// never by name.
import { artKey, isKeyArt, type ArtSlot, type Game } from '@luismlorenzana/uma-engine'
import { needs, slotKind, type Roster } from '@luismlorenzana/uma-stand-in-art'
import type { Registers } from '@uma-platform/stand-in-story/tools'
import { RELEASED } from './compile.ts'
import type { Shelf } from './pictures.ts'

/** The first release's ten: Parties 1 and 2, with every foe of theirs who has a name. */
export function firstRelease({ parties, pairs, homes }: Registers): Roster & { heroines: string[]; foes: string[] } {
  const two = parties.filter(({ n }) => RELEASED.includes(n)), heroines = two.flatMap(({ members }) => [...members]), pair = pairs.find(({ n }) => n === two[0]!.pair)!, home = homes.find(({ id }) => id === pair.home)!
  const foes = [...two.map(({ lieutenant }) => lieutenant), pair.herald, home.herald, ...home.queens ?? []].filter((slot): slot is string => !!slot)
  return { heroines, foes, places: [], maps: [], icons: [] }
}

export interface Row { kind: string; artist: 'character' | 'code'; need: number; approved: number; /** Moments no stand-in may fill. */ key: number }
export interface Coverage { rows: Row[]; left: string[]; /** Still waiting for a picture, and shown as nothing until then. */ held: string[]; unnamed: number }

export function coverage(game: Game, roster: Roster, shelf: Shelf): Coverage {
  const have = shelf.approved.map(({ slot }) => artKey(slot)), done = new Set(have), rows = new Map<string, Row>()
  // An approved expression page belongs to the speaker across all looks.
  const supplied = (slot: ArtSlot) => done.has(artKey(slot)) || (slot.kind === 'expression' &&
    done.has(artKey({ kind: 'expression', subject: slot.subject, ...(slot.mood && { mood: slot.mood }) })))
  // Places, icons and effects are drawn in code, so they aren't a gap in the library.
  const mine: { slot: ArtSlot; artist: Row['artist'] }[] = [
    ...needs(game, roster), { slot: { kind: 'splash' as const, subject: 'title' }, artist: 'character' as const },
    ...roster.heroines.map((subject) => ({ slot: { kind: 'splash' as const, subject, look: 'opening-2' }, artist: 'character' as const })),
  ].filter(({ artist }) => artist === 'character')
  for (const { slot, artist } of mine) {
    const row = rows.get(slot.kind) ?? { kind: slotKind(slot.kind).label, artist, need: 0, approved: 0, key: 0 }
    row.need++
    if (supplied(slot)) row.approved++
    else if (isKeyArt(slot)) row.key++
    rows.set(slot.kind, row)
  }
  const left = mine.filter(({ slot }) => !supplied(slot)), keys = (list: typeof mine) => [...new Set(list.map(({ slot }) => artKey(slot)))]
  return { rows: [...rows.values()], left: keys(left), held: keys(left.filter(({ slot }) => isKeyArt(slot))), unnamed: shelf.unnamed }
}
