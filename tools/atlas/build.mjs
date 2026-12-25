// Builds the atlas's pages from its registers (docs/atlas/*.json) and its last runs (docs/atlas/runs/*.json).
//   node tools/atlas/build.mjs
// The Markdown in docs/atlas reads well on its own. The HTML in docs/atlas/site is the same text with each screen's
// picture, which only exists on the machine that made it. Edit the registers, never the built files.
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { page } from '../../scripts/docs/render.mjs'

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
export const dir = join(root, 'docs/atlas')
export const GAMES = ['farm', 'quest', 'cyberpunk']
export const AREAS = { story: 'Story', relationships: 'Relationships', calendar: 'Calendar', rpg: 'Battles and growth', world: 'World', economy: 'Economy', ui: 'Screens and menus', saves: 'Saves', art: 'Art', audio: 'Sound', onboarding: 'Teaching' }
export const GRADES = ['Missing', 'Rules only', 'On screen', 'Playable', 'Full', 'Polished']
export const SIZES = ['None', 'Small', 'Medium', 'Big']
const LOOKS = { web: 'Web form', mixed: 'Halfway', game: 'Game screen' }
const NAV = [['index', 'Ranked gaps'], ['farm', 'Uma Farm'], ['quest', 'Uma Quest'], ['cyberpunk', 'Uma Cyberpunk'], ['older', 'Older editions']]

const read = (path) => JSON.parse(readFileSync(join(dir, path), 'utf8'))
export const load = () => ({ gaps: read('gaps.json'), games: Object.fromEntries(GAMES.map((g) => [g, { ...read(`${g}.json`), run: existsSync(join(dir, 'runs', `${g}.json`)) ? read(`runs/${g}.json`) : { screens: [], checks: [], failed: [], load: {} } }])) })

const cell = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ')
const table = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.map(cell).join(' | ')} |`)].join('\n')
const plain = (s) => s.replace(/<\/?code>/g, '`').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const cls = (g) => (g === 'cyberpunk' ? 'cyber' : g)
const day = (run) => run.at ? Number(run.at.slice(8, 10)) + ' ' + ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][Number(run.at.slice(5, 7)) - 1] + ' ' + run.at.slice(0, 4) : ''
const looks = (g) => Object.values(g.screens).reduce((n, [kind]) => ({ ...n, [kind]: (n[kind] ?? 0) + 1 }), { web: 0, mixed: 0, game: 0 })
const featureOf = (g, id) => g.features.find((f) => f.screens.includes(id))
const gradeCell = (html, n) => n === undefined ? (html ? '<span class="g none">–</span>' : '–') : html ? `<span class="g g${n}" title="${GRADES[n]}">${n}</span>` : `**${n}**`

/** The three games side by side: every feature id any of them has, with its grade. */
export function grid({ games }, html) {
  const ids = []
  for (const g of GAMES) for (const f of games[g].features) if (!ids.some((x) => x.id === f.id)) ids.push(f)
  const NAME = { title: 'Title and start', chapters: 'The story chapters', opening: 'The opening', 'her-opening': 'Her opening', hub: 'The hub', places: 'Places and people in them', road: 'Travel', calendar: 'The calendar', 'battle-rules': 'Battle rules', married: 'After the ending', 'bar-perks': 'The romance bar and perks' }
  const rows = Object.keys(AREAS).flatMap((area) => ids.filter((f) => f.area === area).map((f) => [AREAS[area], (NAME[f.id] ?? f.name), ...GAMES.map((g) => {
    const own = games[g].features.find((x) => x.id === f.id)
    return own && html ? `<a href="${g}.html#f-${own.id}">${gradeCell(true, own.grade)}</a>` : gradeCell(html, own?.grade) })]))
  return table(['Area', 'Feature', 'Uma Farm', 'Uma Quest', 'Uma Cyberpunk'], rows)
}

