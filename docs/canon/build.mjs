// Builds the Uma Story Canon's visual pages: docs/canon/pages/*.md → docs/canon/site/*.html (UC59).
//   node docs/canon/build.mjs             the pages, then the read-only copy in every game's canon/ folder
//   node docs/canon/build.mjs --no-copies the pages only
// Run it after any edit and commit both: scripts/docs/docs.test.mjs fails when a page is behind its source.
// Served by the launch configuration "story-canon" at http://127.0.0.1:4327. The renderer is scripts/docs/render.mjs.
import { copyFileSync, existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { page } from '../../scripts/docs/render.mjs'
import { findContent, here } from './content.mjs'

export const PAGES = [
  ['index', 'Overview'], ['homes', 'Hub and homes'], ['soul', 'The Prism'], ['heroines', 'Heroine identities'], ['player', 'The player'], ['duality', 'Two halves'],
  ['bonds', 'Her road'], ['release', 'First release'],
  ['structure', 'Shared and separate'], ['flavor', 'Flavor'], ['voice', 'Voices'], ['antagonists', 'Antagonists'], ['peoples', 'Peoples'],
  ['combat', 'Combat'], ['names', 'Names'], ['authoring', 'Authoring'], ['sessions', 'Sessions and paths'],
  ['calls', 'All calls'],
]

const lf = (s) => s.replace(/\r\n/g, '\n')

/** Every output file of the site, by name. */
export function site() {
  const out = new Map([['canon.css', lf(readFileSync(join(here, 'canon.css'), 'utf8'))]])
  for (const [name, label] of PAGES) {
    out.set(`${name}.html`, page({
      name, label, md: readFileSync(join(here, 'pages', `${name}.md`), 'utf8'), nav: PAGES, brand: 'Uma Story Canon',
      sub: 'three pillars · one cast', home: 'index.html', css: 'canon.css', source: `uma-platform/docs/canon/pages/${name}.md`,
      note: 'private repo: never a public URL',
    }))
  }
  return out
}

// realpath: the story tree reaches this file through its content/canon link
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const files = site()
  mkdirSync(join(here, 'site'), { recursive: true })
  for (const [name, text] of files) writeFileSync(join(here, 'site', name), text)
  console.log(`built ${PAGES.length} pages in docs/canon/site`)

  // The copy in every game's folder (UC39): the visual pages, their sources, the roster and the names register.
  // Read only: it's rebuilt here every time, so an edit there is lost.
  const content = process.argv.includes('--no-copies') ? null : findContent()
  if (!content) console.log('no copies written (no story tree here, or --no-copies)')
  else {
    const note = '# A copy of the shared canon (read only)\n\nIts home is `uma-platform/docs/canon/` (UC59). `node docs/canon/build.mjs` there rebuilds this copy, so an edit\nhere is lost. Open `index.html`, or read it at http://127.0.0.1:4327.\n'
    for (const game of ['farm', 'quest', 'cyberpunk']) {
      const to = join(content, game, 'canon')
      mkdirSync(join(to, 'pages'), { recursive: true })
      for (const [name, text] of files) writeFileSync(join(to, name), text)
      for (const [name] of PAGES) writeFileSync(join(to, 'pages', `${name}.md`), lf(readFileSync(join(here, 'pages', `${name}.md`), 'utf8')))
      for (const f of ['roster.json', 'heroines.json', 'names.json']) if (existsSync(join(here, f))) copyFileSync(join(here, f), join(to, f))
      writeFileSync(join(to, 'README.md'), note)
    }
    console.log(`copied to farm/canon, quest/canon and cyberpunk/canon in ${content}`)
  }
}
