import { BAR_NAMES, GAMES } from '@luismlorenzana/uma-engine'
import { describe, expect, it } from 'vitest'
import { GIFTS, STALLS, STORY_DAYS } from '../index.js'
import { wordsOf } from './index.js'

const lines = (value: unknown): string[] => (typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(lines) : [])
describe.each(GAMES)('%s: the words', (game) => {
  const words = wordsOf(game)
  it('name her bar on a screen and never in a line', () => {
    expect(words.bar).toBe(BAR_NAMES[game])
    const { bar, ...said } = words
    // A light, a charm or a ribbon may catch. Its name and its count are the screen's.
    for (const line of lines(said)) { expect(line).not.toMatch(new RegExp(`\\b${bar}\\b`)); expect(line).not.toMatch(/\b(?:one|two|three|up to) (?:of )?four\b(?!’)/) }
  })
  it('have two of everything that comes round often, a name for every gift, and no blanks', () => {
    for (const pair of [...Object.values(words.landed), ...Object.values(words.fine), ...Object.values(words.tells)]) { expect(pair).toHaveLength(2); expect(pair[0]).not.toBe(pair[1]) }
    for (const gift of GIFTS[game]) expect(words.gifts[gift]).toBeTruthy()
    for (const story of words.news) expect(story).toHaveLength(STORY_DAYS)
    expect(words.fair.stalls).toHaveLength(STALLS)
    for (const [, together, alone] of words.fair.stalls) { expect(together + alone).toMatch(/\{met\}/); expect(together).not.toMatch(/\{met\}/); expect(alone).not.toMatch(/\{her\}/) }
    expect(words.fair.dusk.picks).toHaveLength(3)
    for (const line of lines(words)) { expect(line.trim()).toBe(line); expect(line).not.toBe(''); expect(line).not.toMatch(/ {2}|undefined/) }
  })
})
