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

it('keeps unbound native dates on golden and rewards only yes', () => {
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
  const { authored, standIn, unread } = read('quest', homes)
  expect(find(authored, id('courtship'), 'scene')?.data.steps[1]).toMatchObject({ options: [
    { id: 'yes', then: [said, { earn: 'tier/dating' }] }, { id: 'later', then: [said] },
  ] })
  expect(authored.some((piece) => piece.id.startsWith(id('date/')))).toBe(false)
  expect(unread).toContainEqual({ kind: 'Quest date awaiting binding and boundaries', count: 3 })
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
    dates: {},
  } })
  const { authored, unread } = read('quest', homes)
  expect(authored.map(p => p.id)).toEqual([id('met')])
  expect(unread).toEqual(expect.arrayContaining([
    { kind: 'Quest player attribution', count: 1 },
    { kind: 'Quest speakers without a person register entry', count: 1 },
    { kind: 'Quest tier reward awaiting consent mapping', count: 1 },
  ]))
})

it('holds every component when one native activity lacks review bindings', () => {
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
  expect(unread).toContainEqual({ kind: 'Quest date awaiting binding and boundaries', count: 1 })
})

it('checks profile ownership and keeps planning fields out of the playable road', () => {
  const key = `text/heroines/${heroine}.json`
  const record = { schemaVersion: 1, header: { id: key, owner: heroine }, body: { dates: {}, perks: [] } }
  acceptInvented(homes, 'quest', { [key]: record })
  expect(read('quest', homes)).toMatchObject({
    authored: [], unread: [{ kind: 'Quest profile awaiting field bindings', count: 1 }],
  })
  acceptInvented(homes, 'quest', { [key]: { ...record, header: { id: key, owner: soul(2) } } })
  expect(() => read('quest', homes)).toThrow(/disagree/)
})

it('reads native chapter instructions and retains answer order, flags, prompt and later conditions', () => {
  const chapterId = 'party/1/chat', file = 'text/chapters/invented.json'
  const chapter = { title: 'Eltovo', act: 0, journal: 'Alvem glows.', thread: 'Kelvo follows.', foes: [] }
  const options: { id: string; label: string; then: typeof say[]; flag: string | null }[] = [
    { id: 'decline', label: 'A', then: [say], flag: null },
    { id: 'agree', label: 'B', then: [say], flag: null },
  ]
  const record = {
    schemaVersion: 1, header: { id: file },
    body: { ...chapter, id: chapterId, cast: [heroine], after: [], steps: [
      { kind: 'scene', scene: chapterId + '/first', steps: [
        { op: 'narrate', text: 'A lantern glows.' },
        { op: 'speak', ...say },
        { op: 'choice', form: { key: 'ask' }, prompt: 'Which track?', options },
      ] },
      { kind: 'road', scene: chapterId + '/road', steps: [
        { op: 'branch', condition: 'agree', then: [say] }, { op: 'action', command: 'battle' },
      ] },
      { kind: 'fight', scene: chapterId + '/fight', steps: [{ op: 'action', command: 'battle' }] },
    ] },
  }
  acceptInvented(homes, 'quest', { [file]: record })
  const { authored } = read('quest', homes)
  const scene = (part: string) => find(authored, chapterId + '/' + part, 'scene')?.data.steps
  expect(scene('first')).toEqual([{ narrate: 'A lantern glows.' }, said, {
    choice: 'ask', prompt: 'Which track?', options: [
      { id: 'decline', label: 'A', then: [said] }, { id: 'agree', label: 'B', then: [said] },
    ],
  }])
  expect(scene('road')).toEqual([
    { when: chapterId + '/first#ask', is: 'agree', then: [said] }, { battle: chapterId + '/road' },
  ])
  expect(scene('fight')?.[0]).toEqual({ battle: chapterId + '/objective' })

  options[1]!.flag = 'invented'
  acceptInvented(homes, 'quest', { [file]: record })
  expect(read('quest', homes).authored).toEqual([])
})
