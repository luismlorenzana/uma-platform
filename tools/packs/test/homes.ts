// An invented canon and story home on disk, in the shapes the real ones have, with nobody real in them. The registers also carry
// fields a pack may never have (`pick`, `board`, `faces`…), so a test sees them stay out.
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { GAMES } from '@luismlorenzana/uma-engine'
import { invented, writeGolden } from '../../../packages/stand-in-story/test/golden.ts'
import type { Homes } from '../src/homes.ts'

export const SYSTEMS = ['first', 'second', 'third', 'fourth', 'fifth'] as const
const upTo = (count: number) => Array.from({ length: count }, (_, i) => i + 1)
export const soul = (n: number) => `soul-${String(n).padStart(3, '0')}`
const SECRET = 'not-for-a-pack'

const HUB = {
  farm: '| **The day** | Morning, afternoon and evening |\n| **The four big festivals** | The Bun Parade (Spring 4), the Duck Fair (Summer 5), the Hat Cup (Autumn 6) and pie night (Winter 7) |\n| **The smaller ones** | The Spoon Table (Summer 26) and the Sock and Button Show (Autumn 8) |\n| **The city Days** | Here Day, There Day and Yonder Day, when each one’s people come. The game sets the dates |',
  quest: '| **The seasons** | **Bud**, **Leaf**, **Seed** and **Frost**, thirty days each |\n| **The day** | Three bells: **Early**, **Midday** and **Late** |\n| **The big festivals** | Somebody’s Hat Day (Bud 2), the Race of Five (Leaf 9), the Big Lunch (Seed 11) and Sockmas, the longest night (Frost 30) |\n| **The Hat Days** | One for each of them: Somebody’s (Bud 2), Nobody’s (Leaf 6) and the Middle’s (Frost 12) |',
  cyberpunk: '| **The seasons** | **One**, **Two**, **Three** and **Four**, thirty days each |\n| **The day** | Three watches: Duty, Free and Night |\n| **The big festivals** | The First Table (One 1), Loud Day (Two 16), the Slow Watch (Three 15) and Lights On (Four 29) |',
}
/** The Farm's Hollow in the canon's shape: seven regions of six places, the way in first in bold and the camp last. Invented. */
export const REGIONS = [
  '| **The home one** | Mild | Labels | **Pebble Step**, Odd Drawer, Gutter Walk, Sixth Landing, Still Arcade, and **Under Camp** | Nobody. Claims are staked here |',
  '| **The first city\'s** | Vaults | Stubs | **Empty Vault**, Stub Walk, Bell Ring, Pledge Gallery, Pillion Slope, and **Rust Cage** for camp | The Steel coven\'s Herald |',
  '| **The second city\'s** | Piers | Tunes | **Sunk Stage**, Tide Pier, Spare Quay, Wet Booth, Lee Wall, and **Ebb Camp** | The Dream coven\'s Herald |',
  '| **The third city\'s** | Ash | Hours | **Heat Hall**, Ash Row, Late Lift, Dry Basin, Bare Marquee, and **Flue Camp** | The Radiance coven\'s Herald |',
  '| **The fourth city\'s** | Ice | Rolls | **Shelter Stair**, Plough Gap, Trunk Way, Sunk Hall, Lamp Cut, and **Stove Camp** | The Frost coven\'s Herald |',
  '| **The fifth city\'s** | Weeds | Seasons | **Season Dome**, Root Gates, Old Relay, Tin Grove, Moss Kiosk, and **Rain Camp** | The Thorn coven\'s Herald |',
  '| **The deep** | A bell | All of it | Common Seat, Open Desk, Post Bridge, **the Last Stair**, Witness Ledge, and **Shut Door** | The court at the bottom |',
]
const YEAR_ROW = {
  farm: '| **The years** | Plain count from the Nuv: "three years since the Nuv" |',
  quest: '| **The years** | Elapsed from the Blen: "the fifth year of the Wex". When two lamps meet, and both stay lit, the count begins again as the first year of the Hurn |',
  cyberpunk: '| **The years** | Zelm Years: One 1, Zelm Year 2 |',
}