const intro = (data) => {
  const count = GAMES.map((g) => looks(data.games[g])), all = count.reduce((n, c) => n + c.web + c.mixed + c.game, 0), web = count.reduce((n, c) => n + c.web, 0), game = count.reduce((n, c) => n + c.game, 0)
  return `${web} of the ${all} screens look like a web form, and ${game} look like a game.`
}

export function indexPage(data, html) {
  const { gaps, games } = data
  const link = (g) => html ? `[${games[g].title}](${g}.md)` : `[${games[g].title}](${g}.md)`
  const which = (s) => s === 'all' ? 'All three' : s.split(', ').map((g) => games[g].title.replace('Uma ', '')).join(', ')
  return `# The atlas · what each game really has

> **Status: ${day(games.farm.run)}.** Taken from playing the live canon editions on this Mac, from the title, with new saves. A grade of
> 2 or more was seen in play; 0 and 1 come from the code and its tests. None comes from a plan or a pull request. ${html ? 'Pictures come from this machine and are never in git.' : 'The pictures stay on the owner\'s Mac: open the launch configuration `atlas`, at http://127.0.0.1:4402.'}

## The short answer

- **All three games work, and none of them feels like a game yet.** You can start, play a story, win a fight, take someone
  out for the night, close the app and carry on. ${intro(data)}
- **Uma Farm** has the best relationship loop and the plainest screens. **Uma Quest** has the best maps and the thinnest
  game. **Uma Cyberpunk** has the most story and the best battles, behind the longest wait.
- **Nothing is polished,** and one feature is full: Cyberpunk's prologues, for all 200 Heroines.
- **No feature is missing from every game except sound.** Festivals, shops and castles exist only in code or not at all.

## The ranked gaps

Ranked by how soon a player meets it, how much it hurts, and how many games share it.

${table(['', 'Gap', 'Games', 'What it is like now', 'Done when', 'Whose'], gaps.gaps.map((g, i) => [String(i + 1), `**${g.title}**`, which(g.games), g.now.replace('SCREENS', intro(data)), g.done, g.who]))}

## Small repairs in the live editions

Found on the way. The rebuild replaces these editions, so each is worth fixing only if it stays live for a while.

${table(['Game', 'What', 'Detail'], gaps.repairs.map((r) => [games[r.game].title, r.what, html ? r.where : plain(r.where)]))}

## The first ten minutes

The [rebuild's test](${html ? 'https://github.com/luismlorenzana/uma-platform/blob/main/docs' : '..'}/ecosystem/roadmap.md#the-first-ten-minutes) for every new edition, held against the live ones.

${table(['By minute', 'The player has', ...GAMES.map((g) => games[g].title)], [['2', 'Played a full-screen scene with a face, a place and a choice'], ['5', 'Won a fight they could have lost, against a foe they can see'], ['8', 'Met a Heroine and found something to do with her today'], ['10', 'Heard music and hits, and met no unexplained word']].map(([n, what], i) => [n, what, ...GAMES.map((g) => (games[g].minutes[i][1] ? '**Yes.** ' : '**No.** ') + games[g].minutes[i][2])]))}

## Every feature, side by side

${table(['Grade', 'Means'], GRADES.map((g, n) => [html ? `<span class="g g${n}">${n}</span> ${g}` : `**${n}** · ${g}`, ['Nothing in the code, or nothing a player can reach', 'The logic exists and its test passes', 'A player can reach it', 'It works from start to finish and survives a reload', 'Every Heroine, place or foe it should cover', "Feels like a finished game: the owner's yes"][n]]))}

A grade says how complete a thing is, not how good it looks. A battle can be 3, playable, and still be cards on a page.

${grid(data, html)}

## Each game

${table(['Game', 'In one line', 'Screens', 'Web form', 'Halfway', 'Game screen'], GAMES.map((g) => { const n = looks(games[g]); return [link(g), games[g].verdict, String(n.web + n.mixed + n.game), String(n.web), String(n.mixed), String(n.game)] }))}

What the older editions have that is worth carrying over is [on its own page](older.md).

## Running it again

${table(['Want', 'Run in uma-platform'], [['Capture a current local walkthrough', '`node tools/atlas/capture.mjs farm --walk ./route.mjs`'], ['Rebuild these pages', '`node tools/atlas/build.mjs`'], ['Read them with pictures', '`node tools/atlas/serve.mjs`, or the launch configuration `atlas`'], ['Play one by hand from the terminal', '`node tools/atlas/play.mjs open farm`']])}

The local module exports a \`walk\` function that receives the page controls and capture helpers.

A run uses its own ports (6101 to 6123), save and browser profile, and changes no game. It records what broke in
\`docs/atlas/runs/\`. The grades and notes are written by hand in \`docs/atlas/<game>.json\`: a run shows whether they still hold.
`
}

