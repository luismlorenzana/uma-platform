// Builds Platform's canon tooling pages. The creative canon is read in the canon viewer (tools/canon-viewer).
import { mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { page } from '../../scripts/docs/render.mjs'
import { here } from './content.mjs'

export const PAGES = [
  ['index', 'Workspace'], ['authoring', 'Book workflow'], ['release', 'Release coordination'],
  ['sessions', 'Sessions and paths'],
]

function renderPages(dir, nav, source) {
  const css = readFileSync(join(here, 'canon.css'), 'utf8').replace(/\r\n/g, '\n')
  const out = new Map([['canon.css', css]])
  for (const [name, label] of nav) {
    out.set(name + '.html', page({
      name, label, md: readFileSync(join(dir, 'pages', name + '.md'), 'utf8'), nav,
      brand: 'Uma Story Canon', sub: 'three pillars · one cast', home: 'index.html', css: 'canon.css',
      source: source + '/pages/' + name + '.md', note: 'private workspace',
    }))
  }
  return out
}

export function site() {
  return renderPages(here, PAGES, 'uma-platform/docs/canon')
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const args = process.argv.slice(2)
  if (args.length && args.join(' ') !== '--no-copies') throw new Error('Usage: node docs/canon/build.mjs')
  const files = site()
  const target = join(here, 'site')
  mkdirSync(target, { recursive: true })
  for (const [name, text] of files) writeFileSync(join(target, name), text)
  console.log('built ' + (files.size - 1) + ' pages in ' + target)
}
