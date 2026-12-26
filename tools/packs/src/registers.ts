// The registers layer: who's in the game and where, from the canon's registers and the game's own book. Three books keep three
// shapes, so each has its own reader here, and what comes out is one shape.
//
// The books' registers also carry fields that aren't a game's to read. So every reader names the fields it takes, one by one,
// and nothing else is ever copied: a new field in a register stays out of the packs until somebody adds it here.
import { join } from 'node:path'
import type { Game } from '@luismlorenzana/uma-engine'
import { TEMPERS, type FoeEntry, type HomeEntry, type PairEntry, type PartyEntry, type Registers, type RosterEntry, type Temper } from '@uma-platform/stand-in-story/tools'
import { readIfThere, readJson, type Homes } from './homes.ts'

type Rank = FoeEntry['rank']
interface Slot { id: string; system: string; position: 'outer' | 'inner'; rank: Rank }
interface Five { n: number; wave: number; pair: string; home: string; soulIds: string[]; leader: string; name?: string }
/** What a book's registers say, before it's put together. Foes are by the canon's slot. */
interface Book {
  fives: Five[]
  homes: { id: string; name: string; system: string }[]
  foes: Map<string, { name: string; party?: number; pair?: string; home?: string; more?: Record<string, unknown> }>
  people?: Map<string, Record<string, unknown>>
}

const book = (homes: Homes, game: Game, file: string) => join(homes.story, 'books', game, 'book/registers', file)
const upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

const READERS: Record<Game, (homes: Homes, slots: readonly Slot[]) => Book> = {
  farm(homes) {
    const { teams } = readJson<{ teams: { number: number; wave: number; pair: number; city: string; soulIds: string[]; leaderSoulId: string; story: { name: string } }[] }>(book(homes, 'farm', 'teams.json'))
    const world = readJson<{ cities: { id: string; name: string; system: string }[]; pairs: { number: number; general: string }[] }>(book(homes, 'farm', 'world.json'))
    const { slots } = readJson<{ slots: { id: string; canon: string; city: string; element: string; weakness: string; story: { name: string }; assignment: { kind: string; team?: number; pair?: number } }[] }>(book(homes, 'farm', 'enemies.json'))
    const { heroines } = readJson<{ heroines: { soulId: string; quarter: string; element: string }[] }>(book(homes, 'farm', 'heroines.json'))
    return {
      fives: teams.map((t) => ({ n: t.number, wave: t.wave, pair: `${t.pair}`, home: t.city, soulIds: t.soulIds, leader: t.leaderSoulId, name: t.story.name })),
      homes: world.cities.map(({ id, name, system }) => ({ id, name, system })),
      foes: new Map(slots.map((s) => [s.canon, {
        name: s.story.name, more: { element: s.element, weakness: s.weakness }, ...(s.assignment.team && { party: s.assignment.team }),
        ...(world.pairs.some((p) => p.general === s.id) && { pair: `${world.pairs.find((p) => p.general === s.id)!.number}` }), ...(s.assignment.kind === 'capital-herald' && { home: s.city }),
      }])),
      people: new Map(heroines.map(({ soulId, quarter, element }) => [soulId, { area: quarter, element }])),
    }
  },
  quest(homes) {
    const { parties } = readJson<{ parties: { number: number; wave: number; kingdom: string; pair: string; soulIds: string[]; leaderSoulId: string }[] }>(book(homes, 'quest', 'parties.json'))
    const { kingdoms } = readJson<{ kingdoms: { id: string; name: string; system: string }[] }>(book(homes, 'quest', 'kingdoms.json'))
    const { slots } = readJson<{ slots: { id: string; kingdom: string; powerName: string; rank: Rank; party: number | null; pair: string | null; capital: boolean }[] }>(book(homes, 'quest', 'roster.json'))
    return {
      fives: parties.map((p) => ({ n: p.number, wave: p.wave, pair: p.pair, home: p.kingdom, soulIds: p.soulIds, leader: p.leaderSoulId })),
      homes: kingdoms.map(({ id, name, system }) => ({ id, name, system })),
      // The book names its powers. Its foes' own names are in text that hasn't been accepted, so until then they go by their power.
      foes: new Map(slots.map((s) => [s.id, {
        name: `${upper(s.powerName)}’s ${upper(s.rank)}`, ...(s.party && { party: s.party }), ...(s.pair && s.rank === 'herald' && { pair: s.pair }), ...(s.capital && { home: s.kingdom }),
      }])),
    }
  },
  cyberpunk(homes) {
    const { parties } = readJson<{ parties: { number: number; wave: number; system: string; pair: string; soulIds: string[]; leaderSoulId: string; story: { name: string } }[] }>(book(homes, 'cyberpunk', 'parties.json'))
    type Officer = { assignment: { party?: number; pair?: string; capital?: string }; story: { name: string } }
    const { courts } = readJson<{ courts: { system: string; peoples: { position: string; queen: { name?: string; story?: { name: string } }; generals: Officer[]; lieutenants: Officer[] }[] }[] }>(book(homes, 'cyberpunk', 'enemies.json'))
    const canon = readJson<{ courts: { system: string; home: { cyber: string } }[] }>(join(homes.canon, 'registers/roster.json'))
    const foes: Book['foes'] = new Map()
    for (const { system, peoples } of courts) for (const { position, queen, generals, lieutenants } of peoples) {
      // The register says it in a sentence: "outer: …", or "inner: …".
      const at = `${system}.${/^(?:outer|inner)\b/.exec(position)?.[0]}`
      foes.set(`${at}.queen`, { name: queen.name ?? queen.story?.name ?? '' })
      generals.forEach(({ assignment, story }, i) => foes.set(`${at}.herald-${i + 1}`, { name: story.name, ...(assignment.pair && { pair: assignment.pair }), ...(assignment.capital && { home: system }) }))
      lieutenants.forEach(({ assignment, story }, i) => foes.set(`${at}.lieutenant-${i + 1}`, { name: story.name, ...(assignment.party && { party: assignment.party }) }))
    }
    return {
      fives: parties.map((p) => ({ n: p.number, wave: p.wave, pair: p.pair, home: p.system, soulIds: p.soulIds, leader: p.leaderSoulId, name: p.story.name })),
      homes: canon.courts.map(({ system, home }) => ({ id: system, name: home.cyber, system })), foes,
    }
  },
}