export function writeHomes(folder: string): Homes {
  const homes = { canon: join(folder, 'canon'), story: join(folder, 'story') }
  const put = (file: string, value: unknown) => { mkdirSync(dirname(file), { recursive: true }); writeFileSync(file, typeof value === 'string' ? value : JSON.stringify(value)) }
  const people = upTo(200).map((n) => ({ id: soul(n), displayName: `Woman ${n}`, keywords: ['a', 'b', 'c'] }))
  // Forty parties in turn round the five systems, two to a pair: 1 and 2 are the first system's, 3 and 4 the second's.
  const parties = upTo(40).map((n) => { const system = SYSTEMS[Math.ceil(n / 2 - 1) % 5]!, wave = Math.ceil(n / 10); return { n, system, wave, pair: `${system}-${wave}`, sister: n % 2 ? n + 1 : n - 1, members: upTo(5).map((i) => soul((n - 1) * 5 + i)), leader: soul((n - 1) * 5 + 3) } })
  // The canon's ninety: in each system, two peoples of a Queen, three Heralds and five Lieutenants.
  const slots = SYSTEMS.flatMap((system) => (['outer', 'inner'] as const).flatMap((position) => [['queen', 1], ['herald', 3], ['lieutenant', 5]].flatMap(([rank, count]) => upTo(count as number).map((n) => ({ id: `${system}.${position}.${rank}${count === 1 ? '' : `-${n}`}`, system, position, rank: rank as string, n })))))
  /** Whose foe a slot is: Lieutenants 1–4 of each people have a party, four Heralds have a pair, and the inner third has the capital. */
  const whose = ({ system, position, rank, n }: (typeof slots)[number]): { party?: number; pair?: string; capital?: true } => {
    const theirs = parties.filter((p) => p.system === system)
    if (rank === 'lieutenant' && n < 5) return { party: theirs[(n - 1) * 2 + (position === 'inner' ? 1 : 0)]!.n }
    if (rank === 'herald' && position === 'outer') return { pair: `${system}-${n}` }
    if (rank === 'herald') return n === 1 ? { pair: `${system}-4` } : n === 3 ? { capital: true } : {}
    return {}
  }
  put(join(homes.canon, 'registers/heroines.json'), { schemaVersion: 1, souls: people })
  put(join(homes.canon, 'registers/roster.json'), { courts: SYSTEMS.map((system) => ({ system, home: { cyber: `Port ${system}`, quest: 'Q', farm: 'F' } })), slots })
  for (const game of GAMES) { put(join(homes.canon, 'games', game, 'hub.md'), `# Hub\n\n| | What it holds |\n|---|---|\n${HUB[game]}\n${YEAR_ROW[game]}\n`); writeGolden(join(homes.story, 'golden', game), invented(game)) }
  put(join(homes.canon, 'games/farm/battle.md'), `# The Hollow\n\n## The regions\n\n| Region | Like | Keeps | Its places | Who holds it |\n|---|---|---|---|---|\n${REGIONS.join('\n')}\n\nAfter the table.\n\n## Next\n\n| **Not a region** | x | y | z | w |\n`)

  const farm = (file: string, value: unknown) => put(join(homes.story, 'books/farm/book/registers', file), value), quest = (file: string, value: unknown) => put(join(homes.story, 'books/quest/book/registers', file), value), cyber = (file: string, value: unknown) => put(join(homes.story, 'books/cyberpunk/book/registers', file), value)
  const number = (pair: string) => { const [system, wave] = pair.split('-') as [(typeof SYSTEMS)[number], string]; return (Number(wave) - 1) * 5 + SYSTEMS.indexOf(system) + 1 }
  farm('teams.json', { teams: parties.map((p) => ({ number: p.n, wave: p.wave, pair: number(p.pair), city: `city-${p.system}`, soulIds: p.members, leaderSoulId: p.leader, story: { name: `The ${p.n}s` } })) })
  farm('world.json', { quarters: [{ id: 'willowmere', name: 'Quarter one' }], cities: SYSTEMS.map((system) => ({ id: `city-${system}`, name: `City ${system}`, system })), pairs: upTo(20).map((n) => ({ number: n, general: slots.find((slot) => whose(slot).pair && number(whose(slot).pair!) === n)!.id.replaceAll('.', '-') })) })
  farm('enemies.json', { slots: slots.map((slot) => { const { party, capital } = whose(slot); return { id: slot.id.replaceAll('.', '-'), canon: slot.id, city: `city-${slot.system}`, element: 'wind', weakness: 'soup', ranker: SECRET, was: SECRET, story: { name: `Foe ${slot.id}` }, assignment: { kind: capital ? 'capital-herald' : 'other', ...(party && { team: party }) } } }) })
  farm('heroines.json', { heroines: people.map(({ id }, i) => ({ soulId: id, quarter: 'willowmere', element: 'gale', pick: SECRET, board: SECRET, outfit: 3, picks: { a: SECRET }, story: { secret: SECRET }, city: `city-${SYSTEMS[i % 5]}` })) })
  farm('places.json', { places: [{ id: 'observatory', name: 'The looking tower' }] })
  farm('relationships.json', { pairs: [{ scope: 'web', soulIds: [soul(1), soul(9)], picks: [SECRET] }, { scope: 'team', soulIds: [soul(1), soul(2)] }] })
  quest('parties.json', { parties: parties.map((p) => ({ number: p.n, wave: p.wave, kingdom: `land-${p.system}`, pair: p.pair, soulIds: p.members, leaderSoulId: p.leader, faces: SECRET, facing: { lieutenant: SECRET } })) })
  quest('kingdoms.json', { kingdoms: SYSTEMS.map((system) => ({ id: `land-${system}`, name: `Land ${system}`, system })) })
  quest('roster.json', { slots: slots.map((slot) => { const { party, pair, capital } = whose(slot); return { id: slot.id, kingdom: `land-${slot.system}`, powerName: 'the Cross Geese', rank: slot.rank, party: party ?? null, pair: pair ?? null, capital: !!capital, faces: SECRET } }) })
  cyber('parties.json', { parties: parties.map((p) => ({ number: p.n, wave: p.wave, system: p.system, pair: p.pair, soulIds: p.members, leaderSoulId: p.leader, story: { name: `Crew ${p.n}` }, members: [{ board: SECRET, picks: [SECRET] }] })) })
  const officer = (slot: (typeof slots)[number]) => { const { party, pair, capital } = whose(slot); return { assignment: { ...(party && { party }), ...(pair && { pair }), ...(capital && { capital: 'c' }) }, story: { name: `Foe ${slot.id}` } } }
  cyber('enemies.json', { courts: SYSTEMS.map((system) => ({ system, peoples: (['outer', 'inner'] as const).map((position) => {
    const theirs = slots.filter((slot) => slot.system === system && slot.position === position)
    return { position: `${position}: in a sentence`, queen: position === 'outer' ? { name: `Foe ${system}.outer.queen`, kept: true } : { story: { name: `Foe ${system}.inner.queen` } }, generals: theirs.filter(({ rank }) => rank === 'herald').map(officer), lieutenants: theirs.filter(({ rank }) => rank === 'lieutenant').map(officer) }
  }) })) })
  // One sheet each is enough to see them through.
  farm('sheets.json', { sheets: { [soul(1)]: { element: 'gale', style: 'blade', part: 'striker', habit: 'held', flourish: 'finisher' } } })
  farm('foe-sheets.json', { sheets: { 'first.outer.herald-1': { coven: 'wind', rank: 'herald', twist: 'double' } } })
  quest('sheets.json', { sheets: { [soul(1)]: { way: 'healer', arm: 'staff', art: 'light', gift: 'a-gift', manner: 'sly', lean: 'left' } } })
  quest('foe-sheets.json', { sheets: { 'first.outer.queen': { weak: ['axe', 'ice', 'light'], fate: 'waits', threads: [{ heroine: soul(1), kind: 'debt' }] } } })
  cyber('sheets.json', { sheets: { [soul(1)]: { role: 'medic', stats: { speed: 5, stamina: 1, power: 3, guts: 3, wit: 3 }, habit: 'patient', signature: { shape: 'line', twist: 'mend' } } } })
  return homes
}
export const secret = SECRET
