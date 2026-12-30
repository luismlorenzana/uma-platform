import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { DATE_LOOKS } from '@luismlorenzana/uma-engine'
import { dateLabels } from './wardrobe.js'

test('published date controls accept exactly the synthetic gallery groups in order', () => {
  const fixture = JSON.parse(readFileSync(new URL('../../art-library/test-fixtures.json', import.meta.url), 'utf8'))
  expect(fixture.synthetic).toBe(true)
  expect(fixture.dates).toEqual(DATE_LOOKS)
  for (const group of DATE_LOOKS) {
    expect(fixture.rows.filter((row: { label?: string }) => row.label === dateLabels[group])).toHaveLength(3)
  }
})
