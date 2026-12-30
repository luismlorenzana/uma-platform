// Checks the docs' links, pages and the path register.
//   pnpm docs:check           what CI can see: built pages match their sources, links and anchors resolve, the register's shape
//   pnpm docs:check --local   also this machine: every sibling folder, link, launch entry, command and cross-repo doc
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, realpathSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { outputs, root } from './build.mjs'
import { slug } from './render.mjs'
import { site } from '../../docs/canon/build.mjs'

const lf = (s) => s.replace(/\r\n/g, '\n')
const read = (p) => lf(readFileSync(p, 'utf8'))
const docs = join(root, 'docs')

/** Pages that are behind their source, or missing. */
export function stale() {
  const bad = []
  for (const [dir, files] of [['docs/ecosystem', outputs()], ['docs/canon/site', site()]]) {
    for (const [name, text] of files) {
      const at = join(root, dir, name)
      if (!existsSync(at)) bad.push(`${dir}/${name} is missing: run pnpm docs:build`)
      else if (read(at) !== text) bad.push(`${dir}/${name} is behind its source: run pnpm docs:build`)
    }
  }
  return bad
}

/** The Markdown files whose links are held: the entry docs, the ecosystem and the canon. */
export function sources() {
  const md = (dir) => readdirSync(join(root, dir)).filter((f) => f.endsWith('.md')).map((f) => join(root, dir, f))
  return [...['README.md', 'AGENTS.md', 'CLAUDE.md', 'docs/README.md', 'docs/architecture.md'].map((f) => join(root, f)),
    ...md('docs/ecosystem'), join(docs, 'canon', 'README.md'), ...md('docs/canon/pages')]
}

const unfence = (s) => s.replace(/^```[\s\S]*?^```/gm, '')
const strip = (s) => unfence(s).replace(/`[^`\n]*`/g, '`x`')
export const linksOf = (file) => [...strip(read(file)).matchAll(/\]\(([^)\s]+)\)/g)].map((m) => m[1])
// GitHub's anchors keep every space as a hyphen; the site's collapse them. A link may use either.
const anchors = (file) => new Set(unfence(read(file)).split('\n').flatMap((l) => {
  const h = l.match(/^#{1,6}\s+(.*)$/)?.[1]
  if (!h) return []
  const text = h.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*`]/g, '')
  return [slug(text), text.toLowerCase().replace(/[^\p{L}\p{N} _-]/gu, '').replace(/ /g, '-')]
}))

/** Relative links that lead nowhere. */
export function brokenLinks() {
  const bad = []
  for (const file of sources()) {
    const from = relative(root, file).replace(/\\/g, '/')
    for (const url of linksOf(file)) {
      if (/^[a-z]+:/i.test(url)) continue
      const [path, hash] = url.split('#')
      const at = path ? resolve(dirname(file), decodeURIComponent(path)) : file
      if (!existsSync(at)) { bad.push(`${from}: ${url}`); continue }
      if (hash && at.endsWith('.md') && !anchors(at).has(hash)) bad.push(`${from}: ${url} (no such heading)`)
    }
  }
  return bad
}

/** What is wrong with the register itself. */
export function registerProblems(reg) {
  const bad = []
  if (reg.schema !== 1) bad.push('paths.json: schema must be 1')
  if (!/^\d{4}-\d\d-\d\d$/.test(reg.updated ?? '')) bad.push('paths.json: updated must be a date')
  const unique = (what, list) => { const seen = new Set(); for (const x of list) { if (seen.has(x)) bad.push(`paths.json: ${what} ${x} appears twice`); seen.add(x) } }
  unique('repo', reg.repos.map((r) => r.id))
  unique('folder', reg.folders.flatMap((g) => g.rows.map((r) => r.path)))
  unique('link', reg.links.map((l) => l.path))
  unique('port', reg.local.map((l) => l.port))
  for (const r of reg.repos) if (!['private', 'public'].includes(r.visibility)) bad.push(`paths.json: ${r.id} needs a visibility`)
  // A path starts at a repo or at one of the private workspaces (uma-canon, uma-story), which are folders, not git.
  const ids = new Set([...reg.repos.map((r) => r.id), ...(reg.workspaces ?? []).map((w) => w.id)])
  for (const p of [...reg.folders.flatMap((g) => g.rows.map((r) => r.path)), ...reg.links.map((l) => l.path), ...reg.packages.map((p) => p.path)]) {
    if (!ids.has(p.split('/')[0])) bad.push(`paths.json: ${p} starts with no known repo`)
  }
  // this repo's own tracked paths exist
  for (const p of [...reg.folders.flatMap((g) => g.rows.map((r) => r.path)), ...reg.packages.map((x) => x.path)]) {
    const [repo, ...rest] = p.split('/')
    if (repo === 'uma-platform' && rest[0] !== 'content' && !existsSync(join(root, ...rest))) bad.push(`paths.json: ${p} does not exist`)
  }
  const launch = JSON.parse(read(join(root, '.claude', 'launch.json'))).configurations
  for (const l of reg.local.filter((x) => x.in === 'uma-platform')) {
    if (!launch.some((c) => c.name === l.name && c.port === l.port)) bad.push(`paths.json: ${l.name} on ${l.port} is not in .claude/launch.json`)
  }
  return bad
}

