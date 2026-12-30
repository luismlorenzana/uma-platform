import { expect, it } from 'vitest'
import { DATE_LOOKS } from '@luismlorenzana/uma-engine'
import { readAlbum } from '../src/album.ts'
import type { Game } from '../src/contracts.ts'
import { COUNTS } from '../src/beats.ts'
import { parseRoad } from '../src/parse.ts'

// The two outings run in reverse order. A single kind is valid under several different headings.
const options = ['pajama', 'work', 'night-out', 'day-out', 'swimsuit', 'day-out', 'night-out'] as const
const gates = ['any', 'work', 'open', 'open', 'open', 'ship', 'port'] as const
const cards = options.map((look, i) => '% activity date/' + (i + 1) + ' ' + look + ' walk ' + gates[i])
const body = Array.from({ length: COUNTS.dates }, (_, n) => ['', '/invite', '/night', '/morning', '/not-tonight']
  .map(end => '# date/' + (n + 1) + end + ' | Example ' + (n + 1) + '\nA synthetic fixture.')).flat().join('\n')
const pieces = parseRoad(body, 'test', new Set())
const album = (list: string[], game: Game = 'cyberpunk') => readAlbum(list.join('\n'), pieces, game)

it('uses explicit story bindings, preserves selectable activities, and honors the venue', () => {
  const result = album([...cards].reverse())
  expect([...new Set([...result.values()].map(d => d.dateLook))].sort()).toEqual([...DATE_LOOKS].sort())
  expect(result.get('date/3')).toEqual({ kind: 'walk', dateLook: 'night-out' })
  expect(result.get('date/6')).toMatchObject({ dateLook: 'day-out', availability: { venue: 'ship' } })
  expect(result.get('date/7')?.availability?.venue).toBe('port')
  expect(() => album(cards, 'farm')).toThrow()
  expect(() => album(cards, 'quest')).toThrow()
})

it('rejects missing branches, duplicate selectors, missing groups and an unknown gate', () => {
  expect(() => readAlbum(cards.join('\n'), pieces.slice(1), 'cyberpunk')).toThrow()
  expect(() => readAlbum(cards.join('\n'), [...pieces, pieces[0]!], 'cyberpunk')).toThrow()
  expect(() => album([...cards, cards[0]!])).toThrow()
  expect(() => album(cards.map(row => row.replace('swimsuit', 'work')))).toThrow()
  expect(() => album(cards.map(row => row.replace(' any', ' unexpected')))).toThrow()
  expect(() => album(cards.map(row => row.replace(' work walk work', ' work walk open')))).toThrow()
  expect(() => album(cards.map(row => row.replace('port', 'festival')))).toThrow()
  expect(() => album(cards.map(row => row.replace('swimsuit', 'unknown')))).toThrow()
  expect(() => album(cards.map(row => row.replace(' any', ' open')))).toThrow()
})
