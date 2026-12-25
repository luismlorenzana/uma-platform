import { describe, expect, it } from 'vitest'
import { storyPath, viewerSrc } from './StoryScreen'

describe('the story page and its viewer', () => {
  it('opens the viewer at the page in the address', () => {
    expect(viewerSrc('')).toBe('/story-viewer/index.html#/')
    expect(viewerSrc('#/books/farm/heroines')).toBe('/story-viewer/index.html#/books/farm/heroines')
    expect(viewerSrc('#junk')).toBe('/story-viewer/index.html#/')
  })
  it('keeps the address in step with the viewer', () => {
    expect(storyPath('#/')).toBe('/story')
    expect(storyPath('')).toBe('/story')
    expect(storyPath('#/file/books/quest/BOOK.json')).toBe('/story#/file/books/quest/BOOK.json')
  })
})
