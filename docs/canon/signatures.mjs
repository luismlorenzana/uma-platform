// The three games' signature names, read from the canon's Names page (uma-canon/pages/names.md), never kept here.
//   UMA_CANON   names the uma-canon folder outright
//   otherwise   the nearest uma-canon beside this checkout or above it
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { here } from './content.mjs'

export const GAMES = ['farm', 'quest', 'cyber']

export function findCanon() {
  if (process.env.UMA_CANON) return resolve(process.env.UMA_CANON)
  for (let dir = resolve(here, '..', '..'); ; dir = dirname(dir)) {
    const at = join(dirname(dir), 'uma-canon')
    if (existsSync(join(at, 'pages', 'names.md'))) return at
    if (dirname(dir) === dir) return null
  }
}

/** The uma-canon folder, or a clear stop. */
export function canonFolder() {
  const at = findCanon()
  if (at) return at
  console.error('The canon workspace was not found. Set UMA_CANON to the uma-canon folder.')
  process.exit(2)
}

const section = (md, heading) => md.split(/^## /m).find((s) => s.startsWith(heading + '\n')) ?? ''
const rows = (text) => text.split('\n').filter((l) => /^\| /.test(l) && !/^\|[-| ]+\|$/.test(l))
const cells = (row) => row.replace(/^\| | \|$/g, '').split(' | ')

// Proper names in a run of prose: "the" plus capitalised words, joined by of/the ("the Captain's Calendar").
const PROPER = /(?:\b[Tt]he )?[A-Z][\p{L}\p{N}'’-]*(?: (?:of |the )?[A-Z][\p{L}\p{N}'’-]*)*/gu
const proper = (text) => [...text.matchAll(PROPER)].map((m) => m[0].replace(/^The /, 'the '))

// A parenthesis that lists names is read; one that explains ("the city's magical girls") is not. A short lowercase
// item is a name too ("the hollowborn", "lantern night"), unless it only counts or describes ("the ten covens").
const COUNTS = /\b(five|ten|fifty|fourteen|its|their|and)\b|['’]s\b/
function names(cell) {
  const lists = []
  const bare = cell.replace(/\(([^()]*)\)/g, (_, inner) => {
    if (inner.split(', ').every((p) => /^(the )?[A-Z]/.test(p))) lists.push(inner)
    return ''
  })
  const lower = bare.split(', ').map((i) => i.replace(/"/g, '').trim()).filter((i) => /^[a-z][a-z -]*$/.test(i) && !COUNTS.test(i))
  return [...proper(bare), ...lists.flatMap(proper), ...lower]
}
const unGame = (n) => n.replace(/^(?:Uma )?(?:Farm|Quest|Cyberpunk)['’]s /, '')

/** { owners: { farm, quest, cyber }, free, compounds, plain } from the Names page: each game's signature names, the
 * free words, the existing compounds, and the plain words that are also names. */
export function signatures(canon = canonFolder()) {
  const md = readFileSync(join(canon, 'pages', 'names.md'), 'utf8').replace(/\r\n/g, '\n')
  const sig = rows(section(md, 'Signature words'))
  if (sig.length !== 2 || cells(sig[0]).join() !== 'Uma Farm,Uma Quest,Uma Cyberpunk') {
    throw new Error('names.md: the Signature words table should be one header row (Uma Farm | Uma Quest | Uma Cyberpunk) and one row of lists')
  }
  const freeRows = rows(section(md, 'Free words')).slice(1)
  // "Existing compounds" (Lumen Hollow, the Hollow Crown) stay their game's names; they are only never read as a part.
  const compounds = freeRows.filter((r) => /^Existing compounds/.test(cells(r)[0])).flatMap((r) => proper(cells(r)[1])).map(unGame)
  const free = new Set(freeRows.filter((r) => !/^Existing compounds/.test(cells(r)[0])).flatMap((r) => proper(cells(r)[1] ?? '')))
  // "Plain words that are also names" (hollow, bloom, lark): free as words, even title-cased inside another name.
  const plain = freeRows.filter((r) => /^Plain words/.test(cells(r)[0])).flatMap((r) => cells(r)[1].split(/, | and /))
  const lists = cells(sig[1])
  const owners = Object.fromEntries(GAMES.map((g, i) => [g, [...new Set(names(lists[i]))].filter((n) => !free.has(n))]))
  return { owners, free: [...free], compounds, plain: plain.map((w) => w.trim().toLowerCase()).filter(Boolean) }
}

/** The 200 Heroines' names from the roster page: a Heroine's name is hers in every game. */
export function heroineNames(canon = canonFolder()) {
  const md = readFileSync(join(canon, 'pages', 'roster.md'), 'utf8')
  return [...md.matchAll(/^\| ([A-Z][^|]+?) \| \d+ \|$/gm)].map((m) => m[1])
}
