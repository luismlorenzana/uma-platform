import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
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
    [`text/chapters/${gathering}.json`]: chapter(gathering, [scene('scene', [spoken])]),
  })
  const { authored, standIn } = read('farm', homes)
  const opening = `heroine/${heroine}/opening`
  expect(find(authored, `${opening}-1`, 'scene')?.data.steps[0]).toEqual(spoken)
  expect(find(authored, `${opening}-2`, 'scene')?.data.steps).toContainEqual({ battle: 'opening' })
  expect(find(authored, 'party/1/chat', 'chapter')?.data.after).toEqual([`${opening}-2`])
  for (const who of cast) expect(find(authored, `heroine/${who}/gathering`, 'scene')?.data.steps[0]).toEqual(spoken)
  expect(checkPieces(authored, standIn)).toEqual([])
})

it('reads the Farm arrival, authored refusal, marriage and final move, and counts foe profiles', () => {
  acceptInvented(homes, 'farm', {
    [`text/home/${heroine}.json`]: {
      soulId: heroine, name: 'Dremlin',
      bible: { perks: { early: 'Vorpen works.' }, giftLines: { liked: ['Stravo gleams.'] } },
      events: [
        { id: 'arrival', steps: [spoken] },
        { id: 'confession', steps: [{ choice: [{ text: 'Avren', answer: 'yes', then: [spoken] }, { text: 'Drovel', answer: 'not-yet', then: [spoken] }] }] },
        { id: 'proposal', steps: [{ narrate: 'Korlun listens.' }] },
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
  expect(find(authored, at('true-love'), 'scene')?.data.steps).toEqual([{ narrate: 'Korlun listens.' }, spoken, { earn: 'tier/true-love' }])
  expect(find(authored, at('ending'), 'scene')?.data.steps).toContainEqual({ narrate: 'Pelkin stays.' })
  expect(find(authored, at('perk/friend'), 'line')?.data.line).toBe('Vorpen works.')
  expect(unread).toEqual([{ kind: 'Farm foe profiles', count: 1 }])
  expect(checkPieces(authored, standIn)).toEqual([])
})