export function gamePage(data, g, html) {
  const game = data.games[g], { run } = game, n = looks(game)
  const byId = new Map(run.screens.map((s) => [s.id, s]))
  const name = (id) => byId.get(id)?.name ?? id
  const proof = (f) => [f.count, f.screens.length && f.screens.map((id) => html ? `<a href="#s-${id}">${esc(name(id))}</a>` : name(id)).join(', '), f.test && `Test: ${f.test}`].filter(Boolean).join('. ')
  const facts = (s) => [`${(s.ms / 1000).toFixed(1)} s to reach`, `${s.controls} controls${s.offScreen ? `, ${s.offScreen} off the screen` : ''}`, s.pages > 1.05 && `${s.pages} screens tall`, s.offScreenSmall > s.offScreen && `${s.offScreenSmall} off a smaller phone`, s.trouble.length && `${s.trouble.length} failed request${s.trouble.length > 1 ? 's' : ''}`, s.leaks.length && 'internal ids showing'].filter(Boolean).join(' · ')
  const card = (s, i) => {
    const [kind, note] = game.screens[s.id] ?? ['web', ''], f = featureOf(game, s.id)
    return `<figure class="shot" id="s-${s.id}"><a class="pic" href="/captures/${g}/${s.id}.webp" target="_blank" rel="noopener"><img loading="lazy" width="844" height="390" src="/captures/${g}/${s.id}.webp" data-id="${s.id}" alt="${esc(s.name)}" onerror="this.closest('figure').classList.add('missing')"></a><p class="nopic">No picture on this machine. Capture this screen with a current local Atlas route.</p><figcaption><div class="sh"><span class="num">${i + 1}</span><strong>${esc(s.name)}</strong>${f ? `<a href="#f-${f.id}">${gradeCell(true, f.grade)}</a>` : ''}<span class="look ${kind}">${LOOKS[kind]}</span>${s.note === 'prepared' ? '<span class="look prep">Prepared save</span>' : ''}</div><p>${esc(note)}</p><small>${esc(facts(s))}</small></figcaption></figure>`
  }
  const screens = html
    ? `<div class="bar" role="group" aria-label="Phone size"><button type="button" class="on" data-size="">iPhone, 844 × 390</button><button type="button" data-size=".small">Smaller phone, 667 × 375</button></div>\n\n<div class="shots">${run.screens.map(card).join('')}</div>\n\n<script>document.querySelectorAll('.bar button').forEach((b) => b.addEventListener('click', () => { document.querySelectorAll('.bar button').forEach((x) => x.classList.toggle('on', x === b)); document.querySelectorAll('.shot img').forEach((i) => { const src = '/captures/${g}/' + i.dataset.id + b.dataset.size + '.webp'; i.src = src; i.closest('a').href = src }); document.querySelector('.shots').classList.toggle('small', !!b.dataset.size) }))</script>`
    : table(['', 'Screen', 'Grade', 'Looks like', 'What we saw'], run.screens.map((s, i) => { const [kind, note] = game.screens[s.id] ?? ['web', '']; return [String(i + 1), s.name + (s.note === 'prepared' ? ' (prepared save)' : ''), String(featureOf(game, s.id)?.grade ?? '–'), LOOKS[kind], note] }))
  const tally = GRADES.map((_, i) => game.features.filter((f) => f.grade === i).length)
  const big = game.features.filter((f) => f.gap === 3)
  return `# ${game.title} · ${game.edition}

> ${game.verdict}

## At a glance

${table(['Grade', ...GRADES.map((x, i) => `${i} · ${x}`)], [['Features', ...tally.map(String)]])}

${table(['What', 'Measured'], [
    ['Screens walked', `${run.screens.length} in ${run.seconds} seconds, from the title${run.failed.length ? `; ${run.failed.length} not reached` : '; none missed'}`],
    ['How they look', `${n.web} web form, ${n.mixed} halfway, ${n.game} game screen`],
    ['Taller than the phone', `${run.screens.filter((s) => s.pages > 1.05).length} of ${run.screens.length}`],
    ['No picture at all', `${run.screens.filter((s) => !s.pictures && !s.stage).length} of ${run.screens.length}`],
    ['Title, first load', `${(run.load.title / 1000).toFixed(1)} seconds, on the developer server. The live site will differ`],
    ['After closing the app', run.checks.map((c) => `${c.what.replace(/^After closing the app, /, '').replace(/^./, (x) => x.toUpperCase())}: ${c.ok ? 'yes' : '**no**'}`).join('. ') || 'Not checked'],
    ['Failed requests', `${run.screens.reduce((t, s) => t + s.trouble.filter((x) => x.kind === 'request').length, 0)}`],
    ['Errors in the game', `${run.screens.reduce((t, s) => t + s.trouble.filter((x) => x.kind !== 'request').length, 0)}`],
    ['Build', `\`${run.commit}\`, ${day(run)}`]])}
