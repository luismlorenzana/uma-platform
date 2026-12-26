// The grader. Works out each route's grade from the game's last run, and builds the atlas's pages.
//   node tools/atlas/build.mjs
// docs/atlas/routes.json is the one list of routes. docs/atlas/runs/<game>.json is what `run.mjs` saw. A game's own file,
// docs/atlas/<game>.json, holds only what a run can't know: which test proves the rules, and the owner's yes.
// The Markdown in docs/atlas reads well on its own. The HTML in docs/atlas/site is the same with each screen's picture, which only
// exists on the machine that made it. Never edit a built file.
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { page } from '../../scripts/docs/render.mjs'

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
export const dir = join(root, 'docs/atlas')
/** The three games, and the skeleton they all start from: what a game has before its own work. */
export const TITLES = { farm: 'Uma Farm', quest: 'Uma Quest', cyberpunk: 'Uma Cyberpunk', skeleton: 'The skeleton' }
export const GRADES = [
  ['Missing', 'Nothing a player can reach, and no rule that’s tested'],
  ['Rules', 'The logic is there: the test that’s named passes'],
  ['On screen', 'The run got there from the title'],
  ['Playable', 'The run did what it’s for, and it was all still there once the app had been closed'],
  ['Full', 'It covers every Heroine, place or foe it should'],
  ['Polished', 'The owner says so'],
]
/** The roadmap's first ten minutes, as the playthrough in uma-kit measures them. */
export const MINUTES = [
  ['scene', 2, 'A full-screen scene with a face, a place and a choice that’s answered'],
  ['fight', 5, 'A fight won that could have been lost'],
  ['her', 8, 'A Heroine met, and her page seen'],
  ['calendar', 20, 'The calendar open, and something to do with her today'],
]
const minute = (id) => MINUTES.find(([m]) => m === id)[2]

const read = (path, none) => (existsSync(join(dir, path)) ? JSON.parse(readFileSync(join(dir, path), 'utf8')) : none)
export const load = () => ({
  ...read('routes.json'),
  games: Object.fromEntries(Object.keys(TITLES).map((g) => [g, { ...read(`${g}.json`, {}), run: read(`runs/${g}.json`) }])),
})
const ranOf = (data) => Object.keys(TITLES).filter((g) => data.games[g]?.run)

/** How much of what it should cover is there, or nothing when there's nothing to count. */
export function covered({ canon }, route, run) {
  if (!route.count || !run) return undefined
  const { of, by, what } = route.count, need = canon[of] ?? run.counts?.[of] ?? 0
  const have = by === 'run' ? run.routes.find(({ id }) => id === route.id)?.have : run.counts?.[what]
  return { have: have ?? 0, need, of, standIns: (by === 'pack' && run.counts?.standIns?.[what]) || 0 }
}
/** The grade, and what keeps it from the next one. It comes from the run and nothing else, except the owner's yes. */
export function grade(data, route, { run, owner } = {}) {
  const at = run?.routes.find(({ id }) => id === route.id), test = run?.tests?.[route.id], count = covered(data, route, run)
  if (!at) return test?.passed ? { grade: 1, next: 'No screen reaches it yet' } : { grade: 0, next: test ? 'Its test fails' : 'Nothing yet' }
  if (!at.did) return { grade: 2, next: 'The run got there and didn’t play it through' }
  if (!at.kept) return { grade: 2, next: at.kept === false ? 'It isn’t the same once the app has been closed' : 'Nothing looked at it again after the app was closed' }
  if (count && !(count.need > 0 && count.have >= count.need)) return { grade: 3, next: `${count.have} of ${count.need || 'an unknown number of'} ${count.of}${count.standIns ? `, with a stand-in for ${count.standIns}` : ''}` }
  if (owner?.[route.id]) return { grade: 5, next: '' }
  return { grade: count ? 4 : 3, next: 'The owner’s yes' }
}
export const graded = (data, g) => data.routes.map((route) => ({ ...route, ...grade(data, route, data.games[g]) }))
/** Why this game can't launch yet, as far as a run can say. */
export const before = (data, g) => [
  ...data.games[g].run.bars.flatMap((b) => (b.minute === undefined ? [[`By minute ${b.by}: ${minute(b.id)}`, 'It never came', b.notYet]] : b.minute > b.by ? [[`By minute ${b.by}: ${minute(b.id)}`, `It came at minute ${b.minute}`]] : [])),
  ...graded(data, g).filter((r) => r.grade < 3).map((r) => [r.name, r.next, r.packets?.[g]]),
]

