// UC52: one slice rule for every book. Lists each book's slice receipts (<game>/book/kit/slices/<id>.json), checks the
// fields every receipt carries, and runs the book's own slice tool (which re-hashes the pieces). Read only.
// node docs/canon/slices.mjs            every book
// node docs/canon/slices.mjs <game>     one book (farm, quest, cyberpunk)
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { storyContent } from './content.mjs'

const content = storyContent()
const GAMES = ['farm', 'quest', 'cyberpunk']
const STATUS = ['accepted', 'superseded', 'revoked']
const REQUIRED = ['id', 'kind', 'call', 'status', 'reviewer', 'consumer', 'scope', 'pins', 'pieces', 'conditions', 'fullBook', 'issued']
const only = process.argv[2]
if (only && !GAMES.includes(only)) {
  console.error('Choose farm, quest, or cyberpunk.')
  process.exit(2)
}

function issues(receipt, file) {
  if (!receipt || typeof receipt !== 'object' || Array.isArray(receipt)) return ['receipt object']
  const missing = REQUIRED.filter(key => [undefined, null, ''].includes(receipt[key]))
  if (receipt.id && receipt.id + '.json' !== file) missing.push('id matches file name')
  if (receipt.kind && !/slice-receipt$/.test(receipt.kind)) missing.push('receipt kind')
  if (receipt.status && !STATUS.includes(receipt.status)) missing.push('receipt status')
  for (const key of ['storyCode', 'canon', 'ranker']) if (!receipt.pins?.[key]) missing.push('pins.' + key)
  if (!receipt.handback?.sha256) missing.push('handback hash')
  if (!receipt.art) missing.push('art record')
  if (!Array.isArray(receipt.pieces) ||
      receipt.pieces.some(piece => !piece?.id || !piece.path || !/^[0-9a-f]{64}$/.test(piece.sha256 ?? ''))) {
    missing.push('piece records')
  }
  return missing
}

function verifyBook(game) {
  const book = JSON.parse(readFileSync(join(content, game, 'BOOK.json'), 'utf8'))
  const bookDir = join(content, book.book.now)
  const dir = join(bookDir, 'kit', 'slices')
  const files = existsSync(dir) ? readdirSync(dir).filter(file => file.endsWith('.json')).sort() : []
  console.log(`${game}: ${files.length} receipt${files.length === 1 ? '' : 's'}`)
  let bad = 0
  for (const [index, file] of files.entries()) {
    const label = 'receipt #' + (index + 1)
    try {
      const receipt = JSON.parse(readFileSync(join(dir, file), 'utf8'))
      const missing = issues(receipt, file)
      if (missing.length) {
        console.log(`  FAIL ${label} · invalid or missing: ${missing.join(', ')}`)
        bad++
        continue
      }
      console.log(`  ok   ${label} · ${receipt.status} · ${receipt.pieces.length} pieces`)
    } catch {
      console.log(`  FAIL ${label} · cannot read receipt JSON`)
      bad++
    }
  }
  if (files.length) {
    const tool = book.slices?.tool
    if (typeof tool !== 'string' || !tool) {
      console.log('  FAIL missing book receipt checker')
      return bad + 1
    }
    // Check the private book without relaying anything its tool writes.
    const run = spawnSync(process.execPath, [join(content, tool)], { cwd: bookDir, stdio: 'ignore' })
    if (run.status !== 0) {
      console.log('  FAIL book receipt check')
      bad++
    } else {
      console.log('  ok   book receipt check')
    }
  }
  return bad
}

let bad = 0
for (const game of only ? [only] : GAMES) {
  try {
    bad += verifyBook(game)
  } catch {
    console.log(game + ': FAIL cannot read book configuration or receipts')
    bad++
  }
}
process.exit(bad ? 1 : 0)
