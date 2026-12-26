// How each Heroine and each named foe fights, as her game's battle rules read it: one row of data each. The story lane writes
// them in the book's registers, `sheets.json` and `foe-sheets.json`, both `{ "sheets": { "<soul id or slot>": { … } } }`.
//
// A game deals a made-up sheet to whoever has none, so a pack can ship before they're all written. What a field may say is
// the game's own to check: its `packages/rules/battle` has the lists.
import { join } from 'node:path'
import type { Game, Piece } from '@luismlorenzana/uma-engine'
import type { Registers } from '@uma-platform/stand-in-story/tools'
import { readIfThere, type Homes } from './homes.ts'

type Row = Readonly<Record<string, unknown>>
interface Shape { kind: string; id: (whose: string) => string; needs: readonly string[]; may?: readonly string[] }
/** The fields each game's rules read, and no others: a register can carry more than a game should have. */
export const SHEETS: Readonly<Record<Game, { her: Shape; foe?: Shape }>> = {
  farm: {
    her: { kind: 'sheet', id: (her) => `sheet/${her}`, needs: ['element', 'style', 'part', 'habit', 'flourish'] },
    foe: { kind: 'lead', id: (slot) => `foe/${slot}/sheet`, needs: ['coven', 'rank'], may: ['twist', 'other'] },
  },
  quest: {
    her: { kind: 'sheet', id: (her) => `sheet/${her}`, needs: ['way', 'arm', 'art', 'gift', 'manner', 'lean'] },
    foe: { kind: 'foe-sheet', id: (slot) => `foe-sheet/${slot}`, needs: ['weak', 'fate', 'threads'] },
  },
  cyberpunk: { her: { kind: 'sheet', id: (her) => `sheet/${her}`, needs: ['role', 'stats', 'habit', 'signature'] } },
}

/** A Farm foe's sheet is in the book's register already: her coven, her rank, and for a Queen the other coven of her city. */
function fromRegister(game: Game, { foes }: Registers): Record<string, Row> {
  if (game !== 'farm') return {}
  const coven = (slot: string) => foes.find((foe) => foe.slot === slot)?.more?.element
  return Object.fromEntries(foes.map(({ slot, rank }) => {
    const other = slot.includes('.outer.') ? slot.replace('.outer.', '.inner.') : slot.replace('.inner.', '.outer.')
    return [slot, { coven: coven(slot), rank, ...(rank === 'queen' && { other: coven(other) }) }]
  }))
}

export interface SheetProblem { piece: string; says: string }
export interface Sheets { pieces: Piece[]; problems: SheetProblem[]; heroines: number; foes: number }
export function readSheets(game: Game, homes: Homes, registers: Registers): Sheets {
  const folder = join(homes.story, 'books', game, 'book/registers'), rows = (file: string) => readIfThere<{ sheets: Record<string, Row> }>(join(folder, file))?.sheets ?? {}
  const { her, foe } = SHEETS[game], problems: SheetProblem[] = []
  const make = (shape: Shape, all: Record<string, Row>, whose: ReadonlySet<string>) => Object.entries(all).flatMap(([id, row]): Piece[] => {
    const piece = shape.id(id), fields = [...shape.needs, ...shape.may ?? []], wrong = (says: string) => { problems.push({ piece, says }) }
    if (!whose.has(id)) { wrong('is of nobody in this game'); return [] }
    const missing = shape.needs.filter((field) => row[field] === undefined), extra = Object.keys(row).filter((field) => !fields.includes(field))
    if (missing.length) wrong(`has no ${missing.join(', ')}`)
    if (extra.length) wrong(`says ${extra.join(', ')}, which no rule reads`)
    return [{ id: piece, kind: shape.kind, source: 'stand-in', data: Object.fromEntries(fields.filter((field) => row[field] !== undefined).map((field) => [field, row[field]])) } as unknown as Piece]
  })
  const heroines = make(her, rows('sheets.json'), new Set(registers.people.map(({ id }) => id)))
  // What's written for a foe wins over what her register already says.
  const foes = foe ? make(foe, { ...fromRegister(game, registers), ...rows('foe-sheets.json') }, new Set(registers.foes.map(({ slot }) => slot))) : []
  return { pieces: [...heroines, ...foes], problems, heroines: heroines.length, foes: foes.length }
}
