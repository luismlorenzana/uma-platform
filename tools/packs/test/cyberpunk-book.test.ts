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

it('holds dates without approved cuts and never grants marriage for the proposal', () => {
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
  expect(authored.some(piece => piece.id.startsWith(id('date/')))).toBe(false)
  expect(checkPieces(authored, standIn)).toEqual([])
})

it('holds an unresolved voice or place without turning speech into narration or publishing half a scene', () => {
  const missing = { line: { speaker: 'unlisted', text: 'Piro.' } }
  const captain = { line: { speaker: 'captain', text: 'Maven.' } }
  acceptInvented(homes, 'cyberpunk', { 'stories/frequency/invented-road.json': {
    id: 'invented-road', title: 'Vori', kind: 'road', act: 0, owner: heroine, cast: [heroine], after: [],
    scenes: [
      { id: 'met', steps: [line, { choice: 'ask', options: [
        { id: 'a', label: 'Veral', then: [captain] }, { id: 'b', label: 'Nolis', then: [missing] },
      ] }] },
      { id: 'friend', place: 'unregistered', steps: [line] },
      { id: 'trusted', steps: [line] },
    ],
  } })
  const { authored, unread } = read('cyberpunk', homes)
  expect(authored.map(p => p.id)).toEqual([id('trusted')])
  expect(unread).toHaveLength(3)
})

it('awards dating only on the marked choice even when an earlier prompt has different answers', () => {
  const first = { choice: 'first', options: [{ id: 'up', label: 'A', then: [line] }, { id: 'down', label: 'B', then: [line] }] }
  const offer = { choice: 'later', options: [{ id: 'no', label: 'C', then: [line] }, { id: 'yes', label: 'D', then: [line] }] }
  acceptInvented(homes, 'cyberpunk', { 'stories/frequency/invented-road.json': {
    id: 'invented-road', title: 'Vori', kind: 'road', act: 0, owner: heroine, cast: [heroine], after: [],
    scenes: [{ id: 'dating', yes: 'yes', steps: [first, offer, { when: 'up', then: [line] }] }],
  } })
  const { authored, standIn } = read('cyberpunk', homes)
  const steps = find(authored, id('courtship'), 'scene')!.data.steps
  expect(steps[0]).toMatchObject({ options: [{ then: [said] }, { then: [said] }] })
  expect(steps[1]).toMatchObject({ options: [{ then: [said] }, { then: [said, { earn: 'tier/dating' }] }] })
  expect(steps[2]).toEqual({ when: 'first', is: 'up', then: [said] })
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

it('reads wrapped commands, keeps the prompt, and binds a branch to the selected option', () => {
  const page = {
    id: 'invented-errand', title: 'Inlet', act: 0, owner: heroine, kind: 'errand', after: [], cast: [heroine],
    scenes: [{ id: 'start', steps: [
      { op: 'narrate', text: 'The path bends.' },
      { op: 'speak', speaker: heroine, text: line.line.text },
      { op: 'choice', prompt: 'Which side?', options: [
        { id: 'left', label: 'Left', then: [line] }, { id: 'right', label: 'Right', then: [line] },
      ] },
      { op: 'branch', condition: 'right', then: [line] },
      { op: 'action', command: 'battle' },
    ] }],
  }
  const file = 'stories/frequency/invented-errand.json'
  acceptInvented(homes, 'cyberpunk', { [file]: { schemaVersion: 1, header: { id: page.id }, body: page } })
  const steps = find(read('cyberpunk', homes).authored, id('opening-1'), 'scene')!.data.steps
  expect(steps).toEqual([
    { narrate: 'The path bends.' }, said,
    expect.objectContaining({ prompt: 'Which side?' }),
    { when: 'start-prompt-3', is: 'right', then: [said] }, { battle: 'opening' },
  ])
  acceptInvented(homes, 'cyberpunk', { [file]: { schemaVersion: 2, header: { id: page.id }, body: page } })
  expect(() => read('cyberpunk', homes)).toThrow('unsupported version')
})
