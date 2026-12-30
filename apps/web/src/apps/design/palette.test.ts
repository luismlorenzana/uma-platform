import { describe, expect, it } from 'vitest'
import { closestPair, contrast, deltaE, GAME_COLOURS, lightness, RAMP, SERIES, SURFACE } from './colour'

// The chart colours, computed rather than judged: every step and every game stays apart for every reader, and every mark
// stands out from its surface. A change to colour.ts that breaks one fails here.
describe('Uma Design’s colours', () => {
  for (const mode of ['light', 'dark'] as const) {
    it(`the ${mode} ramp rises one way in lightness, each step apart for every vision and readable on its surface`, () => {
      const ramp = RAMP[mode], L = ramp.map(lightness)
      for (let i = 1; i < L.length; i++) expect(mode === 'light' ? L[i]! < L[i - 1]! : L[i]! > L[i - 1]!).toBe(true)
      expect(closestPair(ramp).distance).toBeGreaterThanOrEqual(10)
      for (const step of ramp) expect(contrast(step, SURFACE[mode])).toBeGreaterThanOrEqual(3)
    })
    it(`the ${mode} series slots stay apart, every pair, for every vision, and readable on its surface`, () => {
      const colours = SERIES[mode]
      for (const vision of ['normal', 'protan', 'deutan', 'tritan'] as const)
        for (let i = 0; i < colours.length; i++) for (let j = i + 1; j < colours.length; j++)
          expect(deltaE(colours[i]!, colours[j]!, vision)).toBeGreaterThanOrEqual(vision === 'normal' ? 15 : 8)
      for (const colour of colours) expect(contrast(colour, SURFACE[mode])).toBeGreaterThanOrEqual(3)
    })
    it(`the ${mode} games’ colours stay apart, every pair, for every vision, and readable on its surface`, () => {
      const colours = Object.values(GAME_COLOURS[mode])
      for (const vision of ['normal', 'protan', 'deutan', 'tritan'] as const)
        for (let i = 0; i < colours.length; i++) for (let j = i + 1; j < colours.length; j++)
          expect(deltaE(colours[i]!, colours[j]!, vision)).toBeGreaterThanOrEqual(vision === 'normal' ? 15 : 8)
      for (const colour of colours) expect(contrast(colour, SURFACE[mode])).toBeGreaterThanOrEqual(3)
    })
  }
  it('the arithmetic agrees with known values', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 5)
    expect(deltaE('#123456', '#123456')).toBe(0)
    expect(lightness('#ffffff')).toBeCloseTo(1, 3)
    expect(deltaE('#ff0000', '#00ff00', 'deutan')).toBeLessThan(deltaE('#ff0000', '#00ff00'))
  })
})
