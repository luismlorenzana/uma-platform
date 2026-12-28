import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { checkPieces, type Piece } from '@luismlorenzana/uma-engine'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { read } from '../src/compile.ts'
import type { Homes } from '../src/homes.ts'
import { soul, writeHomes } from './homes.ts'
import { acceptInvented } from './invented.ts'

let folder: string
let homes: Homes
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'invented-cyberpunk-'))
  homes = writeHomes(folder)
})
afterEach(() => rmSync(folder, { force: true, recursive: true }))

const heroine = soul(1)
const line = { line: { speaker: heroine, text: 'Hernal waits.' } }
const said = { say: heroine, line: line.line.text }
const id = (part: string) => `heroine/${heroine}/${part}`
const find = <K extends Piece['kind']>(list: readonly Piece[], key: string, kind: K) =>
  list.find((piece) => piece.id === key && piece.kind === kind) as Piece<K> | undefined

it('refuses a receipt pointing outside the current edition even when its text is absent', () => {
  const relative = 'stories/chapters/invented.json'
  acceptInvented(homes, 'cyberpunk', { [relative]: {} })
  rmSync(join(homes.story, 'books/cyberpunk/book', relative))
  expect(() => read('cyberpunk', homes)).toThrow('current stories/frequency edition')
})

it('maps party chapters and both personal opening scenes to the playable slots', () => {
  const base = read('cyberpunk', homes)
  const party = base.registers.parties.find(({ n }) => n === 1)!.members.slice()
  acceptInvented(homes, 'cyberpunk', {
    'stories/frequency/p1-strike.json': {
      id: 'p1-strike', title: 'Berol', kind: 'strike', act: 1, party: 1, cast: party, after: ['p1-chat'],
      scenes: [{ id: 'before', steps: [line] }, { id: 'fight', steps: [{ battle: 'velkor' }] }, { id: 'after', steps: [line] }],
    },
    'stories/frequency/invented-errand.json': {
      id: 'invented-errand', title: 'Folven', kind: 'errand', act: 0, owner: heroine, cast: [heroine], after: [],
      scenes: [{ id: 'errand-1', steps: [line, { battle: 'vellin' }] }],
    },
    'stories/frequency/invented-callback.json': {
      id: 'invented-callback', title: 'Orklin', kind: 'callback', act: 0, owner: heroine, cast: [heroine], after: ['invented-errand'],
      scenes: [{ id: 'callback-1', steps: [line] }],
    },
  })
  const { authored, standIn } = read('cyberpunk', homes)
  expect(find(authored, id('opening-1'), 'scene')?.data.steps).toEqual([said, { battle: 'opening' }])
  expect(find(authored, id('opening-2'), 'scene')?.data.steps).toEqual([said])
  expect(find(authored, 'party/1/strike', 'chapter')?.data.after).toEqual(['party/1/chat'])
  expect(find(authored, 'party/1/strike/fight', 'scene')?.data.steps).toContainEqual({ battle: 'party/1/strike/objective' })
  expect(checkPieces(authored, standIn)).toEqual([])
})

it('uses the Frequency date cut so refusal never plays the private night or morning', () => {
  acceptInvented(homes, 'cyberpunk', { 'stories/frequency/invented-road.json': {
    id: 'invented-road', title: 'Orel', kind: 'road', act: 0, owner: heroine, cast: [heroine], after: [],
    scenes: [
      { id: 'met', place: 'here', steps: [line] },
      { id: 'proposal', place: 'here', yes: 'yes', steps: [
        line, { choice: 'vow', options: [{ id: 'yes', label: 'Frelna', then: [line] }, { id: 'later', label: 'Verin', then: [line] }] },
      ] },
      { id: 'aboard', place: 'here', steps: [
        { narrate: 'Velpin comes.' }, line,
        { choice: 'offer', options: [
          { id: 'a', label: 'Gralvo', then: [{ narrate: 'Pernat closes.' }, { narrate: 'Morven rises.' }, line] },
          { id: 'b', label: 'Nerun', then: [line] },
        ] },
      ] },
    ],
  } })
  const { authored, standIn } = read('cyberpunk', homes)
  expect(find(authored, id('met'), 'scene')?.data.steps).toEqual([said, { earn: 'tier/met' }])
  expect(find(authored, id('true-love'), 'scene')).toBeUndefined()
  expect(find(authored, id('date/1/invite'), 'scene')?.data.steps[1]).toMatchObject({ options: [{ id: 'stay' }, { id: 'not-tonight' }] })
  expect(find(authored, id('date/1/night'), 'scene')?.data.steps).toEqual([{ narrate: 'Pernat closes.' }, { door: true }])
  expect(find(authored, id('date/1/morning'), 'scene')?.data.steps).toEqual([{ narrate: 'Morven rises.' }, said])
  expect(find(authored, id('date/1/not-tonight'), 'scene')?.data.steps).toEqual([said])
  expect(checkPieces(authored, standIn)).toEqual([])
})

it('uses the registered pair and home and resolves the game chapter prerequisite', () => {
  const cast = [heroine]
  const page = { title: 'Erval', act: 4, cast, scenes: [{ id: 'scene', steps: [line] }] }
  acceptInvented(homes, 'cyberpunk', {
    'stories/frequency/first-1-boarding.json': { ...page, id: 'first-1-boarding', kind: 'boarding', after: ['p1-lieutenant', 'p2-lieutenant'] },
    'stories/frequency/first-capital.json': { ...page, id: 'first-capital', kind: 'capital', system: 'first', after: ['first-1-boarding'] },
    'stories/frequency/invented-true-ending.json': { ...page, id: 'invented-true-ending', kind: 'true-ending', after: ['lark'] },
  })
  const { authored, standIn } = read('cyberpunk', homes)
  expect(find(authored, 'pair/1/boarding', 'chapter')?.data.after).toEqual(['party/1/lieutenant', 'party/2/lieutenant'])
  expect(find(authored, 'home/first/capital', 'chapter')?.data.after).toEqual(['pair/1/boarding'])
  expect(find(authored, 'story/true-ending', 'chapter')?.data.after).toEqual(['story/ending'])
  expect(checkPieces(authored, standIn)).toEqual([])
})
