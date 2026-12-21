// Builds the Life definition's visual pages: definition.md → site/index.html, and every drawn screen → site/screens.html.
//   node docs/life/build.mjs            writes them
//   node docs/life/build.mjs --check    fails when a page is behind its source
// The renderer is the docs' own (scripts/docs/render.mjs); the screens are drawn by screens.js when the page opens.
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { page } from '../../scripts/docs/render.mjs'

const dir = dirname(fileURLToPath(import.meta.url))
const read = (p) => readFileSync(join(dir, p), 'utf8').replace(/\r\n/g, '\n')

const SCREENS = {
  'Uma Farm': [['first-morning', 'The first morning'], ['farm-day', 'The day'], ['farm-week', 'The week'], ['talk', 'A visit'], ['evening', 'The evening'], ['messages', 'Messages'], ['her-move', 'Her move']],
  'Uma Quest': [['quest-day', 'The day'], ['quest-wheel', 'The Crownwheel'], ['contest', 'A date: the contest'], ['supper', 'Supper'], ['tier', 'A new tier'], ['book', 'Finding someone']],
  'Uma Cyberpunk': [['cyber-call', 'The first call, before the ship arrives'], ['cyber-day', 'The day'], ['cyber-watch', 'The watch bill'], ['quiet', 'A date: the quiet'], ['morning', 'The morning'], ['her-page', 'Her page']],
}
const gallery = `# The screens\n\n> All nineteen drawings from [the definition](definition.md), by game, at a phone's real size (844×390). Tap them: most of\n> them do something. The women, lines and pictures are invented.\n\n${
  Object.entries(SCREENS).map(([g, rows]) => `## ${g}\n\n${rows.map(([k, n]) => `### ${n}\n\n<div class="shot" data-screen="${k}"></div>`).join('\n\n')}`).join('\n\n')}\n`

export function outputs() {
  const nav = [['index', 'The definition'], ['screens', 'The screens']]
  const pages = new Map([['definition', 'index']])
  const make = (name, label, md, source) => page({
    name, label, md, nav, pages, base: '../', repo: 'https://github.com/luismlorenzana/uma-platform/blob/main/',
    brand: 'Uma Life', sub: 'relationships and calendar', home: 'index.html', css: '../../canon/canon.css', source, note: 'private repo: never a public URL',
  }).replace('</head>', '<link rel="stylesheet" href="../screens.css">\n</head>').replace('</body>', '<script src="../screens.js"></script>\n</body>')
    // the ecosystem's pages open in their built form
    .replace(/href="\.\.\/\.\.\/ecosystem\/([\w-]+)\.md/g, 'href="../../ecosystem/site/$1.html').replace(/href="\.\.\/\.\.\/canon\/pages\/([\w-]+)\.md/g, 'href="../../canon/site/$1.html')
  return new Map([['index.html', make('index', 'The definition', read('definition.md'), 'uma-platform/docs/life/definition.md')], ['screens.html', make('screens', 'The screens', gallery, 'uma-platform/docs/life/build.mjs')]])
}

const cli = process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))
if (cli && process.argv.includes('--check')) {
  const behind = [...outputs()].filter(([n, t]) => !existsSync(join(dir, 'site', n)) || read(join('site', n)) !== t).map(([n]) => n)
  const used = new Set([...read('definition.md').matchAll(/data-screen="([\w-]+)"/g)].map((m) => m[1])); const all = Object.values(SCREENS).flat().map(([k]) => k)
  const odd = [...all.filter((k) => !used.has(k)), ...[...used].filter((k) => !all.includes(k))]
  if (behind.length || odd.length) { console.error(`behind: ${behind.join(', ') || 'none'} · screens in only one page: ${odd.join(', ') || 'none'}`); process.exit(1) }
  console.log('docs/life is current')
} else if (cli) {
  mkdirSync(join(dir, 'site'), { recursive: true })
  for (const [n, t] of outputs()) writeFileSync(join(dir, 'site', n), t)
  console.log('built docs/life/site')
}
