// UC52: one slice rule for every book. Lists each book's slice receipts (<game>/book/kit/slices/<id>.json), checks the
// fields every receipt carries, and runs the book's own slice tool (which re-hashes the pieces). Read only.
// node docs/canon/slices.mjs            every book
// node docs/canon/slices.mjs <game>     one book (farm, quest, cyberpunk)
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { storyContent } from './content.mjs'

const content = storyContent()
const STATUS = ['accepted', 'superseded', 'revoked']
const only = process.argv[2]
let bad = 0
for (const game of ['farm', 'quest', 'cyberpunk']) {
  if (only && only !== game) continue
  const book = JSON.parse(readFileSync(join(content, game, 'BOOK.json'), 'utf8'))
  const dir = join(content, book.book.now, 'kit', 'slices')
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')) : []
  const tool = book.slices?.tool
  console.log(`${game}: ${files.length} receipt${files.length === 1 ? '' : 's'} · tool ${tool ?? 'none yet'}`)
  for (const f of files) {
    const r = JSON.parse(readFileSync(join(dir, f), 'utf8'))
    const miss = []
    for (const k of ['id', 'kind', 'call', 'status', 'reviewer', 'consumer', 'scope', 'pins', 'pieces', 'conditions', 'fullBook', 'issued']) if (r[k] === undefined || r[k] === null || r[k] === '') miss.push(k)
    if (r.kind && !/slice-receipt$/.test(r.kind)) miss.push('kind (…slice-receipt)')
    if (r.id && r.id + '.json' !== f) miss.push('id matches the file name')
    if (r.status && !STATUS.includes(r.status)) miss.push('status (' + STATUS.join('|') + ')')
    for (const k of ['storyCode', 'canon', 'ranker']) if (!r.pins?.[k]) miss.push('pins.' + k)
    if (!r.handback?.sha256) miss.push('handback.sha256')
    if (!r.art) miss.push('art (the record, apart from Story acceptance)')
    for (const p of r.pieces ?? []) if (!p.id || !p.path || !/^[0-9a-f]{64}$/.test(p.sha256 ?? '')) { miss.push('pieces[' + (p.id ?? '?') + '] id, path, sha256'); break }
    console.log(`  ${miss.length ? 'FAIL' : 'ok  '} ${r.id ?? f} · ${r.status} · ${r.consumer ?? ''} · ${r.pieces?.length ?? 0} pieces${miss.length ? ' · missing: ' + miss.join(', ') : ''}`)
    if (miss.length) bad++
  }
  if (files.length && tool) {
    const run = spawnSync(process.execPath, [join(content, tool)], { cwd: join(content, book.book.now), encoding: 'utf8' })
    for (const l of (run.stdout + run.stderr).trim().split('\n')) console.log('    ' + l)
    if (run.status !== 0) bad++
  } else if (files.length) { console.log('  FAIL receipts without a slice tool'); bad++ }
}
process.exit(bad ? 1 : 0)
