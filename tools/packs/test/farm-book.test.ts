import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { checkPieces, readScene, type Piece } from '@luismlorenzana/uma-engine'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { read } from '../src/compile.ts'
import type { Homes } from '../src/homes.ts'
import { soul, writeHomes } from './homes.ts'
import { acceptInvented } from './invented.ts'

let folder: string
let homes: Homes
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'invented-farm-'))
  homes = writeHomes(folder)
})
afterEach(() => rmSync(folder, { force: true, recursive: true }))

const first = 'text/world/opening.json'
const heroine = soul(1)
const spoken = { say: heroine, line: 'Vrelkin skips twice.' }
const chapter = (id: string, scenes: unknown[]) => ({ id, title: 'Kendril', journal: 'Velto waits.', threadHome: { line: 'Murnel follows.' }, scenes })
const scene = (id: string, steps: unknown[]) => ({ id, beat: id, place: 'here', steps })
const find = <K extends Piece['kind']>(pieces: readonly Piece[], id: string, kind: K) =>
  pieces.find((piece) => piece.id === id && piece.kind === kind) as Piece<K> | undefined

it('reads a first morning only when its full-file receipt is accepted', () => {
  const files = { [first]: { steps: [{ narrate: 'Grelkmor stirs.' }, { wait: 250 }] } }
  acceptInvented(homes, 'farm', files, 'draft')
  expect(read('farm', homes).authored).toEqual([])
  acceptInvented(homes, 'farm', files)
  const { authored, standIn, unread } = read('farm', homes)
  expect(checkPieces(authored, standIn)).toEqual([])
  expect(find(authored, 'story/first-day/scene', 'scene')?.data.steps[0]).toEqual({ narrate: 'Grelkmor stirs.' })
  expect(unread).toEqual([{ kind: 'Farm wait', count: 1 }])
})

it('uses the Farm plan to split a solo and put a gathering onto all five roads', () => {
  const bloom = 'bloom-invented', gathering = 'gathering-invented'
  const original = read('farm', homes)
  const cast = original.registers.parties.find(({ n }) => n === 1)!.members.slice()
  const chapters = [
    { id: bloom, kind: 'bloom', act: 0, team: 1, cast: [heroine], leads: [heroine], needs: [], enemies: [] },
    { id: gathering, kind: 'gathering', act: 0, team: 1, cast, needs: [bloom], enemies: [] },
  ]
  writeFileSync(join(homes.story, 'books/farm/book/registers/plan.json'), JSON.stringify({ chapters }))
  acceptInvented(homes, 'farm', {
    [`text/chapters/${bloom}.json`]: chapter(bloom, [
      scene('hook', [spoken, { choice: [{ text: 'Trolven', flag: 'green:way' }, { text: 'Zerkin' }] }]),
      scene('objective', [{ when: 'green:way', then: [spoken] }, { battle: { kind: 'objective', place: 'here' } }]),
    ]),
    [`text/chapters/${gathering}.json`]: {
      schemaVersion: 1, header: { id: gathering }, body: chapter(gathering, [scene('scene', [spoken])]),
    },
  })
  const { authored, standIn } = read('farm', homes)
  const opening = `heroine/${heroine}/opening`
  expect(find(authored, `${opening}-1`, 'scene')?.data.steps[0]).toEqual(spoken)
  expect(find(authored, `${opening}-2`, 'scene')?.data.steps).toContainEqual({ battle: 'opening' })
  expect(find(authored, 'party/1/chat', 'chapter')?.data.after).toEqual([`${opening}-2`])
  for (const who of cast) expect(find(authored, `heroine/${who}/gathering`, 'scene')?.data.steps[0]).toEqual(spoken)
  expect(checkPieces(authored, standIn)).toEqual([])
  acceptInvented(homes, 'farm', {
    [`text/chapters/${bloom}.json`]: { schemaVersion: 1, header: { id: bloom }, body: chapter(gathering, [scene('scene', [spoken])]) },
  })
  expect(() => read('farm', homes)).toThrow(/chapter does not match/)
})

it('reads the Farm arrival, authored refusal, marriage and final move, and counts foe profiles', () => {
  acceptInvented(homes, 'farm', {
    [`text/home/${heroine}.json`]: {
      soulId: heroine, name: 'Dremlin',
      bible: { perks: { early: 'Vorpen works.' }, giftLines: { liked: ['Stravo gleams.'] } },
      events: [
        { id: 'arrival', steps: [spoken] },
        { id: 'confession', steps: [{ choice: [{ text: 'Avren', answer: 'yes', then: [spoken] }, { text: 'Drovel', answer: 'not-yet', then: [spoken] }] }] },
        { id: 'proposal', steps: [
          { choice: [{ text: 'Avren', answer: 'yes', then: [spoken] }, { text: 'Drovel', answer: 'not-yet', then: [spoken] }] },
          { narrate: 'A nod.' },
        ] },
        { id: 'wedding', steps: [spoken] },
        { id: 'moving-in', steps: [{ narrate: 'Pelkin stays.' }] },
      ],
    },
    'text/foes.json': { foes: { 'velnor': { pactName: 'Fralv', pactLook: 'Delvin' } } },
  })
  const { authored, standIn, unread } = read('farm', homes)
  const at = (part: string) => `heroine/${heroine}/${part}`
  expect(find(authored, at('met'), 'scene')?.data.steps).toContainEqual({ earn: 'tier/met' })
  expect(find(authored, at('courtship'), 'scene')?.data.steps[0]).toMatchObject({ options: [
    { id: 'yes', then: [spoken, { earn: 'tier/dating' }] }, { id: 'not-yet', then: [spoken] },
  ] })
  const marriage = find(authored, at('true-love'), 'scene')!.data
  const question = readScene(marriage, {}).beats.at(-1)
  if (question?.kind !== 'choice') throw new Error('The proposal must stop before the ceremony')
  const later = readScene(marriage, { [question.id]: 'not-yet' })
  expect(later.earned).toEqual([])
  expect(later.beats.at(-1)).toMatchObject({ kind: 'narrate', line: 'A nod.' })
  const accepted = readScene(marriage, { [question.id]: 'yes' })
  expect(accepted.earned).toEqual(['tier/true-love'])
  expect(accepted.beats.at(-1)).toMatchObject({ kind: 'say', line: spoken.line })
  expect(find(authored, at('ending'), 'scene')?.data.steps).toContainEqual({ narrate: 'Pelkin stays.' })
  expect(find(authored, at('perk/friend'), 'line')?.data.line).toBe('Vorpen works.')
  expect(unread).toEqual([{ kind: 'Farm foe profiles', count: 1 }])
  expect(checkPieces(authored, standIn)).toEqual([])
})