/**
 * The register's folders and links on this machine. One marked `everyMachine: false` is kept on some machines only:
 * where it's missing, or its link's target is on another machine's drive, that's a note, not a problem.
 */
export function placeProblems(reg, workspace) {
  const bad = [], notes = []
  const real = (p) => realpathSync(p).replace(/\\/g, '/').replace(/^([a-z]):/, (m) => m.toUpperCase())
  for (const r of reg.folders.flatMap((g) => g.rows)) {
    if (!existsSync(join(workspace, r.path))) (r.everyMachine === false ? notes : bad).push(`missing: ${r.path}`)
  }
  for (const l of reg.links) {
    const some = l.everyMachine === false
    const at = join(workspace, l.path), to = /^[A-Z]:/.test(l.target) ? l.target : join(workspace, l.target)
    if (!existsSync(at)) (some ? notes : bad).push(`missing link: ${l.path}`)
    else if (some && !existsSync(to)) notes.push(`${l.path} is a folder here: ${l.target} is on another machine`)
    else if (!existsSync(to) || real(at) !== real(to)) bad.push(`link ${l.path} leads to ${real(at)}, not ${l.target}`)
  }
  return { bad, notes }
}

/** This machine: the workspace beside this checkout (or UMA_WORKSPACE). */
export function localProblems(reg, workspace) {
  const { bad, notes } = placeProblems(reg, workspace)
  const git = (repo, ...args) => execFileSync('git', ['-C', join(workspace, repo), ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], env: { ...process.env, MSYS_NO_PATHCONV: '1' } })
  const files = new Map()
  const has = (repo, branch, path) => {
    const key = `${repo}@${branch}`
    if (!files.has(key)) files.set(key, new Set(git(repo, 'ls-tree', '-r', '-t', '--name-only', `origin/${branch}`).split('\n')))
    return files.get(key).has(path)
  }
  const active = reg.repos.filter((r) => r.path && r.id !== 'uma-platform')
  for (const r of active) for (const d of r.docs) if (!has(r.id, r.branch, d)) bad.push(`${r.id}: ${d} is not on origin/${r.branch}`)
  for (const file of sources()) for (const url of linksOf(file)) {
    const m = url.match(/^https:\/\/github\.com\/luismlorenzana\/([\w-]+)\/blob\/([^#]+)/)
    const r = m && active.find((x) => x.id === m[1])
    if (!r || !m[2].startsWith(r.branch + '/')) continue
    const path = decodeURIComponent(m[2].slice(r.branch.length + 1))
    if (!has(r.id, r.branch, path)) bad.push(`${relative(root, file).replace(/\\/g, '/')}: ${r.id}/${path} is not on origin/${r.branch}`)
  }
  for (const g of reg.commands) {
    const r = reg.repos.find((x) => x.id === g.in)
    const pkg = JSON.parse(r.id === 'uma-platform' ? read(join(root, 'package.json')) : git(r.id, 'show', `origin/${r.branch}:package.json`))
    for (const [c] of g.rows) {
      const name = c.match(/^pnpm (?:run )?([\w:-]+)/)?.[1]
      if (name && !pkg.scripts[name]) bad.push(`${g.in}: pnpm ${name} is not a script`)
    }
  }
  for (const l of reg.local.filter((x) => x.in !== 'uma-platform')) {
    const r = reg.repos.find((x) => x.id === l.in)
    const launch = JSON.parse(git(r.id, 'show', `origin/${r.branch}:.claude/launch.json`)).configurations
    if (!launch.some((c) => c.name === l.name && c.port === l.port)) bad.push(`${l.in}: ${l.name} on ${l.port} is not in its launch.json`)
  }
  return { bad, notes }
}

export const register = () => JSON.parse(read(join(docs, 'ecosystem', 'paths.json')))

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const reg = register()
  const bad = [...stale(), ...brokenLinks(), ...registerProblems(reg)], notes = []
  if (process.argv.includes('--local')) {
    const workspace = process.env.UMA_WORKSPACE ?? dirname(root)
    if (!existsSync(join(workspace, 'uma-farm')) || !statSync(workspace).isDirectory()) {
      console.error(`No sibling checkouts in ${workspace}. Set UMA_WORKSPACE to the workspace folder.`)
      process.exit(2)
    }
    const local = localProblems(reg, resolve(workspace))
    bad.push(...local.bad)
    notes.push(...local.notes)
  }
  for (const n of notes) console.log('· ' + n + ' (not on every machine)')
  for (const b of bad) console.log('✗ ' + b)
  console.log(bad.length ? `${bad.length} to fix` : `docs ok: ${sources().length} files, ${reg.repos.length} repos, ${reg.folders.flatMap((g) => g.rows).length} folders, ${reg.links.length} links`)
  process.exit(bad.length ? 1 : 0)
}
