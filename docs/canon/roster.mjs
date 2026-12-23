// Builds the single enemy roster (UC28): docs/canon/roster.json, the 90 foe slots every book fills.
// The shape and the assignments are Uma Cyberpunk's accepted edition register (read only), with "General" named Herald.
// Each slot holds no names: each book casts its own woman into it (its flesh). Run: node docs/canon/roster.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { here, storyContent } from './content.mjs'

const cyber = JSON.parse(readFileSync(join(storyContent(), 'cyberpunk', 'book', 'registers', 'enemies.json'), 'utf8'))

// Each book's flesh for each people slot, by the Ranker's system (writers' table: names are allowed here only).
const FLESH = {
  arclight: { outer: { quest: 'Orc amazons (the Iron Horde)', farm: 'Storm coven' }, inner: { quest: 'Succubi (the Brass Covenant)', farm: 'Steel coven' } },
  nacre: { outer: { quest: 'Lamia and sirens (the Coral Dominion)', farm: 'Tide coven' }, inner: { quest: 'Kitsune (the Gilded Tails)', farm: 'Dream coven' } },
  cindervale: { outer: { quest: 'Dragon girls (the Ember Throne)', farm: 'Flame coven' }, inner: { quest: 'Vampires (the Velvet Houses)', farm: 'Radiance coven' } },
  'far-meridian': { outer: { quest: 'Dark elves (the Umbral Court)', farm: 'Shade coven' }, inner: { quest: 'Frost brides (the Rime Court)', farm: 'Frost coven' } },
  virelai: { outer: { quest: 'Beastgirls (the Fang Thrones)', farm: 'Gale coven' }, inner: { quest: 'Dryads and fairy queens (the Thorn Court)', farm: 'Thorn coven' } },
}
const HOME = {
  arclight: { quest: 'Aldenmark', farm: 'Silverbank' },
  nacre: { quest: 'Corvenna', farm: 'Harbourlight' },
  cindervale: { quest: 'Sunreach', farm: 'Amberdune' },
  'far-meridian': { quest: 'the Northmarch', farm: 'Whitepeak' },
  virelai: { quest: 'Sylvane', farm: 'Fernbrook' },
}

const assign = (a) => (a.reserve ? { act: null, reserved: a.reserve, was: a.was?.party ?? a.was?.pair } : { act: a.act, party: a.party, pair: a.pair, capital: a.capital ? 'the home\'s capital' : undefined, alsoAct: a.also?.act, alsoPair: a.also?.pair })

const slots = []
const courts = []
for (const c of cyber.courts) {
  courts.push({ system: c.system, colour: c.colour, home: { cyber: `${c.court} court`, ...HOME[c.system] } })
  for (const p of c.peoples) {
    const position = p.position.split(':')[0].trim()
    const base = { system: c.system, colour: c.colour, position }
    const flesh = { cyber: `${p.id} (${p.animal})`, ...FLESH[c.system][position] }
    slots.push({ id: `${c.system}.${position}.queen`, ...base, rank: 'queen', n: 1, act: 'IV', flesh })
    p.generals.forEach((g, i) => slots.push({ id: `${c.system}.${position}.herald-${i + 1}`, ...base, rank: 'herald', n: i + 1, ...assign(g.assignment), flesh }))
    p.lieutenants.forEach((l, i) => slots.push({ id: `${c.system}.${position}.lieutenant-${i + 1}`, ...base, rank: 'lieutenant', n: i + 1, ...assign(l.assignment), flesh }))
  }
}
for (const s of slots) for (const k of Object.keys(s)) if (s[k] === undefined) delete s[k]

const count = (f) => slots.filter(f).length
const out = {
  about: 'The single enemy roster (UC28): 5 courts (one per Ranker system) x 2 peoples (outer, inner) x (1 Queen, 3 Heralds, 5 Lieutenants) = 90 slots. Assignments are Uma Cyberpunk\'s accepted edition (its "General" is the Herald). 75 slots are available to the main story. The 15 marked reserved wait for DLC waves. Each book casts its own woman into every slot; flesh names here are writers\' labels only.',
  built: new Date().toISOString().slice(0, 10),
  source: 'content/cyberpunk-edition/registers/enemies.json (read only)',
  counts: { slots: slots.length, queens: count((s) => s.rank === 'queen'), heralds: count((s) => s.rank === 'herald'), lieutenants: count((s) => s.rank === 'lieutenant'), reserved: count((s) => s.reserved) },
  courts,
  slots,
}
writeFileSync(join(here, 'roster.json'), JSON.stringify(out, null, 2) + '\n')
console.log(out.counts)
