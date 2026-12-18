import { describe, expect, it } from 'vitest'
import { BOARDS, emptyBoard, type BoardStates, type TierCatalog, type UmaOutfit } from './model.js'
import { emptyCast } from './cast.js'
import { emptyProfiles } from './profiles.js'
import { tierPlan } from './plan.js'
import { emptyQuest, emptyQuestParty, parseQuestCast, swapQuestMembers } from './quest-cast.js'

function fixture() {
  const characters = Array.from({ length: 13 }, (_, n) => n + 701)
  const outfit = (id: number): UmaOutfit => ({
    id, title: 'Practice kit', original: true, way: 'front', strategy: { front: 'A', pace: 'B', late: 'B', end: 'C' },
    face: null, portrait: null, before: null,
  })
  const catalog: TierCatalog = {
    release: 'synthetic',
    umas: characters.map((id) => ({ id: String(id), name: `Runner ${id}`, face: null, portrait: null, before: null, outfits: [outfit(id * 100 + 1)] })),
    enemies: ['woodguard', 'lightguard', 'nightguard', 'tracker', 'north-rival', 'river-rival'].map((id) => ({
      id, name: id, franchise: 'azurlane', category: 'playable', studyAvailable: false, images: {}, details: [], before: null,
    })),
  }
  const profiles = emptyProfiles()
  const states = Object.fromEntries(BOARDS.map(({ id }) => [id, emptyBoard(id)])) as BoardStates
  states.umas.entries = characters.map((id, index) => ({ id: String(id * 100 + 1), tier: index < 11 ? 'T1' : index === 11 ? 'T2' : 'T6', note: '' }))
  states['azurlane-bosses'].entries = catalog.enemies.map(({ id }, index) => ({ id, tier: index === 0 ? 'SS' : 'S', note: '' }))
  const cyberpunk = emptyCast('cyberpunk')
  cyberpunk.umas = [{ uma: '701', faction: 'f1', boss: 'woodguard', subBosses: ['tracker', 'nightguard', 'lightguard'] }]
  return { catalog, profiles, states, casts: { cyberpunk } }
}
const now = '2026-01-01T00:00:00Z'

describe('Quest party casting', () => {
  it('uses tier order and keeps the kingdoms and wave numbers stable if one tier has too many or too few Umas', () => {
    const { catalog, profiles, states, casts } = fixture()
    const plan = tierPlan(catalog, states, profiles, now, casts)
    const quest = plan.partyCasts.quest
    const first = quest.tiers[0]!
    expect(first.parties.map(({ id, wave }) => [id, wave])).toEqual([
      ['701', 1], ['702', 1], ['703', 1], ['704', 1], ['705', 1],
      ['706', 2], ['707', 2], ['708', 2], ['709', 2], ['710', 2],
    ])
    expect(first.parties.slice(0, 5).map(({ kingdom }) => kingdom)).toEqual(['aldenmark', 'sunreach', 'sylvane', 'northmarch', 'corvenna'])
    expect(first.parked[0]?.id).toBe('711')
    expect(quest.tiers[1]!.parties[0]).toMatchObject({ id: '712', wave: 3, kingdom: 'aldenmark' })
    expect(quest.tiers[5]).toMatchObject({ tier: 'T6', parties: [], parked: [{ id: '713' }] })
    expect(first.parties[0]?.members).toMatchObject({
      human: { pick: { id: 'woodguard', category: 'human' }, antagonist: null },
      elf: { pick: { id: 'tracker', category: 'elf' } },
      tiefling: { pick: { id: 'nightguard', category: 'tiefling' } },
      aasimar: { pick: { id: 'lightguard', category: 'aasimar' } },
    })
    expect(quest.counts).toEqual({
      parties: { filled: 11, open: 39, target: 50 },
      allies: { filled: 4, open: 196, target: 200 },
      antagonists: { filled: 0, open: 250, target: 250 },
    })
    expect(casts.cyberpunk.umas[0]?.boss).toBe('woodguard')
  })

  it('tracks tier and kingdom warnings without dropping picks and preserves antagonists during a role swap', () => {
    const { catalog, profiles, states, casts } = fixture()
    const party = emptyQuestParty('701')
    party.members.elf = { id: 'tracker', board: 'azurlane-bosses', tier: 'SS' }
    party.antagonists.elf = { id: 'north-rival', board: 'azurlane-bosses', tier: 'S' }
    const cast = parseQuestCast({ ...emptyQuest(), categories: { tracker: 'elf', 'north-rival': 'dark-elves' }, parties: [party] })
    const swapped = parseQuestCast(swapQuestMembers(cast, '701', 'elf', 'aasimar'))
    const plan = tierPlan(catalog, states, profiles, now, casts, swapped).partyCasts.quest
    expect(plan.tiers[0]?.parties[0]?.members.aasimar).toMatchObject({
      pick: { id: 'tracker', category: 'aasimar', boardTier: 'S', tierChanged: true },
      antagonist: { id: 'north-rival', category: 'dark-elves', outsideKingdom: true },
    })
    expect(plan.byPower.find(({ id }) => id === 'dark-elves')).toMatchObject({ filled: 1, categorized: 1, target: 25 })
    expect(cast.parties[0]?.members.aasimar).toBeNull()
  })

  it('rejects duplicate characters, wrong categories and antagonists without members', () => {
    const party = emptyQuestParty('701')
    party.antagonists.uma = { id: 'north-rival', board: 'azurlane-bosses', tier: 'S' }
    const cast = { ...emptyQuest(), categories: { 'north-rival': 'dark-elves', tracker: 'elf' }, parties: [party] }
    const other = { ...emptyQuestParty('702'), antagonists: party.antagonists }
    expect(() => parseQuestCast({ ...cast, parties: [party, other] })).toThrow(/one Quest slot/)
    expect(() => parseQuestCast({ ...cast, categories: { 'north-rival': 'not-for-quest' } })).toThrow(/category must match/)
    expect(() => parseQuestCast({ ...cast, parties: [{ ...party, antagonists: { ...party.antagonists, human: { id: 'river-rival', board: 'azurlane-bosses', tier: 'S' } } }],
      categories: { ...cast.categories, 'river-rival': 'lamia-sirens' } })).toThrow(/Cast the party member/)
  })
})