/** What's wrong with the atlas's own files. A run is public, so it holds ids and numbers, never a word off a screen. */
export function problems(data) {
  const bad = [], ids = new Set(data.routes.map(({ id }) => id))
  if (ids.size !== data.routes.length) bad.push('two routes share an id')
  for (const route of data.routes) {
    if (!data.areas[route.area]) bad.push(`${route.id}: there's no area "${route.area}"`)
    for (const [game, packet] of Object.entries(route.packets ?? {})) if (!TITLES[game] || !/^uma-[a-z]+#\d+$/.test(packet)) bad.push(`${route.id}: "${packet}" isn't a packet of a game`)
  }
  for (const [g, { run, tests = {}, owner = {} }] of Object.entries(data.games)) {
    for (const id of new Set([...Object.keys(tests), ...Object.keys(owner), ...(run?.routes ?? []).map((r) => r.id)])) if (!ids.has(id)) bad.push(`${g}: there's no route "${id}"`)
    for (const [id, on] of Object.entries(owner)) {
      if (!/^\d{4}-\d\d-\d\d$/.test(on)) bad.push(`${g} ${id}: the owner's yes needs its day`)
      if (ids.has(id) && grade(data, data.routes.find((r) => r.id === id), { run }).next !== 'The owner’s yes') bad.push(`${g} ${id}: the owner's yes comes last, once it's full`)
    }
    for (const fault of run?.faults ?? []) if (/[“”"·]|On the screen|https?:/.test(fault) || fault.length > 160) bad.push(`${g}: a fault quotes the screen`)
  }
  return bad
}

const cell = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ')
const table = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.map(cell).join(' | ')} |`)].join('\n')
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
const day = (run) => `${Number(run.at.slice(8, 10))} ${MONTHS[Number(run.at.slice(5, 7)) - 1]} ${run.at.slice(0, 4)}`
const mark = (html, n) => (html ? `<span class="g g${n}" title="${GRADES[n][0]}">${n}</span>` : `**${n}**`)
const packet = (id) => (id ? `[${id.replace('luismlorenzana/', '')}](https://github.com/luismlorenzana/${id.replace('luismlorenzana/', '').replace('#', '/issues/')})` : '')
const PACKS = { invented: 'the invented scene', real: 'its real packs' }
const GITHUB = 'https://github.com/luismlorenzana/uma-platform/blob/main'
const when = (b) => (b.minute === undefined ? `Not yet${b.notYet ? `: ${packet(b.notYet)}` : ''}` : b.minute > b.by ? `**Late:** minute ${b.minute}` : `Minute ${b.minute}`)

export function indexPage(data, html) {
  const ran = ranOf(data), waiting = ['farm', 'quest', 'cyberpunk'].filter((g) => !ran.includes(g)), rows = Object.fromEntries(ran.map((g) => [g, graded(data, g)]))
  const docs = html ? `${GITHUB}/docs` : '..', repo = html ? GITHUB : '../..'
  return `# The atlas · what each game really has

> **${ran.length ? `Last runs: ${ran.map((g) => `${TITLES[g]}, ${day(data.games[g].run)}, with ${PACKS[data.games[g].run.packs]}`).join('; ')}.` : 'Nothing has been run yet.'}** Every
> grade is worked out from a run: the game's own playthrough, from its title with a new save, at a phone's size. None comes from
> a plan or a pull request.
${waiting.length ? `\n**Not run yet:** ${waiting.map((g) => TITLES[g]).join(', ')}. A game can be run once it has \`apps/web/scripts/check-play.mjs\`, which comes with [the skeleton](${repo}/templates/game/README.md).\n` : ''}
## The grades

${table(['Grade', 'Means', 'Needs'], GRADES.map(([name, needs], n) => [mark(html, n), name, needs]))}

Where there's nothing to count, such as Settings, 3 is as far as a run can say. A story counts once it's hers and accepted: a
stand-in is named beside it and never counted. A game launches when it meets [the bar](${docs}/ecosystem/roadmap.md#the-bar-for-launch).
${ran.length ? `
## Every route, side by side

${table(['', 'Route', ...ran.map((g) => TITLES[g])], data.routes.map((route, i) => [data.routes[i - 1]?.area === route.area ? '' : `**${data.areas[route.area]}**`, route.name, ...ran.map((g) => (html ? `<a href="${g}.html#r-${route.id}">${mark(true, rows[g][i].grade)}</a>` : mark(false, rows[g][i].grade)))]))}

## The first ten minutes

Every game is held to [this](${docs}/ecosystem/roadmap.md#the-first-ten-minutes), from the title, with a new save. The minutes are a
person's: every word once at 200 a minute, and a moment for each press. Where the game itself takes longer, its time counts.

${table(['By minute', 'The player has', ...ran.map((g) => TITLES[g])], MINUTES.map(([id, by, what]) => [String(by), what, ...ran.map((g) => when(data.games[g].run.bars.find((b) => b.id === id)))]))}

The fifth, that nobody ever meets a word that wasn't explained, is the words check's in each game's \`lint\` ([the rules](${docs}/ux.md)).

## Each game

${table(['Game', 'Routes at 3 or more', 'Words in the run', 'A person’s minutes', 'Between it and launch'], ran.map((g) => [`[${TITLES[g]}](${g}.md)`, `${rows[g].filter((r) => r.grade >= 3).length} of ${rows[g].length}`, data.games[g].run.words, data.games[g].run.minutes, g === 'skeleton' ? 'It isn’t a game' : `${before(data, g).length} things`]))}
` : ''}
## Running it

${table(['Want', 'Run in uma-platform'], [
    ['Play a game and grade it', '`node tools/atlas/run.mjs farm`, with its repo beside this one'],
    ['The same, with its real packs', '`pnpm pack:build farm --out .cache/packs/farm`, then add `--packs tools/packs/.cache/packs/farm`'],
    ['Grade the skeleton', `Apply [the template](${repo}/templates/game/README.md) to an empty folder and install it, then \`node tools/atlas/run.mjs skeleton --in <folder>\``],
    ['Rebuild these pages', '`node tools/atlas/build.mjs`'],
    ['See them with each screen’s picture', 'The launch configuration `atlas`, at http://127.0.0.1:4402. Pictures stay on the machine that made the run'],
  ])}

The run is the game's own \`check-play.mjs\`, the one its CI runs on every pull request, so the two can't disagree. A game adds its
screens there: \`page.at('hub')\` when it gets to one, and \`page.did('hub')\` once it did what the screen's for. The routes are in
\`docs/atlas/routes.json\`. A game's own file here, \`docs/atlas/<game>.json\`, holds what a run can't know: the test that proves a
route's rules (\`{ "tests": { "fight": { "in": "packages/rules", "file": "battle/battle.test.ts" } } }\`), and the owner's yes
(\`{ "owner": { "title": "2027-01-31" } }\`).
`
}

export function gamePage(data, g, html) {
  const { run } = data.games[g], all = graded(data, g), seen = new Map(run.routes.map((r) => [r.id, r])), left = g === 'skeleton' ? [] : before(data, g), docs = html ? `${GITHUB}/docs` : '..'
  const facts = (r) => `Minute ${r.minute}, ${r.controls} things to press, ${r.words} words, ${r.painted}% picture`
  const shot = (r) => `<figure class="shot"><a class="pic" href="/captures/${g}/${r.id}.webp" target="_blank" rel="noopener"><img loading="lazy" width="844" height="390" src="/captures/${g}/${r.id}.webp" alt="${r.name}"></a><p class="nopic">The picture is on the machine that made this run.</p><figcaption><div class="sh">${mark(true, r.grade)}<b>${r.name}</b></div><small>${facts(seen.get(r.id))}</small></figcaption></figure>`
  return `# ${TITLES[g]}

> ${g === 'skeleton' ? 'What a new game has before any work of its own: the title, the scene, her page and the days. The rest is each game’s to build.' : `${all.filter((r) => r.grade >= 3).length} of its ${all.length} routes can be played.`} Run on ${day(run)}, with ${PACKS[run.packs]}.

## At a glance

${table(['Grade', ...GRADES.map(([name], n) => `${n} · ${name}`)], [['Routes', ...GRADES.map((_, n) => String(all.filter((r) => r.grade === n).length))]])}

## The first ten minutes

${table(['By minute', 'The player has', 'In this run'], run.bars.map((b) => [String(b.by), minute(b.id), when(b)]))}
${run.faults.length ? `\n**What the run found wrong**\n\n${run.faults.map((f) => `- ${f}`).join('\n')}\n` : ''}${html ? `
## The screens, in the order the run met them

<div class="shots">
${run.routes.map((r) => shot(all.find((x) => x.id === r.id))).join('\n')}
</div>
` : ''}
## Every route

${Object.entries(data.areas).map(([area, name]) => `### ${name}\n\n${table(['Route', 'Grade', 'It should be', 'What’s next', 'Comes with', 'In the run'], all.filter((r) => r.area === area).map((r) => [html ? `<span id="r-${r.id}">${r.name}</span>` : r.name, mark(html, r.grade), r.should, r.next, packet(r.packets?.[g]), seen.has(r.id) ? facts(seen.get(r.id)) : '']))}`).join('\n\n')}
${g === 'skeleton' ? '' : `
## Between it and launch

${left.length ? table(['What', 'Now', 'Comes with'], left.map(([what, now, who]) => [what, now, packet(who)])) : `Nothing that a run can see. The rest of [the bar](${docs}/ecosystem/roadmap.md#the-bar-for-launch) is the owner’s.`}
`}`
}

const CSS = `
/* The atlas */
.g { display: inline-block; min-width: 24px; text-align: center; padding: 1px 7px; border-radius: 7px; font-weight: 800; font-size: 13px; color: #1e2230; }
.g0 { background: #fff; box-shadow: inset 0 0 0 1.5px #c3c8d6; } .g1 { background: #e4e9f8; } .g2 { background: #c3cff2; } .g3 { background: #97abe8; } .g4 { background: #4560bb; color: #fff; } .g5 { background: #1e2230; color: #ffd37a; }
td a:hover .g { outline: 2px solid #1e2230; } td a { text-decoration: none; }
[id^="r-"] { scroll-margin-top: 120px; } :target { outline: 3px solid #f2b53a; outline-offset: 4px; border-radius: 6px; }
.shots { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 460px), 1fr)); gap: 20px; }
.shot { margin: 0; background: var(--card); border-radius: 14px; overflow: hidden; box-shadow: 0 2px 14px rgba(30,34,48,.08); }
.shot img { display: block; width: 100%; height: auto; aspect-ratio: 844 / 390; object-fit: contain; background: #0f1620; }
.nopic { display: none; margin: 0; padding: 26px 18px; background: #eef0f5; color: var(--muted); font-size: 13.5px; } .missing .pic { display: none; } .missing .nopic { display: block; }
.shot figcaption { padding: 12px 16px 14px; } .sh { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; } .shot small { color: var(--muted); font-size: 12.5px; }
`
/** A picture that isn't on this machine gives way to a line that says so. */
const MISSING = '<script>for (const i of document.querySelectorAll(".shot img")) { const gone = () => i.closest(".shot").classList.add("missing"); i.addEventListener("error", gone); if (i.complete && !i.naturalWidth) gone() }</script>\n</body>'

/** Every built file: its path under docs/atlas → its text. */
export function outputs(data = load()) {
  const ran = ranOf(data), nav = [['index', 'The atlas'], ...ran.map((g) => [g, TITLES[g]])]
  const out = new Map(), pages = new Map([['README', 'index'], ...ran.map((g) => [g, g])])
  for (const [source, name] of pages) {
    const make = (html) => (source === 'README' ? indexPage(data, html) : gamePage(data, source, html))
    out.set(`${source}.md`, `<!-- Built by tools/atlas/build.mjs from the JSON in this folder. Edit that, then rebuild. -->\n\n${make(false)}`)
    out.set(`site/${name}.html`, page({ name, label: nav.find(([n]) => n === name)[1], md: make(true), nav, pages, base: '../', brand: 'Uma Atlas', sub: 'what each game really has', home: 'index.html', css: 'atlas.css', source: 'uma-platform/tools/atlas/build.mjs', note: 'captures stay on the machine that made them' }).replace('</body>', () => MISSING))
  }
  out.set('site/atlas.css', readFileSync(join(root, 'docs/canon/canon.css'), 'utf8').replace(/\r\n/g, '\n') + CSS)
  return out
}
export function write(data = load()) {
  const out = outputs(data)
  mkdirSync(join(dir, 'site'), { recursive: true })
  for (const [name, text] of out) writeFileSync(join(dir, name), text)
  return out.size
}
/** The built files that are there, so one that's no longer made is noticed. */
export const built = () => [...readdirSync(dir).filter((f) => f.endsWith('.md')), ...readdirSync(join(dir, 'site')).map((f) => `site/${f}`)]

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) console.log(`built ${write()} files in docs/atlas`)
