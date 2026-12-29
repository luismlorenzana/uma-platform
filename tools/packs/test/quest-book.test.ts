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
  folder = mkdtempSync(join(tmpdir(), 'invented-quest-'))
  homes = writeHomes(folder)
})
afterEach(() => rmSync(folder, { force: true, recursive: true }))

const heroine = soul(1)
const say = { speaker: heroine, text: 'Hernal waits.' }
const said = { say: heroine, line: say.text }
const id = (part: string) => `heroine/${heroine}/${part}`
const find = <K extends Piece['kind']>(list: readonly Piece[], key: string, kind: K) =>
  list.find((piece) => piece.id === key && piece.kind === kind) as Piece<K> | undefined

it('binds the two opening scenes and a party gathering without losing a branch', () => {
  const base = read('quest', homes)
  const cast = base.registers.parties.find(({ n }) => n === 1)!.members.slice()
  const opening = id('opening')
  const gather = 'party/1/gathering'
  const chat = 'party/1/chat'
  const chapter = { title: 'Eltovo', act: 0, journal: 'Alvem glows.', thread: 'Kelvo follows.', foes: [] }
  acceptInvented(homes, 'quest', {
    'text/chapters/invented-opening.json': {
      ...chapter, id: opening, cast: [heroine], after: [],
      steps: [
        { kind: 'hook', scene: `${opening}/hook`, steps: [say, { choice: 'offer', options: [{ id: 'take', label: 'Elvar' }, { id: 'leave', label: 'Derul' }] }] },
        { kind: 'road', scene: `${opening}/road`, steps: [{ when: 'take', then: [say] }, { battle: 'objective' }] },
      ],
    },
    'text/chapters/invented-gathering.json': {
      ...chapter, id: gather, cast, after: [opening], steps: [{ kind: 'scene', scene: `${gather}/scene`, steps: [say] }],
    },
    'text/chapters/invented-chat.json': {
      ...chapter, id: chat, cast, after: [gather], steps: [{ kind: 'scene', scene: `${chat}/scene`, steps: [say] }],
    },
  })
  const { authored, standIn } = read('quest', homes)
  expect(find(authored, id('opening-1'), 'scene')?.data.steps[0]).toEqual(said)
  expect(find(authored, id('opening-2'), 'scene')?.data.steps).toContainEqual({ when: `${id('opening-1')}#offer`, is: 'take', then: [said] })
  expect(find(authored, gather, 'chapter')?.data.after).toEqual([id('opening-2')])
  expect(find(authored, chat, 'chapter')?.data.after).toEqual([gather])
  for (const who of cast) expect(find(authored, `heroine/${who}/gathering`, 'scene')?.data.steps[0]).toEqual(said)
  expect(checkPieces(authored, standIn)).toEqual([])
})

it('keeps an authored invitation separate from the night and morning and rewards only yes', () => {
  const outing = { place: 'here', steps: [
    { narrate: 'Terlo gleams.' }, say,
    { choice: 'visit', options: [
      { id: 'leave', label: 'Verno', then: [say] },
      { id: 'stay', label: 'Aldren', then: [{ narrate: 'Ermel closes.' }, { narrate: 'Drelvo rises.' }, say] },
    ] },
  ] }
  acceptInvented(homes, 'quest', { 'text/roads/invented.json': {
    key: heroine, title: 'Vernol', town: 'here',
    perks: [{ rank: 'top', name: 'Trelkin', line: 'Grelvon greets.' }],
    road: { dating: [say, { choice: 'vow', options: [{ id: 'yes', label: 'Vekro', then: [say] }, { id: 'later', label: 'Alrem', then: [say] }] }] },
    dates: { work: outing, married: outing, any: outing },
  } })
  const { authored, standIn } = read('quest', homes)
  expect(find(authored, id('courtship'), 'scene')?.data.steps[1]).toMatchObject({ options: [
    { id: 'yes', then: [said, { earn: 'tier/dating' }] }, { id: 'later', then: [said] },
  ] })
  expect(find(authored, id('date/1'), 'date')?.data.anyDay).toBe(true)
  // Binding follows native keys even when the source order changes. Reserved slots keep their fallback.
  expect(find(authored, id('date/2'), 'date')?.data.work).toBe(true)
  expect(authored.filter((piece) => piece.kind === 'date').map(p => p.id)).toEqual([id('date/1'), id('date/2')])
  expect(find(authored, id('date/1/invite'), 'scene')?.data.steps[1]).toMatchObject({ options: [{ id: 'not-tonight', label: 'Verno' }, { id: 'stay', label: 'Aldren' }] })
  expect(find(authored, id('date/1/night'), 'scene')?.data.steps).toEqual([{ narrate: 'Ermel closes.' }, { door: true }])
  expect(find(authored, id('date/1/morning'), 'scene')?.data.steps).toEqual([{ narrate: 'Drelvo rises.' }, said])
  expect(find(authored, id('date/1/not-tonight'), 'scene')?.data.steps).toEqual([said])
  expect(find(authored, id('perk/true-love'), 'line')?.data.line).toBe('Grelvon greets.')
  expect(checkPieces(authored, standIn)).toEqual([])
})

it('keeps unresolved speakers, locations and ambiguous consent on the fallback layer', () => {
  const choice = { choice: 'ask', options: [{ id: 'yes', label: 'A' }, { id: 'later', label: 'B' }] }
  acceptInvented(homes, 'quest', { 'text/roads/invented.json': {
    key: heroine, title: 'Vernol', town: 'here', perks: [],
    road: {
      met: [say],
      friend: [{ ...choice, options: [{ id: 'first', label: 'A', then: [{ ...say, speaker: 'player' }] }, { id: 'second', label: 'B' }] }],
      trusted: [{ ...say, speaker: 'unknown-voice' }],
      dating: [say, choice, { ...choice, choice: 'other', options: [{ id: 'accept', label: 'A' }, { id: 'defer', label: 'B' }] }],
    },
    dates: { any: { place: 'missing-place', steps: [say] } },
  } })
  const { authored, unread } = read('quest', homes)
  expect(authored.map(p => p.id)).toEqual([id('met')])
  expect(unread).toEqual(expect.arrayContaining([
    { kind: 'Quest player attribution', count: 1 },
    { kind: 'Quest speakers without a person register entry', count: 1 },
    { kind: 'Quest tier reward awaiting consent mapping', count: 1 },
    { kind: 'Quest road location', count: 1 },
  ]))
})

it('holds the entire date if a third answer would be lost by the split', () => {
  acceptInvented(homes, 'quest', { 'text/roads/invented.json': {
    key: heroine, title: 'Vernol', town: 'here', perks: [], road: {},
    dates: { work: { place: 'here', steps: [
      { narrate: 'Terlo gleams.' }, say, { choice: 'visit', options: [
        { id: 'stay', label: 'A', then: [say, say, say] },
        { id: 'leave', label: 'B', then: [say] },
        { id: 'later', label: 'C', then: [say] },
      ] },
    ] } },
  } })
  const { authored, unread } = read('quest', homes)
  expect(authored).toEqual([])
  expect(unread).toContainEqual({ kind: 'Quest date invitation or outcomes', count: 1 })
})
