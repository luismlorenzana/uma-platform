// The grader. Builds the atlas's pages from its registers (docs/atlas/*.json) and its last runs (docs/atlas/runs/*.json).
//   node tools/atlas/build.mjs
// A game has a page once it has a register, docs/atlas/<game>.json. `problems` holds every grade to its evidence.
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
const TITLES = { farm: 'Uma Farm', quest: 'Uma Quest', cyberpunk: 'Uma Cyberpunk' }
/** The roadmap's first ten minutes: by which minute, the player has what. */
export const MINUTES = [[2, 'Played a full-screen scene with a face, a place and a choice that got its own answer'], [5, "Won a fight they could have lost, against a foe they can see, using the game's own trick"], [8, 'Met a Heroine and seen her page'], [10, 'Never met a word nobody explained'], [20, 'Finished her chapter, with the calendar open and something to do with her today']]

const read = (path, none) => existsSync(join(dir, path)) ? JSON.parse(readFileSync(join(dir, path), 'utf8')) : none
/** The registers there are: `games` holds only the games that have one. */
export const load = () => ({
  gaps: read('gaps.json', { gaps: [] }),
  games: Object.fromEntries(GAMES.map((g) => [g, read(`${g}.json`)]).filter(([, register]) => register)
    .map(([g, register]) => [g, { ...register, run: read(`runs/${g}.json`, { screens: [], checks: [], failed: [], load: {} }) }])),
})
const graded = ({ games }) => GAMES.filter((g) => games[g])

/** What's wrong with the registers: a grade without its evidence, a screen without a verdict, a gap that points nowhere. */
export function problems(data) {
  const bad = [], known = new Set()
  for (const g of graded(data)) {
    const { features, screens, run } = data.games[g], walked = new Set(run.screens.map((s) => s.id)), seen = new Set()
    const say = (f, what) => bad.push(`${g} ${f.id}: ${what}`)
    for (const f of features) {
      known.add(f.id)
      if (seen.has(f.id)) say(f, 'two features share this id')
      seen.add(f.id)
      if (!AREAS[f.area]) say(f, `unknown area ${f.area}`)
      if (!(Number.isInteger(f.grade) && f.grade >= 0 && f.grade <= 5 && f.gap >= 0 && f.gap <= 3)) say(f, 'grade or gap out of range')
      for (const id of f.screens) if (!walked.has(id)) say(f, `no run has reached "${id}"`)
      if (f.grade === 1 && !f.test && !f.screens.length) say(f, 'grade 1 needs a test that passes')
      if (f.grade >= 2 && !f.screens.length) say(f, `grade ${f.grade} needs a screen`)
      if (f.grade >= 4 && !f.count) say(f, `grade ${f.grade} needs a count`)
    }
    for (const id of walked) if (!screens[id]) bad.push(`${g}: the screen "${id}" has no verdict`)
    for (const id of Object.keys(screens)) if (!walked.has(id)) bad.push(`${g}: a verdict on "${id}", which no run reached`)
  }
  for (const gap of data.gaps.gaps) for (const id of gap.features) if (!known.has(id)) bad.push(`the gap "${gap.title}" points at ${id}, which isn't a feature`)
  return bad
}

