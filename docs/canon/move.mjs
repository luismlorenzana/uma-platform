// One mover for every book's re-layout (UC49): node docs/canon/move.mjs <plan.json> [--dry-run | --undo]
// A plan is { id, why, moves: [{ from, to, each?, except? }], links: [{ path, target, reader }] }, paths relative to
// the story home's books folder, uma-story/books/. A move renames (same drive, never a copy); `each` moves every entry of `from` into `to`
// (but `except`). A link is a directory junction left where a reader we don't change still looks (a game's tool, a
// sandbox), pointing at the new home. Every done move and link is written back into the plan (`done`), so --undo puts
// everything back in reverse order. Refuses to overwrite, to move a missing path, or to touch night-preview.
import { existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, renameSync, rmdirSync, symlinkSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { storyContent } from './content.mjs'

const content = storyContent()
const [planFile] = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const dry = process.argv.includes('--dry-run'), undo = process.argv.includes('--undo')
if (!planFile) { console.error('Usage: node docs/canon/move.mjs <plan.json> [--dry-run | --undo]'); process.exit(2) }
const plan = JSON.parse(readFileSync(planFile, 'utf8'))
const at = (p) => join(content, p)
const guard = (p) => { if (/night-preview/.test(p)) throw new Error(`refused: ${p} (night-preview is never moved)`) }
const isLink = (p) => { try { return lstatSync(p).isSymbolicLink() } catch { return false } }

if (undo) {
  const done = plan.done ?? []
  for (const d of [...done].reverse()) {
    if (d.link) { if (isLink(at(d.link))) { if (!dry) rmdirSync(at(d.link)); console.log(`unlink ${d.link}`) } continue }
    if (existsSync(at(d.from))) throw new Error(`undo refused: ${d.from} exists again`)
    if (!dry) { mkdirSync(dirname(at(d.from)), { recursive: true }); renameSync(at(d.to), at(d.from)) }
    console.log(`back ${d.to} -> ${d.from}`)
  }
  if (!dry) { plan.undone = new Date().toISOString(); plan.done = []; writeFileSync(planFile, JSON.stringify(plan, null, 2) + '\n') }
  process.exit(0)
}

if (plan.done?.length) { console.error(`plan ${plan.id} already ran (${plan.done.length} done); --undo first`); process.exit(1) }
const steps = []
for (const m of plan.moves) {
  guard(m.from); guard(m.to)
  if (!existsSync(at(m.from))) throw new Error(`missing: ${m.from}`)
  if (m.each) for (const e of readdirSync(at(m.from))) { if (!(m.except ?? []).includes(e)) steps.push({ from: `${m.from}/${e}`, to: `${m.to}/${e}` }) }
  else steps.push({ from: m.from, to: m.to })
}
const targets = new Set()
for (const s of steps) {
  guard(s.from)
  if (existsSync(at(s.to)) || targets.has(s.to)) throw new Error(`exists: ${s.to}`)
  targets.add(s.to)
}
for (const l of plan.links ?? []) if (existsSync(at(l.path)) && !steps.some((s) => s.from === l.path)) throw new Error(`link path taken: ${l.path}`)
console.log(`${plan.id}: ${steps.length} moves, ${(plan.links ?? []).length} links${dry ? ' (dry run)' : ''}`)
const done = []
const save = () => { plan.done = done; plan.ran = new Date().toISOString(); writeFileSync(planFile, JSON.stringify(plan, null, 2) + '\n') }
try {
  for (const s of steps) {
    console.log(`  ${s.from} -> ${s.to}`)
    if (dry) continue
    mkdirSync(dirname(at(s.to)), { recursive: true })
    renameSync(at(s.from), at(s.to))
    done.push(s)
  }
  for (const l of plan.links ?? []) {
    console.log(`  link ${l.path} => ${l.target} (${l.reader})`)
    if (dry) continue
    symlinkSync(at(l.target), at(l.path), 'junction')
    done.push({ link: l.path, target: l.target })
  }
} finally { if (!dry && done.length) save() }
if (!dry) console.log(`done: ${done.length} steps recorded in ${planFile}`)
