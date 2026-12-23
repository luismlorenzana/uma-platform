import { describe, expect, it } from 'vitest'
import { ART_FRANCHISE_BOARDS, boardArtAssets, readArtFranchiseBoards } from './art-franchise-boards.js'

const plan = () => ({ rankerCanon: {
  schemaVersion: 1, revision: 3,
  franchiseRankings: ART_FRANCHISE_BOARDS.map(({ id }) => ({ id, tiers: [
    { tier: 'T1', label: 'First tier', slots: [{ spot: 2, pick: { identity: id + '-resident', name: 'Invented Name' } }] },
    { tier: 'T6', slots: [{ spot: 1, pick: { identity: id + '-reserve', name: 'Reserve' } }] },
  ] })),
} })

describe('Character Art Ranker boards', () => {
  it('uses the five franchise board IDs and takes only their main-tier placements', () => {
    const read = readArtFranchiseBoards(plan())
    expect(read.revision).toBe(3)
    expect(read.boards.map(board => board.label)).toEqual(['Group 1', 'Group 2', 'Group 3', 'Group 4', 'Group 5'])
    expect(read.boards[0]?.actors).toEqual([{ identity: 'uma-resident', name: 'Invented Name', tier: 'T1', tierLabel: 'First tier', spot: 2 }])
  })

  it('uses the board labels and DLC rows in a current export', () => {
    const legacy = plan().rankerCanon
    const read = readArtFranchiseBoards({ rankerCanon: {
      ...legacy,
      rankBands: [{ id: 'T1' }, { id: 'T6' }],
      franchiseRankings: legacy.franchiseRankings.map(board => ({
        ...board, tiers: board.tiers.map(tier => tier.tier === 'T6' ? { ...tier, label: 'DLC 2' } : tier),
      })),
    } })
    expect(read.boards[0]?.actors.map(({ tierLabel }) => tierLabel)).toEqual(['First tier', 'DLC 2'])
  })

  it('rejects ambiguous actor placements even across different boards', () => {
    const invalid = plan()
    invalid.rankerCanon.franchiseRankings[1]!.tiers[0]!.slots[0]!.pick.identity = 'uma-resident'
    expect(() => readArtFranchiseBoards(invalid)).toThrow(/duplicate/)
  })

  it('selects by identity regardless of the media carrier role, preserving the referenced bytes', () => {
    const gen = readArtFranchiseBoards(plan()).boards[1]!
    const base = { actorId: 'gen-resident', path: 'uma-farm/elf/base-art/images/invented.png', sha256: 'hash' }
    const reserve = { ...base, actorId: 'gen-reserve' }
    expect(boardArtAssets(gen.actors, [reserve, base])).toEqual([base])
  })
})
