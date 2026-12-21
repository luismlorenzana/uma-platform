// The names check (UC13): which proper names a book uses that another book owns.
// Run from anywhere: node docs/canon/names-check.mjs [--deep] [--md]
//   --deep  also scans the books' chapters and home files (the Farm's sit on a slow drive)
//   --md    prints a markdown table for the names page
// Writers' notes (names.json books.*.writersNotes) are counted apart: the Relay's own notes may name other books.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, basename } from 'node:path'
import { here, storyContent } from './content.mjs'

const content = storyContent()
const reg = JSON.parse(readFileSync(join(here, 'names.json'), 'utf8'))
const deep = process.argv.includes('--deep')
const md = process.argv.includes('--md')

const walk = (p, out = []) => {
  if (!existsSync(p)) return out
  if (statSync(p).isFile()) { if (/\.(md|json)$/.test(p)) out.push(p); return out }
  for (const f of readdirSync(p)) walk(join(p, f), out)
  return out
}
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
// A name matches with a plural s; "the Hollow" doesn't count inside "the Hollow Night" or "the Hollow Crown".
const rx = (name) => new RegExp(`(?<![A-Za-z])${esc(name)}s?(?![a-z])${name === 'the Hollow' ? '(?! Night| Crown)' : ''}`)

const rows = []
for (const [book, cfg] of Object.entries(reg.books)) {
  const files = [...cfg.dirs, ...(deep ? cfg.deep : [])].flatMap((d) => walk(join(content, d)))
  const texts = files.map((f) => ({ f, notes: cfg.writersNotes.some((n) => basename(f).startsWith(n)), t: readFileSync(f, 'utf8') }))
  for (const [owner, names] of Object.entries(reg.owners)) {
    if (owner === book) continue
    for (const name of names) {
      const r = rx(name)
      const hits = texts.filter((x) => r.test(x.t))
      if (!hits.length) continue
      const story = hits.filter((x) => !x.notes).length
      rows.push({ book: cfg.label, name, owner: reg.books[owner].label, story, notes: hits.length - story, eg: hits.find((x) => !x.notes)?.f.slice(content.length + 1) ?? '' })
    }
  }
}

if (md) {
  console.log('| Found in | Name | Owned by | Story files | Writers\' notes | Example |')
  console.log('|---|---|---|---|---|---|')
  for (const r of rows) console.log(`| ${r.book} | ${r.name} | ${r.owner} | ${r.story} | ${r.notes} | ${r.eg ? '`' + r.eg.replace(/\\/g, '/') + '`' : ''} |`)
} else {
  for (const r of rows) console.log(`${r.book.padEnd(14)} ${r.name.padEnd(18)} owned by ${r.owner.padEnd(14)} story ${String(r.story).padStart(3)}  notes ${String(r.notes).padStart(3)}  ${r.eg}`)
}
const bad = rows.filter((r) => r.story > 0)
console.log(md ? `\n${bad.length} names cross into story text${deep ? ' (deep scan)' : ''}.` : `\n${bad.length} names cross into story text${deep ? ' (deep scan)' : ''}.`)
process.exitCode = bad.length ? 1 : 0
