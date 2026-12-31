// Builds the ecosystem docs' visual pages: docs/ecosystem/*.md → docs/ecosystem/site/*.html, and paths.md from
// paths.json, the register of every repo, folder, link, port, bucket and command.
//   pnpm docs:build           writes the pages and rebuilds the canon's site too
// Run it after an edit and commit both; scripts/docs/docs.test.mjs fails when a page is behind its source.
import { mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { page } from './render.mjs'

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..')
const dir = join(root, 'docs', 'ecosystem')
const lf = (s) => s.replace(/\r\n/g, '\n')
const read = (p) => lf(readFileSync(p, 'utf8'))

/** [source, page name, nav label, where it is when it isn't in docs/ecosystem]; a README becomes the set's index. */
export const PAGES = [
  ['README', 'index', 'Overview'], ['games', 'games', 'Games'], ['roadmap', 'roadmap', 'Roadmap'], ['dispatch', 'dispatch', 'Dispatch'],
  ['contracts', 'contracts', 'Contracts'], ['ux', 'ux', 'One feel', 'docs/ux.md'], ['pieces', 'pieces', 'Pieces', 'packages/stand-in-story/docs/pieces.md'],
  ['story-authoring', 'story-authoring', 'Story authoring'], ['art-authoring', 'art-authoring', 'Art authoring'],
  ['delivery', 'delivery', 'Releases'], ['sessions', 'sessions', 'Sessions'], ['paths', 'paths', 'Paths'], ['place', 'place', 'The place you run'],
  ['alignment', 'alignment', 'Side by side'],
  ['pillars', 'pillars', 'The four pillars'],
]

const cell = (s) => String(s ?? '').replace(/\|/g, '\\|')
const code = (s) => '`' + s.replace(/\|/g, '\\|') + '`'

/** paths.md, from the register. */
export function pathsPage(reg) {
  const gh = (r, p) => (r.id === 'uma-platform' ? `[${p}](../../${p})` : `[${p}](https://github.com/luismlorenzana/${r.id}/blob/${r.branch}/${p})`)
  const some = (x) => (x.everyMachine === false ? '. *Not on every machine.*' : '')
  const table = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`)].join('\n')
  return `# Paths, ports and commands

> **Built from [paths.json](paths.json); edit that file, then run \`pnpm docs:build\`.** Updated ${reg.updated}. Local paths
> are relative to the workspace folder, \`~/workspace\`. \`pnpm docs:check --local\` checks that each one exists. One
> kept on some machines only says so; where it's missing, the check prints a note, not a failure.

## Repos

${table(['Repo', 'Branch', 'Who can see it', 'What it is', 'Start with'], reg.repos.map((r) => [
    `[${r.id}](https://github.com/luismlorenzana/${r.id})`, code(r.branch), r.visibility + (r.state === 'dormant' ? ', dormant' : ''), cell(r.role),
    r.docs.map((d) => gh(r, d)).join(', ') || 'Not checked out on this machine']))}

## Private workspaces

Folders beside the repos, never in git, each kept in step with its own private bucket folder.

${table(['Folder', 'In the cloud', 'What it is', 'Keep it in step'], (reg.workspaces ?? []).map((w) => [code(w.path), code(w.cloud), cell(w.role), code(w.sync)]))}

## Folders

${reg.folders.map((g) => `### ${g.group}\n\n${table(['Path', 'What it holds', 'Who writes it'], g.rows.map((r) => [code(r.path), cell(r.what) + some(r), cell(r.owner)]))}`).join('\n\n')}

## Links on this machine

Each is a folder junction. Never delete one while a reader still looks there.

${table(['Link', 'Points to', 'Why'], reg.links.map((l) => [code(l.path), code(l.target), cell(l.why) + some(l)]))}

## Live sites

Every site asks for the owner's sign-in. The health page names the running commit.

${table(['Site', 'What', 'Health'], reg.sites.map((s) => [`[${s.url.replace('https://', '')}](${s.url})`, cell(s.what), s.health ? `[build](${s.health})` : '—']))}

## Local ports

Each name is a launch configuration in that repo's \`.claude/launch.json\`.

${table(['Address', 'Launch name', 'In', 'What'], reg.local.map((l) => [`http://127.0.0.1:${l.port}`, code(l.name), l.in, cell(l.what)]))}

## Cloud

${table(['Name', 'Project', 'What it holds', 'Written by'], reg.cloud.map((c) => [code(c.name), code(c.project), cell(c.what), cell(c.writer)]))}

## Packages

All published to GitHub Packages from uma-platform, except the last.

${table(['Package', 'Source', 'What'], reg.packages.map((p) => [code(p.name), `[${p.path.replace('uma-platform/', '')}](../../${p.path.replace('uma-platform/', '')})`, cell(p.what)]))}

## Commands

${reg.commands.map((g) => `### ${g.group}\n\nRun in \`${g.in}\`.\n\n${table(['Command', 'What it does'], g.rows.map(([c, w]) => [code(c), cell(w)]))}`).join('\n\n')}
`
}

/** Every generated file of the set: path relative to docs/ecosystem → text. */
export function outputs() {
  const out = new Map()
  const reg = JSON.parse(read(join(dir, 'paths.json')))
  out.set('paths.md', pathsPage(reg))
  out.set('site/canon.css', read(join(root, 'docs', 'canon', 'canon.css')))
  const pages = new Map(PAGES.map(([src, name]) => [src, name]))
  const nav = PAGES.map(([, name, label]) => [name, label])
  for (const [src, name, label, from] of PAGES) {
    const md = src === 'paths' ? out.get('paths.md') : read(from ? join(root, from) : join(dir, `${src}.md`))
    out.set(`site/${name}.html`, page({
      name, label, md, nav, pages, base: '../', repo: 'https://github.com/luismlorenzana/uma-platform/blob/main/',
      brand: 'Uma Ecosystem', sub: 'repos · story · art · sessions', home: 'index.html', css: 'canon.css',
      source: `uma-platform/${from ?? `docs/ecosystem/${src}.md`}`, note: 'private repo: never a public URL',
    }))
  }
  return out
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  mkdirSync(join(dir, 'site'), { recursive: true })
  for (const [name, text] of outputs()) writeFileSync(join(dir, name), text)
  console.log(`built ${PAGES.length} pages in docs/ecosystem/site`)
  const canon = await import('../../docs/canon/build.mjs')
  mkdirSync(join(root, 'docs', 'canon', 'site'), { recursive: true })
  for (const [name, text] of canon.site()) writeFileSync(join(root, 'docs', 'canon', 'site', name), text)
  console.log(`built ${canon.PAGES.length} pages in docs/canon/site`)
}