const cell = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ')
const table = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.map(cell).join(' | ')} |`)].join('\n')
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const cls = (g) => (g === 'cyberpunk' ? 'cyber' : g)
const day = (run) => run.at ? Number(run.at.slice(8, 10)) + ' ' + ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][Number(run.at.slice(5, 7)) - 1] + ' ' + run.at.slice(0, 4) : ''
const looks = (g) => Object.values(g.screens).reduce((n, [kind]) => ({ ...n, [kind]: (n[kind] ?? 0) + 1 }), { web: 0, mixed: 0, game: 0 })
const featureOf = (g, id) => g.features.find((f) => f.screens.includes(id))
const gradeCell = (html, n) => n === undefined ? (html ? '<span class="g none">–</span>' : '–') : html ? `<span class="g g${n}" title="${GRADES[n]}">${n}</span>` : `**${n}**`

/** The graded games side by side: every feature id any of them has, with its grade. */
export function grid(data, html) {
  const ids = [], { games } = data, all = graded(data)
  for (const g of all) for (const f of games[g].features) if (!ids.some((x) => x.id === f.id)) ids.push(f)
  const NAME = { title: 'Title and start', chapters: 'The story chapters', opening: 'The opening', 'her-opening': 'Her opening', hub: 'The hub', places: 'Places and people in them', road: 'Travel', calendar: 'The calendar', 'battle-rules': 'Battle rules', married: 'After the ending', 'bar-perks': 'The romance bar and perks' }
  const rows = Object.keys(AREAS).flatMap((area) => ids.filter((f) => f.area === area).map((f) => [AREAS[area], (NAME[f.id] ?? f.name), ...all.map((g) => {
    const own = games[g].features.find((x) => x.id === f.id)
    return own && html ? `<a href="${g}.html#f-${own.id}">${gradeCell(true, own.grade)}</a>` : gradeCell(html, own?.grade) })]))
  return table(['Area', 'Feature', ...all.map((g) => TITLES[g])], rows)
}

const intro = (data) => {
  const count = graded(data).map((g) => looks(data.games[g])), all = count.reduce((n, c) => n + c.web + c.mixed + c.game, 0), web = count.reduce((n, c) => n + c.web, 0), game = count.reduce((n, c) => n + c.game, 0)
  return `${web} of the ${all} screens look like a web form, and ${game} look like a game.`
}

export function indexPage(data, html) {
  const { gaps, games } = data, all = graded(data)
  const link = (g) => `[${TITLES[g]}](${g}.md)`
  const which = (s) => s === 'all' ? 'All three' : s.split(', ').map((g) => TITLES[g].replace('Uma ', '')).join(', ')
  const roadmap = `${html ? 'https://github.com/luismlorenzana/uma-platform/blob/main/docs' : '..'}/ecosystem/roadmap.md`
  const status = all.length
    ? `**Status: ${all.map((g) => `${TITLES[g]}, ${day(games[g].run) || 'not run yet'}`).join('; ')}.** Taken from playing each game at phone size, from the title, with a new save.`
    : '**Status: no game is graded yet.** Each game gets its register and its first run once it can be played from its title.'
  const sections = all.length ? `
## Every feature, side by side

${all.length ? intro(data) : ''}

${grid(data, html)}

## The first ten minutes, game by game

${table(['By minute', 'The player has', ...all.map((g) => TITLES[g])], MINUTES.map(([n, what]) => [String(n), what, ...all.map((g) => { const own = games[g].minutes.find(([m]) => m === n); return own ? (own[1] ? '**Yes.** ' : '**No.** ') + own[2] : '–' })]))}

## Each game

${table(['Game', 'In one line', 'Screens', 'Web form', 'Halfway', 'Game screen'], all.map((g) => { const n = looks(games[g]); return [link(g), games[g].verdict, String(n.web + n.mixed + n.game), String(n.web), String(n.mixed), String(n.game)] }))}
${gaps.gaps.length ? `
## The ranked gaps

Ranked by how soon a player meets it, how much it hurts, and how many games share it.

${table(['', 'Gap', 'Games', 'What it is like now', 'Done when', 'Whose'], gaps.gaps.map((g, i) => [String(i + 1), `**${g.title}**`, which(g.games), g.now, g.done, g.who]))}
` : ''}` : ''
  return `# The atlas · what each game really has

