import { describe, expect, it } from 'vitest'
import { canonPath, viewerSrc } from './CanonScreen'

describe('the canon page and its viewer', () => {
  it('opens the viewer at the page in the address', () => {
    expect(viewerSrc('')).toBe('/canon-viewer/index.html#/')
    expect(viewerSrc('#/games/farm/hub?lens=farm')).toBe('/canon-viewer/index.html#/games/farm/hub?lens=farm')
    expect(viewerSrc('#junk')).toBe('/canon-viewer/index.html#/')
  })
  it('keeps the address in step with the viewer', () => {
    expect(canonPath('#/')).toBe('/canon')
    expect(canonPath('')).toBe('/canon')
    expect(canonPath('#/world/the-five-homes')).toBe('/canon#/world/the-five-homes')
  })
})
