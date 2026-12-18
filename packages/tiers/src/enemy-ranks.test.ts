import { describe, expect, it } from 'vitest'
import { ENEMY_RANKS, QUEST_ENEMY_KINGDOMS, cyberpunkRankSlots, emptyEnemyRankBoard, nextCyberpunkSlot, parseEnemyRankBoard } from './enemy-ranks.js'

describe('enemy rank boards', () => {
  it('reserves every Quest story position and keeps Cyberpunk empty', () => {
    const powers = QUEST_ENEMY_KINGDOMS.flatMap(({ powers }) => powers)
    const slots = powers.flatMap(({ slots }) => slots)
    expect(powers).toHaveLength(10)
    for (const power of powers) {
      expect(power.slots.map(({ spot }) => spot)).toEqual(Array.from({ length: 13 }, (_, i) => i + 1))
      expect(ENEMY_RANKS.map(({ id }) => power.slots.filter(({ rank }) => rank === id).length)).toEqual([1, 3, 9])
    }
    expect(ENEMY_RANKS.map(({ id }) => slots.filter(({ rank }) => rank === id).length)).toEqual([10, 30, 90])
    expect(powers.find(({ id }) => id === 'orc-amazons')?.slots[4]).toMatchObject({
      key: 'orc-amazons/05', rank: 'lieutenants', storyRank: 'Captain',
    })
    expect(Object.keys(emptyEnemyRankBoard('quest').slots)).toEqual(slots.map(({ key }) => key))
    expect(emptyEnemyRankBoard('cyberpunk').slots).toEqual({})
  })

  it('validates the rank slot and subtype and rejects repeated enemies within each game', () => {
    const quest = emptyEnemyRankBoard('quest')
    quest.slots['beastgirls/01'] = { id: 'candidate-one', subtype: 'Wolf' }
    expect(parseEnemyRankBoard(quest, 'quest')).toEqual(quest)
    const cyberpunk = emptyEnemyRankBoard('cyberpunk')
    cyberpunk.slots['queens/01'] = { id: 'candidate-one' }
    expect(parseEnemyRankBoard(cyberpunk, 'cyberpunk')).toEqual(cyberpunk)
    quest.slots['kitsune/02'] = { id: 'candidate-one' }
    expect(() => parseEnemyRankBoard(quest, 'quest')).toThrow(/only occupy one/)
    quest.slots['kitsune/02'] = { id: 'candidate-two', subtype: 'Wolf' }
    expect(() => parseEnemyRankBoard(quest, 'quest')).toThrow(/subtype/)
    cyberpunk.slots['queens/01'] = null
    cyberpunk.slots['queens/02'] = { id: 'candidate-one' }
    expect(cyberpunkRankSlots(cyberpunk, 'queens').map(({ spot }) => spot)).toEqual([1, 2])
    expect(nextCyberpunkSlot(cyberpunk, 'queens')?.spot).toBe(3)
    delete quest.slots['kitsune/02']
    expect(() => parseEnemyRankBoard(quest, 'quest')).toThrow(/130 ranking slots/)
  })

  it('keeps previously authored picks from slots outside the current layout', () => {
    const board = emptyEnemyRankBoard('quest')
    board.slots['orc-amazons/13'] = { id: 'kept-rank' }
    board.slots['orc-amazons/14'] = null
    board.slots['orc-amazons/15'] = { id: 'previous-choice' }
    const current = parseEnemyRankBoard(board, 'quest')
    expect(current.slots['orc-amazons/13']).toEqual({ id: 'kept-rank' })
    expect(current.slots['orc-amazons/14']).toBeUndefined()
    expect(current.slots['orc-amazons/15']).toEqual({ id: 'previous-choice' })
  })
})
