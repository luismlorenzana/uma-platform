import { BAR_NAMES, GAMES } from '@luismlorenzana/uma-engine'
import { describe, expect, it } from 'vitest'
import { DAY_MOODS, GIFTS, STALLS, STORY_DAYS, WAYS } from '../index.js'
import { asFriends, onAir, wordsOf, type Words } from './index.js'

const lines = (value: unknown): string[] => (typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(lines) : [])
/** Everything the bond half can say to, or about, a woman who's a friend and no more. */
const toFriend = (words: Words) => ({
  tells: DAY_MOODS.filter((m) => m !== 'soft').map((m) => [words.tells[m], words.reasons[m]]), landed: DAY_MOODS.filter((m) => m !== 'soft').map((m) => words.landed[m]), fine: WAYS.filter((w) => w !== 'flirt').map((w) => words.fine[w]),
  did: [words.did.eat, words.did.hand, words.did.birthday], spark: words.spark, evening: [words.evening.supperDone, words.evening.supperAgain, words.evening.festivalDone, words.evening.yours], fair: words.fair, tonight: words.friends.tonight, gift: words.gift, wish: words.mail.wish, chat: words.mail.chat, restricted: words.restricted, tier: [words.tier.met, words.tier.friend, words.tier.trusted], steps: [words.steps.ending, words.steps.trusted, words.steps['friend-3']],
})
describe.each(GAMES)('%s: the words', (game) => {
  const words = wordsOf(game), all = words.channel ? [asFriends(words), asFriends(onAir(words), true)] : [asFriends(words)]
  it('never flirt with a friend', () => {
    for (const said of all) for (const line of lines(toFriend(said))) expect(line).not.toMatch(/\bkiss|\bblush|pink|\bhand where|your shoulder|hold(s|ing)? (on to )?you\b|pillow|\bbed\b|the two of you|too long|\bflirt|in love|sweetheart|darling|\bdate\b|come out with you|ask for|free one with you|courtship|an evening out/i)
  })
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
