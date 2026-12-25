// Builds the single enemy roster, uma-canon/registers/roster.json: the 90 foe slots every book fills.
// The shape and the assignments are Uma Cyberpunk's accepted edition register (read only), with "General" named Herald.
// Each slot holds no names: each book casts its own woman into it (its flesh). The Farm's and Quest's labels for each
// people and each court's home are the canon's own, kept in the register and carried over on every rebuild.
// Run: node docs/canon/roster.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { storyContent } from './content.mjs'
import { canonFolder } from './signatures.mjs'

const cyber = JSON.parse(readFileSync(join(storyContent(), 'cyberpunk', 'book', 'registers', 'enemies.json'), 'utf8'))
const file = join(canonFolder(), 'registers', 'roster.json')
const before = JSON.parse(readFileSync(file, 'utf8'))

/** The canon's labels for the other books, without Cyberpunk's (which the edition register gives). */
const others = ({ cyber: _, ...rest } = {}) => rest
const fleshOf = (system, position) => others(before.slots.find((s) => s.system === system && s.position === position)?.flesh)
const homeOf = (system) => others(before.courts.find((c) => c.system === system)?.home)

const assign = (a) => (a.reserve ? { act: null, reserved: a.reserve, was: a.was?.party ?? a.was?.pair } : { act: a.act, party: a.party, pair: a.pair, capital: a.capital ? 'the home\'s capital' : undefined, alsoAct: a.also?.act, alsoPair: a.also?.pair })

const slots = []
const courts = []
for (const c of cyber.courts) {
  courts.push({ system: c.system, colour: c.colour, home: { cyber: `${c.court} court`, ...homeOf(c.system) } })
  for (const p of c.peoples) {
    const position = p.position.split(':')[0].trim()
    const base = { system: c.system, colour: c.colour, position }
    const flesh = { cyber: `${p.id} (${p.animal})`, ...fleshOf(c.system, position) }
    slots.push({ id: `${c.system}.${position}.queen`, ...base, rank: 'queen', n: 1, act: 'IV', flesh })
    p.generals.forEach((g, i) => slots.push({ id: `${c.system}.${position}.herald-${i + 1}`, ...base, rank: 'herald', n: i + 1, ...assign(g.assignment), flesh }))
    p.lieutenants.forEach((l, i) => slots.push({ id: `${c.system}.${position}.lieutenant-${i + 1}`, ...base, rank: 'lieutenant', n: i + 1, ...assign(l.assignment), flesh }))
  }
}
for (const s of slots) for (const k of Object.keys(s)) if (s[k] === undefined) delete s[k]

const count = (f) => slots.filter(f).length
const out = {
  about: before.about,
  built: new Date().toISOString().slice(0, 10),
  source: 'uma-story/books/cyberpunk/book/registers/enemies.json (read only)',
  counts: { slots: slots.length, queens: count((s) => s.rank === 'queen'), heralds: count((s) => s.rank === 'herald'), lieutenants: count((s) => s.rank === 'lieutenant'), reserved: count((s) => s.reserved) },
  courts,
  slots,
}
writeFileSync(file, JSON.stringify(out, null, 2) + '\n')
console.log(out.counts)