/** Everybody she's close to outside her party. The Farm's book keeps the list, and the women are the same in every game. */
function tiesOf(homes: Homes): Map<string, string[]> {
  const ties = new Map<string, string[]>(), { pairs } = readJson<{ pairs: { scope: string; soulIds: [string, string] }[] }>(book(homes, 'farm', 'relationships.json'))
  for (const { scope, soulIds: [a, b] } of pairs) if (scope !== 'team') for (const [her, other] of [[a, b], [b, a]] as const) ties.set(her, [...ties.get(her) ?? [], other])
  return ties
}

export function readRegisters(game: Game, homes: Homes): Registers {
  const { souls } = readJson<{ souls: { id: string; displayName: string }[] }>(join(homes.canon, 'registers/heroines.json'))
  const { slots } = readJson<{ slots: Slot[] }>(join(homes.canon, 'registers/roster.json'))
  const { fives, homes: places, foes, people } = READERS[game](homes, slots), ties = tiesOf(homes)
  // The story lane says who has which temperament. Until it does, everybody has the road's own.
  const tempers = readIfThere<Record<string, Temper>>(join(homes.story, 'golden/tempers.json')) ?? {}
  for (const [id, temper] of Object.entries(tempers)) if (!TEMPERS.includes(temper) || !souls.some((soul) => soul.id === id)) throw new Error(`golden/tempers.json: ${id} = ${temper} isn't one of the 200 and one of the five`)

  const inOrder = [...fives].sort((a, b) => a.n - b.n)
  const pairKeys = [...new Set(inOrder.map((five) => five.pair))], pairOf = (key: string) => pairKeys.indexOf(key) + 1
  const slotWhere = (test: (foe: { party?: number; pair?: string; home?: string }) => boolean, rank: Rank) => slots.find((slot) => slot.rank === rank && test(foes.get(slot.id) ?? {}))?.id
  const parties: PartyEntry[] = inOrder.map(({ n, wave, pair, soulIds, leader, name }) => {
    const lieutenant = slotWhere((foe) => foe.party === n, 'lieutenant')
    return { n, wave, pair: pairOf(pair), members: [leader, ...soulIds.filter((id) => id !== leader)], ...(name && { name }), ...(lieutenant && { lieutenant }) }
  })
  const roster: RosterEntry[] = souls.map(({ id, displayName }) => {
    const five = inOrder.find((p) => p.soulIds.includes(id)), hers = ties.get(id)
    if (!five) throw new Error(`${game}: ${id} is in no party`)
    return { id, name: displayName, party: five.n, home: five.home, ...(tempers[id] && { temper: tempers[id] }), more: { ...people?.get(id), ...(hers && { ties: hers }) } }
  })
  const pairs: PairEntry[] = pairKeys.map((key) => { const herald = slotWhere((foe) => foe.pair === key, 'herald'); return { n: pairOf(key), home: inOrder.find((five) => five.pair === key)!.home, ...(herald && { herald }) } })
  const queens = (system: string) => slots.filter((slot) => slot.rank === 'queen' && slot.system === system).map(({ id }) => id)
  const homesOf: HomeEntry[] = places.map(({ id, name, system }) => { const herald = slotWhere((foe) => foe.home === id, 'herald'); return { id, name, queens: queens(system), ...(herald && { herald }) } })
  return {
    people: roster, parties, pairs, homes: homesOf,
    foes: slots.map(({ id, rank }): FoeEntry => { const foe = foes.get(id); if (!foe) throw new Error(`${game}: nobody is in the slot ${id}`); return { slot: id, rank, name: foe.name, ...(foe.more && { more: foe.more }) } }),
    // The last fight's: the Queens who rule from inside.
    last: slots.filter((slot) => slot.rank === 'queen' && slot.position === 'inner').map(({ id }) => id),
  }
}

/**
 * Whose adult portrayal the owner has reviewed: `registers/portrayals.json` in the canon, `{ "approved": ["<soul id>", …] }`.
 * Romance opens for whoever's in it and nobody else. This tool never writes it, and never fills it in for anybody.
 */
export const readApprovals = (homes: Homes): string[] => readIfThere<{ approved: string[] }>(join(homes.canon, 'registers/portrayals.json'))?.approved ?? []
