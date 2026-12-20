
import { describe, expect, it } from 'vitest'
import { enemyGames, enemyRosterFromStory, parseEnemyAuthoring, parseEnemyExclusions, parseEnemyPicks } from './enemy-authoring.js'

const systems = ['sample-a', 'sample-b', 'sample-c', 'sample-d', 'sample-e']
const labels = { farm: 'Sample Farm', quest: 'Sample Quest', cyber: 'Sample Cyberpunk' }
const story = {
  built: '2026-01-01',
  courts: systems.map(system => ({ system, home: labels })),
  slots: systems.flatMap(system => ['outer', 'inner'].flatMap(position => (
    [['queen', 1], ['herald', 3], ['lieutenant', 5]] as const
  ).flatMap(([rank, length]) => Array.from({ length }, (_, index) => {
    const n = index + 1
    const reserved = n === 5 || (rank === 'herald' && position === 'inner' && n === 3)
    return {
      id: [system, position, rank === 'queen' ? rank : rank + '-' + n].join('.'), system, position, rank, n,
      act: reserved ? null : rank === 'queen' ? 'IV' : rank === 'herald' ? 'III' : 'I',
      ...(reserved && { reserved: 'dlc' }), flesh: labels,
    }
  })))),
}
const roster = enemyRosterFromStory(story)

describe('shared enemy authoring', () => {
  it('preserves canonical positions, the three game variants and the 15 reserved slots', () => {
    const board = parseEnemyAuthoring({ schemaVersion: 1, kind: 'enemy-authoring', revision: 0, roster, picks: enemyGames(() => ({})) })
    expect(board.roster.slots).toHaveLength(90)
    expect(board.roster.slots.filter(slot => slot.reserved)).toHaveLength(15)
    expect(board.roster.slots[0]?.variants.cyberpunk).toBe('Sample Cyberpunk')
    expect(board.picks).toEqual({ farm: {}, quest: {}, cyberpunk: {} })
    expect(board.sharedPicks).toEqual({})
    expect(board.wontRank).toEqual([])
    expect(() => enemyRosterFromStory({ ...story, slots: story.slots.slice(1) })).toThrow(/90/)
  })
  it('carries a saved legacy placement into all three games and uses the shared ranking for new saves', () => {
    const [first, second] = roster.slots
    const sharedPicks = { [first!.id]: 'test-a' }
    const legacy = { schemaVersion: 1, kind: 'enemy-authoring', revision: 3, roster,
      picks: { cyberpunk: sharedPicks, farm: { [second!.id]: 'test-a' }, quest: {} } }
    const parsed = parseEnemyAuthoring(legacy)
    expect(parsed.sharedPicks).toEqual(sharedPicks)
    expect(parsed.picks).toEqual(enemyGames(() => sharedPicks))
    expect(parseEnemyAuthoring({ ...legacy, sharedPicks: {}, wontRank: ['test-a'] })).toMatchObject({
      sharedPicks: {}, picks: enemyGames(() => ({})), wontRank: ['test-a'],
    })
    expect(() => parseEnemyExclusions(['test-a'], sharedPicks)).toThrow(/no assigned slot/)
    expect(() => parseEnemyExclusions(['test-b', 'test-b'], sharedPicks)).toThrow(/unique/)
  })

  it('refuses unknown slots and duplicate candidates per game', () => {
    const [one, two] = roster.slots
    expect(() => parseEnemyPicks({ unknown: 'test-a' }, roster)).toThrow(/known slot/)
    expect(() => parseEnemyPicks({ [one!.id]: 'test-a', [two!.id]: 'test-a' }, roster)).toThrow(/unique/)
    expect(parseEnemyPicks({ [one!.id]: 'test-a' }, roster)[one!.id]).toBe('test-a')
  })
})
