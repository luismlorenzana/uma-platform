import { describe, expect, it } from 'vitest'
import { gridRows } from './grid.js'

describe('the virtual grid', () => {
  it('chunks exact, partial and invalid column counts without dropping an item', () => {
    expect(gridRows([1, 2, 3, 4, 5, 6], 5)).toEqual([[1, 2, 3, 4, 5], [6]])
    expect(gridRows([1, 2, 3], 2.8)).toEqual([[1, 2], [3]])
    expect(gridRows([1, 2], 0)).toEqual([[1], [2]])
    expect(gridRows([], 5)).toEqual([])
  })
})
