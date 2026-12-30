import { createHash } from 'node:crypto'
import { expect, test } from 'vitest'
import { DATE_LOOKS, type Piece } from '@luismlorenzana/uma-engine'
import { applyDateArt } from '../src/date-art.ts'

test('approved selectors distinguish identical activities and reject a changed card or layer', () => {
  const cards = DATE_LOOKS.map((_, i) => ({
    kind: 'date', id: 'heroine/demo/date/' + (i + 1), source: 'authored',
    data: { title: 'Demo ' + i, place: 'here', kind: 'walk', availability: { schedule: 'off-duty' } },
  })) as Piece[]
  const rows = cards.map(({ id, source, data }, i) => ({ id, source,
    cardSha256: createHash('sha256').update(JSON.stringify(data)).digest('hex'), dateLook: DATE_LOOKS[4-i]! }))
  const result = applyDateArt(cards, [...rows].reverse())
  expect(result).toEqual(cards.map((card, i) => ({ ...card, data: { ...card.data, dateLook: rows[i]!.dateLook } })))
  expect(applyDateArt(cards, [])).toBe(cards)
  expect(() => applyDateArt(cards, [...rows, rows[0]!])).toThrow()
  expect(() => applyDateArt(cards, [{ ...rows[0]!, source: 'stand-in' }])).toThrow()
  expect(() => applyDateArt(cards, [{ ...rows[0]!, cardSha256: '0'.repeat(64) }])).toThrow()
  expect(() => applyDateArt(cards.slice(1), rows)).toThrow()
})
