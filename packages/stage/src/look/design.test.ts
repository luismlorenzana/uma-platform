import { Group } from 'three'
import { describe, expect, it, vi } from 'vitest'
import { DESIGNS, placeKit, placeProps, readDesign } from './design.js'
import { LookKit } from './kit.js'
import { PIECES } from './pieces.js'

describe('look catalogue', () => {
  it('keeps both reference layouts and their opening views', () => {
    const { square, tavern } = DESIGNS
    expect(square.template).toBe('outdoors')
    expect(tavern.template).toBe('room')
    if (square.template !== 'outdoors' || tavern.template !== 'room') throw new Error('templates')
    expect(square.houses).toHaveLength(7)
    expect(square.pieces).toHaveLength(23)
    expect(tavern.walls.map(w => w.rows[0]?.length)).toEqual([7, 5, 5])
    expect(tavern.tables).toHaveLength(3)
    expect([square.cameras.front.distance, tavern.cameras.front.distance]).toEqual([38, 23])
    expect([square.light.exposure, tavern.light.exposure]).toEqual([1, 1.5])
  })

  it('opens a fourth layout without registering another builder', () => {
    const root = new Group(), kit = new LookKit(new Group())
    const piece = vi.spyOn(kit, 'piece').mockImplementation(() => new Group())
    const design = readDesign('bridge', {
      ...DESIGNS.path, title: 'Bridge', tiles: [['Board', -1, 5, 2, 3, 0.1]], props: [['Rail', 3, 2, 5, 1, 0.75]],
    })
    placeKit(root, kit, design)
    placeProps(root, kit, design)
    expect(design.id).toBe('bridge')
    expect(root.children.length).toBe(7)
    expect(piece).toHaveBeenNthCalledWith(1, 'Board', -1, 0.1, 5)
    expect(piece).toHaveBeenNthCalledWith(6, 'Board', 1, 0.1, 9)
    expect(piece).toHaveBeenLastCalledWith('Rail', 3, 2, 5, 1, 0.75)
  })

  it('takes every explicit piece from the existing kit and keeps the forest free of buildings', () => {
    const names = new Set<string>(Object.values(PIECES).flat())
    for (const design of Object.values(DESIGNS)) {
      const pieces = [...design.tiles, ...design.props].map(p => p[0])
      if (design.template === 'outdoors') pieces.push(...design.pieces.map(p => p[0]))
      else pieces.push(...design.walls.flatMap(w => w.rows.flat()))
      expect(pieces.filter(p => !names.has(p))).toEqual([])
    }
    expect(DESIGNS.path).toMatchObject({ template: 'outdoors', houses: [], market: false, braziers: [] })
  })

  it.each([
    { version: 2 }, { cameras: {} }, { light: {} }, { template: 'other' },
    { tiles: [['a', 1, 2, 1000, 1000, 0]] }, { props: [['../bad', 0, 0, 0, 0, 1]] },
    { pieces: [['tree', NaN, 0, 0, 1]] }, { houses: [{ w: 3, d: 2, storeys: 1 }] },
    { template: 'room', dust: 2, walls: [{ rows: [['a'], []], start: [0,0,0], step: [1,0,0], turn: 0, facing: [0,0,1] }] },
  ])('rejects a bad layout before building it: %j', change => {
    expect(() => readDesign('sample', { ...DESIGNS.path, ...change })).toThrow('Look design sample')
  })
})