> ${status} A grade of 2 or more is seen in play; 0 and 1 come from the code and its tests. None comes from a plan or a
> pull request. Pictures come from the machine that made the run and are never in git: open the launch configuration
> \`atlas\`, at http://127.0.0.1:4402.

## The grades

${table(['Grade', 'Means', 'Needs'], GRADES.map((g, n) => [html ? `<span class="g g${n}">${n}</span> ${g}` : `**${n}** · ${g}`, ['Nothing in the code, or nothing a player can reach', 'The logic exists', 'A player can reach it from the title', 'It works from start to finish and survives a reload', 'Every Heroine, place or foe it should cover', 'Feels like a finished game'][n], ['Nothing', 'A test that passes', 'A capture, and the steps to get there', 'A recorded run', 'The count, against the canon', "The owner's yes"][n]]))}

A grade says how complete a thing is, not how good it looks. A battle can be 3, playable, and still be cards on a page. A
game launches when it meets [the bar](${roadmap}#the-bar-for-launch).

## The first ten minutes

Every game is held to [this](${roadmap}#the-first-ten-minutes), from the title, with a new save:

${table(['By minute', 'The player has'], MINUTES.map(([n, what]) => [String(n), what]))}
${sections}
## Running it

${table(['Want', 'Run in uma-platform'], [['Capture a walkthrough at phone size', '`node tools/atlas/capture.mjs farm --walk ./route.mjs`'], ['Play one by hand from the terminal', '`node tools/atlas/play.mjs open farm`'], ['Rebuild these pages', '`node tools/atlas/build.mjs`'], ['Read them with pictures', '`node tools/atlas/serve.mjs`, or the launch configuration `atlas`']])}

The local module exports a \`walk\` function that receives the page controls and capture helpers.

A run uses its own ports (6101 to 6123), save and browser profile, and changes no game. It records what broke in
\`docs/atlas/runs/\`. The grades and notes are written by hand in \`docs/atlas/<game>.json\`: a run shows whether they still
hold, and the tests refuse a grade without its evidence.
`
}

export function gamePage(data, g, html) {
  const game = { title: TITLES[g], ...data.games[g] }, { run } = game, n = looks(game)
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
  return `# ${game.title}

> ${game.verdict}

## At a glance

${table(['Grade', ...GRADES.map((x, i) => `${i} · ${x}`)], [['Features', ...tally.map(String)]])}

${table(['What', 'Measured'], [
    ['Screens walked', `${run.screens.length} in ${run.seconds} seconds, from the title${run.failed.length ? `; ${run.failed.length} not reached` : '; none missed'}`],
    ['How they look', `${n.web} web form, ${n.mixed} halfway, ${n.game} game screen`],
    ['Taller than the phone', `${run.screens.filter((s) => s.pages > 1.05).length} of ${run.screens.length}`],
    ['No picture at all', `${run.screens.filter((s) => !s.pictures && !s.stage).length} of ${run.screens.length}`],
    ['Title, first load', `${(run.load.title / 1000).toFixed(1)} seconds, on the developer server. A deployed site will differ`],
    ['After closing the app', run.checks.map((c) => `${c.what.replace(/^After closing the app, /, '').replace(/^./, (x) => x.toUpperCase())}: ${c.ok ? 'yes' : '**no**'}`).join('. ') || 'Not checked'],
    ['Failed requests', `${run.screens.reduce((t, s) => t + s.trouble.filter((x) => x.kind === 'request').length, 0)}`],
    ['Errors in the game', `${run.screens.reduce((t, s) => t + s.trouble.filter((x) => x.kind !== 'request').length, 0)}`],
    ['Build', `\`${run.commit}\`, ${day(run)}`]])}
${game.prepared ? `\n**A prepared save.** ${game.prepared}\n` : ''}
## The first ten minutes

${table(['By minute', 'There?', 'What happens'], game.minutes.map(([m, ok, what]) => [String(m), ok ? '**Yes**' : 'No', what]))}

## The biggest gaps here

${big.map((f) => `- **${f.name}.** ${f.missing}`).join('\n') || 'None.'}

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
  const all = graded(data), nav = [['index', 'The atlas'], ...all.map((g) => [g, TITLES[g]])]
  const out = new Map(), pages = new Map([['README', 'index'], ...all.map((g) => [g, g])])
  for (const [source, name] of pages) {
    const make = (html) => source === 'README' ? indexPage(data, html) : gamePage(data, source, html)
    out.set(`${source}.md`, '<!-- Built by tools/atlas/build.mjs from the JSON in this folder. Edit that, then rebuild. -->\n\n' + make(false))
    out.set(`site/${name}.html`, page({ name, label: nav.find(([n]) => n === name)[1], md: make(true), nav, pages, base: '../', brand: 'Uma Atlas', sub: 'what each game really has', home: 'index.html', css: 'atlas.css', source: source === 'README' ? 'uma-platform/tools/atlas/build.mjs' : `uma-platform/docs/atlas/${source}.json`, note: 'captures stay on the machine that made them' }))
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
