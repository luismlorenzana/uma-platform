// Build Platform's canon tooling pages or the local creative workspace.
import { mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { page } from '../../scripts/docs/render.mjs'
import { here } from './content.mjs'

export const PAGES = [
  ['index', 'Workspace'], ['authoring', 'Book workflow'], ['release', 'Release coordination'],
  ['sessions', 'Sessions and paths'], ['calls', 'Dated decisions'],
]

const creativePages = [
  ['index', 'Overview'], ['roster', 'Adult Heroine roster'], ['heroines', 'Original authoring'],
  ['homes', 'Hub and homes'], ['soul', 'The Prism'], ['player', 'The player'], ['duality', 'Two halves'],
  ['bonds', 'Her road'], ['structure', 'Shared and separate'], ['flavor', 'Flavor'], ['voice', 'Voices'],
  ['antagonists', 'Antagonists'], ['peoples', 'Peoples'], ['combat', 'Combat'], ['names', 'Names'],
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
  const workspace = args[0] === '--workspace' && args.length === 2 ? resolve(args[1]) : null
  if (args.length && !workspace && args.join(' ') !== '--no-copies') {
    throw new Error('Usage: node docs/canon/build.mjs [--workspace <uma-canon folder>]')
  }
  const files = workspace ? renderPages(workspace, creativePages, 'uma-canon') : site()
  const target = join(workspace ?? here, 'site')
  mkdirSync(target, { recursive: true })
  for (const [name, text] of files) writeFileSync(join(target, name), text)
  console.log('built ' + (files.size - 1) + ' pages in ' + target)
}