${game.prepared ? `\n**A prepared save.** ${game.prepared}\n` : ''}
## The first ten minutes

${table(['By minute', 'There?', 'What happens'], game.minutes.map(([m, ok, what]) => [String(m), ok ? '**Yes**' : 'No', what]))}

## The biggest gaps here

${big.map((f) => `- **${f.name}.** ${f.missing}`).join('\n')}

## Every screen, in the order you meet them

${html ? 'Press a picture to open it. The number is the grade of the feature it belongs to.' : 'The pictures are on the owner\'s Mac, in the `atlas` launch configuration.'}

${screens}

## Every feature

${Object.entries(AREAS).map(([area, label]) => {
    const rows = game.features.filter((f) => f.area === area)
    if (!rows.length) return ''
    return `### ${label}\n\n${table(['Feature', 'Grade', 'Gap', 'It should be', 'What is there', 'What is missing', 'Evidence'], rows.map((f) => [html ? `<span id="f-${f.id}">${esc(f.name)}</span>` : f.name, html ? `${gradeCell(true, f.grade)} ${GRADES[f.grade]}` : `${f.grade} · ${GRADES[f.grade]}`, SIZES[f.gap], f.should, f.now, f.missing, proof(f)]))}`
  }).filter(Boolean).join('\n\n')}
`
}

export function olderPage(data) {
  return `# Older editions · what to carry over

> Each game replaced an older one, whose code is still in its repo. The new editions left out most of what made those feel
> like games. This list comes from reading the code. Nothing here was run, so play a feature before building on it.

## The short answer

- **Quest loses the most:** animated fights, a deep battle engine, dungeons and towns to walk, classes, a smith.
- **The Farm loses its farm:** fields, animals, cooking, festivals, and rooms to walk into.
- **Cyberpunk keeps its battle screen,** and leaves behind the drawn ship, the ship-battle sequences and the cabins.
- **None of them has sound.**

${GAMES.map((g) => { const x = data.games[g]; return `## ${x.title} · ${x.older_name}\n\n${table(['', 'Worth having', 'What the player gets', 'Who could use it', 'Where the code is'], x.older.map((o, i) => [String(i + 1), `**${o.name}**`, o.what, o.for, o.where.map((p) => `\`${p}\``).join(', ') + (o.test ? `. Test: \`${o.test}\`` : '. No test found')]))}` }).join('\n\n')}
`
}

