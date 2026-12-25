// The names check: which proper names a game's canon pages or book use that another game owns.
// The owners are the three signature lists on the canon's Names page (uma-canon/pages/names.md), read each run.
// Run from anywhere: node docs/canon/names-check.mjs [--deep] [--md] [--sync]
//   --deep  also scans the books' text and chapters (the Farm's sit on a slow drive)
//   --md    prints a markdown table
//   --sync  writes the page's lists into the names register's owners (uma-canon/registers/names.json), the copy the
//           story checker reads
// Writers' notes (the register's books.*.writersNotes) are counted apart: a note may name another game.
// A Heroine's name is hers in every game, and the page's free words are free, so neither counts.
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { storyContent } from './content.mjs'
import { canonFolder, heroineNames, signatures } from './signatures.mjs'

const content = storyContent()
const canon = canonFolder()
const registerFile = join(canon, 'registers', 'names.json')
const reg = JSON.parse(readFileSync(registerFile, 'utf8'))
const { owners, free, compounds, plain } = signatures(canon)
const deep = process.argv.includes('--deep')
const md = process.argv.includes('--md')
const CANON_SET = { farm: 'farm', quest: 'quest', cyber: 'cyberpunk' }
const PRIVATE = /owner-private|owner-only|private-variants|private-art-outbox|art-private|\.private\./

const walk = (p, out = []) => {
  if (!existsSync(p) || PRIVATE.test(p)) return out
  if (statSync(p).isFile()) { if (/\.(md|json)$/.test(p)) out.push(p); return out }
  for (const f of readdirSync(p)) walk(join(p, f), out)
  return out
}
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
// "the" may open a sentence, and a lowercase name may too ("Lantern night"). A plural name matches its singular.
const the = (name) => esc(/ \S+[^s]s$/.test(name) ? name.slice(0, -1) : name).replace(/^the /, '[Tt]he ').replace(/^([a-z])/, (c) => `[${c}${c.toUpperCase()}]`)
// A name matches whole, with a plural s; "the" may open a sentence. A plain word that is also a name (Lark) counts
// only on its own, never title-cased inside another name ("Amber Lark Ascent").
const rx = (name) => plain.includes(name.toLowerCase())
  ? new RegExp(`(?<![\\p{L}\\p{N}]|\\p{Lu}\\p{Ll}* )${the(name)}s?(?![\\p{L}\\p{N}]| \\p{Lu})`, 'u')
  : new RegExp(`(?<![\\p{L}\\p{N}])${the(name)}s?(?![\\p{L}\\p{N}])`, 'u')
// Heroines' names (whole, and first names on their own) and the free words are blanked first, so "Lark" the Heroine
// never reads as Cyberpunk's Lark. In its own game an existing compound is blanked too, so "the Hollow Crown" never
// reads as the Farm's "the Hollow".
const heroines = heroineNames(canon)
const blanks = (book) => new RegExp([...heroines, ...heroines.map((n) => n.split(' ')[0]), ...free, ...compounds.filter((c) => owners[book].includes(c))]
  .sort((a, b) => b.length - a.length).map(the).join('|'), 'gu')

const rows = []
for (const [book, cfg] of Object.entries(reg.books)) {
  const files = [
    ...walk(join(canon, 'games', CANON_SET[book])),
    ...[...cfg.dirs, ...(deep ? cfg.deep : [])].flatMap((d) => walk(join(content, d))),
  ]
  const blank = blanks(book)
  const texts = files.map((f) => ({
    f, notes: cfg.writersNotes.some((n) => basename(f).startsWith(n)), t: readFileSync(f, 'utf8').replace(blank, ' '),
  }))
  for (const [owner, names] of Object.entries(owners)) {
    if (owner === book) continue
    for (const name of names) {
      const r = rx(name)
      const hits = texts.filter((x) => r.test(x.t))
      if (!hits.length) continue
      const story = hits.filter((x) => !x.notes).length
      const eg = hits.find((x) => !x.notes)?.f ?? ''
      rows.push({
        book: cfg.label, name, owner: reg.books[owner].label, story, notes: hits.length - story,
        eg: eg.startsWith(canon) ? 'uma-canon' + eg.slice(canon.length) : eg.slice(content.length + 1),
      })
    }
  }
}

if (md) {
  console.log('| Found in | Name | Owned by | Story files | Writers\' notes | Example |')
  console.log('|---|---|---|---|---|---|')
  for (const r of rows) console.log(`| ${r.book} | ${r.name} | ${r.owner} | ${r.story} | ${r.notes} | ${r.eg ? '`' + r.eg.replace(/\\/g, '/') + '`' : ''} |`)
} else {
  for (const r of rows) console.log(`${r.book.padEnd(14)} ${r.name.padEnd(18)} owned by ${r.owner.padEnd(14)} story ${String(r.story).padStart(3)}  notes ${String(r.notes).padStart(3)}  ${r.eg.replace(/\\/g, '/')}`)
}
const bad = rows.filter((r) => r.story > 0)
console.log(`\n${bad.length} names cross into another game's pages or story text${deep ? ' (deep scan)' : ''}.`)

// The register keeps a copy of the lists for the story checker, which reads JSON. Say when it has drifted.
const same = Object.keys(owners).every((g) => JSON.stringify(reg.owners?.[g] ?? []) === JSON.stringify(owners[g]))
if (process.argv.includes('--sync') && !same) {
  writeFileSync(registerFile, JSON.stringify({ ...reg, owners }, null, 2) + '\n')
  console.log('names.json: owners now match the Names page.')
} else if (!same) {
  console.log('names.json: its owners differ from the Names page. Run with --sync to update the copy.')
}
process.exitCode = bad.length ? 1 : 0