it('holds unsigned ceremonies and ambiguous offers without changing the golden road', () => {
  acceptInvented(homes, 'farm', {
    [`text/home/${heroine}.json`]: {
      soulId: heroine, name: 'Velnim', bible: { perks: {} },
      events: [
        { id: 'confession', steps: [{ choice: [{ text: 'First' }, { text: 'Second' }] }] },
        { id: 'wedding', steps: [spoken] },
      ],
    },
  })
  const { authored, unread } = read('farm', homes)
  expect(authored).toEqual([])
  expect(unread).toEqual([
    { kind: 'Farm confession without a clear agreement', count: 1 },
    { kind: 'Farm wedding without a clear agreement', count: 1 },
  ])
})

it('rejects a signed home belonging to another owner and duplicated native events', () => {
  const path = `text/home/${heroine}.json`
  const event = { id: 'arrival', steps: [spoken] }
  const home = { soulId: soul(2), name: 'Krelkin', bible: { perks: {} }, events: [event] }
  acceptInvented(homes, 'farm', { [path]: home })
  expect(() => read('farm', homes)).toThrow(/owner does not match/)
  acceptInvented(homes, 'farm', { [path]: { ...home, soulId: heroine, events: [event, event] } })
  expect(() => read('farm', homes)).toThrow(/repeated event/)
})

it('keeps the reviewed date on hold without a boundary or a stable selection', () => {
  acceptInvented(homes, 'farm', {
    [`text/home/${heroine}.json`]: {
      soulId: heroine, name: 'Kelvi', bible: { perks: {} },
      events: Array.from({ length: 19 }, (_, i) => ({ id: `date-${19 - i}`, steps: [spoken] })),
    },
  })
  const { authored, unread } = read('farm', homes)
  expect(authored).toEqual([])
  expect(unread).toEqual([{ kind: 'Farm dates without an invitation and morning boundary', count: 19 }])
})

it('reads native operations, keeps anonymous branches distinct and holds a world scene until it has a destination', () => {
  const files = {
    [first]: { schemaVersion: 1, header: { id: 'trip-one' }, body: { steps: [
      { op: 'action', command: 'place', args: { place: 'here' } },
      { op: 'speak', speaker: heroine, text: spoken.line },
      { op: 'choice', prompt: null, options: [
        { id: null, label: 'Avren', flag: 'way-1', then: [spoken] },
        { id: null, label: 'Drovel', flag: null, then: [{ narrate: 'Sproki.' }] },
      ] },
      { op: 'branch', condition: 'way-1', then: [{ op: 'narrate', text: 'Krolena.' }], else: [spoken] },
    ] } },
    'text/world/little-test.json': { schemaVersion: 1, header: { id: 'trip-two' }, body: { steps: [spoken] } },
  }
  acceptInvented(homes, 'farm', files)
  const { authored, standIn, unread } = read('farm', homes)
  const opening = find(authored, 'story/first-day/scene', 'scene')!.data
  expect(opening.cast).toContain(heroine)
  const choice = readScene(opening, {}).beats.at(-1)
  if (choice?.kind !== 'choice') throw Error('Missing question')
  expect(choice.options.map(o => o.id)).toEqual(['answer-1', 'answer-2'])
  const firstAnswer = readScene(opening, { [choice.id]: 'answer-1' })
  const otherAnswer = readScene(opening, { [choice.id]: 'answer-2' })
  expect(firstAnswer.earned).toHaveLength(1)
  expect(otherAnswer.earned).toEqual([])
  const known = readScene(opening, { [choice.id]: 'answer-1' }, heroine, key => firstAnswer.earned.some(award => award === key) ? 'yes' : undefined)
  expect(known.beats.some(beat => beat.kind === 'narrate' && beat.line === 'Krolena.')).toBe(true)
  expect(otherAnswer.beats.filter(beat => beat.kind === 'say')).toHaveLength(2)
  expect(unread).toEqual([{ kind: 'Farm world scene awaiting a destination', count: 1 }])
  expect(checkPieces(authored, standIn)).toEqual([])
})