const CSS = `
/* The atlas */
.g { display: inline-block; min-width: 24px; text-align: center; padding: 1px 7px; border-radius: 7px; font-weight: 800; font-size: 13px; color: #1e2230; }
.g0 { background: #fff; box-shadow: inset 0 0 0 1.5px #c3c8d6; } .g1 { background: #e4e9f8; } .g2 { background: #c3cff2; } .g3 { background: #97abe8; } .g4 { background: #4560bb; color: #fff; } .g5 { background: #22357c; color: #fff; }
.g.none { color: #8a90a2; font-weight: 400; }
td a:hover .g, .sh a:hover .g { outline: 2px solid #1e2230; } td a { text-decoration: none; }
[id^="f-"], [id^="s-"] { scroll-margin-top: 120px; } :target { outline: 3px solid #f2b53a; outline-offset: 4px; border-radius: 6px; }
.bar { display: flex; gap: 6px; margin: 14px 0; } .bar button { font: inherit; font-size: 13.5px; padding: 6px 14px; border-radius: 99px; border: 1px solid var(--line); background: var(--card); color: var(--ink); cursor: pointer; }
.bar button.on { background: var(--night); color: #fff; border-color: var(--night); }
.shots { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 460px), 1fr)); gap: 20px; }
.shot { margin: 0; background: var(--card); border-radius: 14px; overflow: hidden; box-shadow: 0 2px 14px rgba(30,34,48,.08); }
.shot img { display: block; width: 100%; height: auto; aspect-ratio: 844 / 390; object-fit: contain; background: #0f1620; } .shots.small img { aspect-ratio: 667 / 375; }
.nopic { display: none; margin: 0; padding: 26px 18px; background: #eef0f5; color: var(--muted); font-size: 13.5px; } .missing .pic { display: none; } .missing .nopic { display: block; }
.shot figcaption { padding: 12px 16px 14px; } .sh { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; } .num { color: var(--muted); font-size: 13px; min-width: 1.3em; }
.shot p { margin: 6px 0 6px; font-size: 14px; } .shot small { color: var(--muted); font-size: 12.5px; }
.look { font-size: 12px; font-weight: 700; padding: 1px 9px; border-radius: 99px; border: 1.5px solid #b9bfce; color: #3a4053; } .look.game { background: #1e2230; border-color: #1e2230; color: #fff; } .look.mixed { background: #e3e6ee; } .look.prep { border-style: dashed; }
`

/** Every built file: its path under docs/atlas → its text. */
export function outputs(data = load()) {
  const out = new Map(), pages = new Map([['README', 'index'], ...GAMES.map((g) => [g, g]), ['older', 'older']])
  const make = { README: (html) => indexPage(data, html), older: () => olderPage(data), ...Object.fromEntries(GAMES.map((g) => [g, (html) => gamePage(data, g, html)])) }
  for (const [source, name] of pages) {
    const built = '<!-- Built by tools/atlas/build.mjs from the JSON in this folder. Edit that, then rebuild. -->\n\n'
    out.set(`${source}.md`, built + make[source](false))
    out.set(`site/${name}.html`, page({ name, label: NAV.find(([n]) => n === name)[1], md: make[source](true), nav: NAV, pages, base: '../', brand: 'Uma Atlas', sub: 'what each game really has', home: 'index.html', css: 'atlas.css', source: `uma-platform/docs/atlas/${source === 'README' ? 'gaps' : source === 'older' ? '*' : source}.json`, note: 'private repo: never a public URL' }))
  }
  out.set('site/atlas.css', readFileSync(join(root, 'docs/canon/canon.css'), 'utf8').replace(/\r\n/g, '\n') + CSS)
  return out
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  mkdirSync(join(dir, 'site'), { recursive: true })
  const out = outputs()
  for (const [name, text] of out) writeFileSync(join(dir, name), text)
  console.log(`built ${out.size} files in docs/atlas`)
}
