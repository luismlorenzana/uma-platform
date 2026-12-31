// Uma Design's bundle builder, on invented pages and issues only: no game's docs, canon or story enter this repo.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { absolutize, buildBundle, cells, checkChart, depthOf, exportsToPlay, keeps, latestMerge, lifeCharts, listItems, origin, packet, pillarsIn, pillarsOfIssue, readExport, readMechanics, readReview, readRoadmapReview, readScreens, readShelf, sections, seenIn, tables, tally } from './bundle.mjs'

const REVIEW = `# The four pillars, reviewed

> **Status: 2 January 2027.** An invented review.

## The short answer

| Pillar | The canon's direction | Its docs | What plays | The biggest gap |
|---|---|---|---|---|
| **The fight** | Duels at dawn | **Deep:** [the spec](rpg/definition.md), with numbers | All of it | The same duel twice |
| **The bigger mode** | A parade | Precise but half: [the parade](parade.md#route) | The parade | No floats |
| **Bonds** | Tea | Thin, by design | Tea for two | Tea fills like coffee |
| **The place you run** | A kiosk | **Thin:** a paragraph | A sign | Nothing to sell |

## The fight

**The gaps, ranked:**

1. **The same duel twice.** A fix.
2. **No dusk.** Written in [the spec](rpg/definition.md#dusk),
   and wrapped onto a second line.

## Does any pillar play like another game's?

| | Like the others? | Why not |
|---|---|---|
| **The fight** | No | Already its own |
| **Bonds** | **Yes** | Its own tea table |

## The packets, in order

| Order | Packet | Pillar | Size |
|---|---|---|---|
| 1 | [#11](https://github.com/luismlorenzana/uma-farm/issues/11): duels change | The fight | S |
| 2 | [#12](https://github.com/luismlorenzana/uma-farm/issues/12): a kiosk sells | Bonds, the place you run | M |
`

const ROADMAP = `# Roadmap

**What Cyberpunk's review found** (2 January), each pillar against its docs and its code:

| Pillar | Its docs | What plays | The biggest gaps |
|---|---|---|---|
| **The fight** | Deep: [the spec](../../x.md) | Nearly all | Finales win themselves |
| **Bonds** | Thin | Life's flow | Refills like the others |
`

const PLACE = `# The place you run: an invented shelf

> **Status: 2 January 2027.** Invented research.

## The short answer

- **Every place asks for something.**
- **Gathering feeds it,** each game its own way.

### Upkeep

| Pattern | What it is | Seen in |
|---|---|---|
| **Pack first** | One choice before each trip | Game One, Game Two's inn, Game Three: Part Four, until it was softened |

### Gathering

| Pattern | What it is | Seen in |
|---|---|---|
| **A plot** | Plant on the seasons | Game Five |

### How the three parts feed each other

| Cross-link | The loop | Seen in |
|---|---|---|
| **The meal** | Grow, cook, eat | Game Six |

## What goes wrong

| Pitfall | What happens | Seen in |
|---|---|---|
| **Two clocks** | Deadlines fight | Game Seven |

## The rules for all three games

1. **Every store has two uses.**
2. **Two or three stores,** never
   more.

### Quest: the road

| | |
|---|---|
| **Its stores** | Bread |
| **Gathering** | Fields |

### The Farm: the city

| | |
|---|---|
| **Its stores** | Power |
| **Gathering, the modern way** | A market, see [the roadmap](roadmap.md#x) |

## What the shared packages give

| Piece | What it does |
|---|---|
| **Stores** | The counts |
`

const issue = (number, title, state, body = '') => ({ number, title, state, body, closedAt: state === 'CLOSED' ? '2027-01-02T00:00:00Z' : null, url: `https://github.com/x/issues/${number}` })

test('markdown: sections skip fenced code, tables split on real pipes, lists join their wrapped lines', () => {
  const s = sections('intro\n# A\n```\n# not a heading\n```\n## B\ntext')
  assert.deepEqual(s.map((p) => [p.level, p.title]), [[0, ''], [1, 'A'], [2, 'B']])
  assert.deepEqual(cells('| a | `b|c` | d \\| e |'), ['a', '`b|c`', 'd | e'])
  const [t] = tables(['x', '| h1 | h2 |', '|---|---|', '| 1 | 2 |', '| 3 | 4 |', 'after'])
  assert.deepEqual([t.at, t.header, t.rows], [1, ['h1', 'h2'], [['1', '2'], ['3', '4']]])
  assert.deepEqual(listItems(['1. one', '   more', '2. two', '- bullet', 'para'], { ordered: true }), ['one more', 'two'])
})

test('pillars, depth and links are read from the words', () => {
  assert.deepEqual(pillarsIn('**Pillar:** the place you run, with bonds'), ['place', 'bonds'])
  assert.deepEqual(pillarsIn('The bigger mode, bonds'), ['bigger', 'bonds'])
  assert.deepEqual(pillarsIn('**The fight**'), ['fight'])
  assert.deepEqual([depthOf('**Deep:** x'), depthOf('Precise but small'), depthOf('Thin, by design'), depthOf('[The week](life.md)')], ['deep', 'precise', 'thin', null])
  assert.equal(absolutize('[a](b.md#c) [d](https://e.f/) [g](#h)', 'https://github.com/o/r/blob/main/docs/p.md'),
    '[a](https://github.com/o/r/blob/main/docs/b.md#c) [d](https://e.f/) [g](https://github.com/o/r/blob/main/docs/p.md#h)')
  assert.deepEqual(pillarsOfIssue('> intro\n\n**Pillar:** the bigger mode. **Goal.** The fight shows.'), ['bigger'])
  assert.deepEqual(pillarsOfIssue('No marker here about the fight.'), [])
})

test('a game review gives four cells, each pillar’s ranked gaps, how it differs, and where each packet goes', () => {
  const r = readReview(REVIEW, { repo: 'luismlorenzana/uma-farm' })
  assert.deepEqual(r.source, { title: 'The four pillars, reviewed', url: 'https://github.com/luismlorenzana/uma-farm/blob/main/docs/pillars.md', date: '2 January 2027' })
  assert.deepEqual(Object.keys(r.cells).sort(), ['bigger', 'bonds', 'fight', 'place'])
  assert.equal(r.cells.fight.depth, 'deep')
  assert.equal(r.cells.bigger.depth, 'precise')
  assert.equal(r.cells.place.depth, 'thin')
  assert.equal(r.cells.fight.canon, 'Duels at dawn')
  assert.match(r.cells.fight.docs, /\(https:\/\/github\.com\/luismlorenzana\/uma-farm\/blob\/main\/docs\/rpg\/definition\.md\)/)
  assert.equal(r.cells.fight.ranked.length, 2)
  assert.match(r.cells.fight.ranked[1], /wrapped onto a second line/)
  assert.match(r.cells.bonds.alike, /^\*\*Yes\*\* — Its own tea table$/)
  assert.equal(r.cells.place.alike, null)
  assert.deepEqual(r.placed, { 11: ['fight'], 12: ['bonds', 'place'] })
  assert.throws(() => readReview('# Nothing\n', { repo: 'o/r' }), /no table of the four pillars/)
})

test('a review kept in the roadmap is read from the table after its heading line', () => {
  const r = readRoadmapReview(ROADMAP, { word: 'Cyberpunk' })
  assert.equal(r.cells.fight.depth, 'deep')
  assert.equal(r.cells.fight.canon, null)
  assert.equal(r.cells.bonds.gaps, 'Refills like the others')
  assert.equal(r.source.date, '2 January')
  assert.match(r.cells.fight.docs, /https:\/\/github\.com\/luismlorenzana\/uma-platform\/blob\/main\/x\.md/)
  assert.equal(readRoadmapReview(ROADMAP, { word: 'Quest' }), null)
})

test('a packet’s own Pillar line wins over the review’s table; shared packets fall back to their title', () => {
  assert.deepEqual(packet(issue(11, 'x', 'OPEN', '**Pillar:** bonds.'), 'o/r', { 11: ['fight'] }).pillars, ['bonds'])
  assert.deepEqual(packet(issue(11, 'x', 'OPEN'), 'o/r', { 11: ['fight'] }).pillars, ['fight'])
  assert.deepEqual(packet(issue(13, 'The place you run, researched', 'OPEN'), 'o/r').pillars, [])
  assert.deepEqual(packet(issue(13, 'The place you run, researched', 'OPEN'), 'o/r', {}, { byTitle: true }).pillars, ['place'])
  assert.equal(packet(issue(14, 'x', 'CLOSED'), 'o/r').state, 'closed')
})

test('the shelf: patterns by kind with links to look each game up, pitfalls, rules and the loops side by side', () => {
  const s = readShelf(PLACE)
  assert.equal(s.source.status, '**Status: 2 January 2027.** Invented research.'.replace(/\*/g, ''))
  assert.equal(s.short.length, 2)
  assert.deepEqual(s.patterns.map((p) => [p.group, p.name]), [['upkeep', 'Pack first'], ['gathering', 'A plot'], ['crosslink', 'The meal']])
  assert.deepEqual(s.patterns[0].seenIn.map((g) => g.name), ['Game One', 'Game Two\'s inn', 'Game Three: Part Four, until it was softened'])
  assert.equal(s.patterns[0].seenIn[1].url, 'https://en.wikipedia.org/w/index.php?search=Game%20Two')
  assert.equal(s.patterns[0].seenIn[2].url, 'https://en.wikipedia.org/w/index.php?search=Game%20Three%3A%20Part%20Four')
  assert.deepEqual(s.pitfalls.map((p) => p.name), ['Two clocks'])
  assert.deepEqual(s.rules, ['**Every store has two uses.**', '**Two or three stores,** never more.'])
  assert.deepEqual(s.loops.games, { quest: 'the road', farm: 'the city' })
  assert.deepEqual(s.loops.rows.map((r) => [r.aspect, Object.keys(r.games)]), [['Its stores', ['quest', 'farm']], ['Gathering', ['quest', 'farm']]])
  assert.match(s.loops.rows[1].games.farm, /blob\/main\/docs\/ecosystem\/roadmap\.md#x/)
  assert.deepEqual(s.shared, [{ name: 'Stores', what: 'The counts' }])
  assert.deepEqual(seenIn(''), [])
})

test('the bundle: every game has four cells and its packets, the review or the roadmap, and a tally for the tile', () => {
  const bundle = buildBundle({
    reviews: { farm: REVIEW, quest: null, cyberpunk: null }, roadmap: ROADMAP, place: PLACE, milestone: 'M9 · Invented', builtAt: '2027-01-02T00:00:00.000Z',
    issues: {
      'luismlorenzana/uma-farm': [issue(12, 'A kiosk', 'OPEN'), issue(11, 'Duels', 'CLOSED'), issue(10, 'Reviewed', 'CLOSED')],
      'luismlorenzana/uma-cyberpunk': [issue(30, 'Tea', 'OPEN', '**Pillar:** bonds.')],
      'luismlorenzana/uma-platform': [issue(40, 'Life: bond tuning', 'CLOSED')],
    },
  })
  assert.equal(bundle.schema, 1)
  assert.deepEqual(bundle.pillars.map((p) => p.id), ['bonds', 'place', 'fight', 'bigger'])
  assert.deepEqual(bundle.games.map((g) => g.id), ['farm', 'quest', 'cyberpunk'])
  const [farm, quest, cyberpunk] = bundle.games
  assert.deepEqual(farm.packets.map((p) => p.number), [10, 11, 12])
  assert.deepEqual(farm.cells.fight.packets, [11])
  assert.deepEqual(farm.cells.place.packets, [12])
  assert.deepEqual(farm.cells.bonds.packets, [12])
  assert.equal(quest.review, null)
  assert.deepEqual(Object.keys(quest.cells), ['bonds', 'place', 'fight', 'bigger'])
  assert.equal(quest.cells.fight.depth, null)
  assert.match(cyberpunk.review.url, /roadmap\.md#the-pillars-m4$/)
  assert.deepEqual(cyberpunk.cells.bonds.packets, [30])
  assert.deepEqual(bundle.shared.map((p) => p.pillars), [['bonds']])
  assert.deepEqual(tally(bundle), { done: 3, total: 5 })
  assert.equal(bundle.shelf.rules.length, 2)
  assert.equal(buildBundle({}).shelf, null)
})

// ── The mechanics, on invented exports and an invented Life series ──

const chart = (over = {}) => ({ id: 'fight.winrate', pillar: 'fight', title: 'Invented', kind: 'bar', spec: { path: 'docs/spec.md', label: 'A part' },
  x: { label: 'Style', values: ['a', 'b'] }, y: { label: 'Won', unit: '%' }, series: [{ id: 'won', label: 'Won', values: [10, null] }], ...over })
const FARM = { id: 'farm', title: 'Uma Farm', repo: 'luismlorenzana/uma-farm' }
const tuning = (talk) => ({ bar: { talk, hand: 15 }, pace: { met: { together: 0 }, 'friend-1': { together: 2 }, 'true-love': { together: 0, dates: 5 }, ending: { together: 0 } } })
const LIFE = {
  days: 30, runs: 2,
  games: {
    farm: { shared: true, tuning: tuning(10), tiers: { devoted: { friend: 2, trusted: 9, dating: 11, 'true-love': 16 }, social: { friend: 3, trusted: null, dating: null, 'true-love': null } }, bars: [30, 60, 55] },
    quest: { shared: true, tuning: tuning(10), tiers: { devoted: { friend: 2, trusted: 8, dating: 11, 'true-love': 17 }, social: {} }, bars: [40, 65] },
    cyberpunk: { shared: false, tuning: tuning(5), tiers: { devoted: { friend: 3, trusted: 10, dating: 12, 'true-love': 17 }, social: {} }, bars: [40, 100, 100] },
  },
}

test('an exported chart is checked: an id, a pillar, a kind, a spec page and one number or null for every x', () => {
  assert.doesNotThrow(() => checkChart(chart(), 'x'))
  for (const [bad, why] of [[{ id: 'winrate' }, /id like/], [{ pillar: 'nope' }, /pillar/], [{ kind: 'pie' }, /bar nor a line/], [{ spec: { path: 'README.md' } }, /spec page/],
    [{ series: [{ id: 's', label: 'S', values: [1] }] }, /one value for every x/], [{ series: [{ id: 's', label: 'S', values: [1, 'two'] }] }, /isn't a number/], [{ series: [] }, /no series/]])
    assert.throws(() => checkChart(chart(bad), 'x'), why)
})

test('a game’s export: its schema and game checked, each chart linked to its spec page on GitHub, no chart twice', () => {
  const read = readExport({ schema: 1, game: 'farm', builtAt: '2027-01-01T00:00:00Z', charts: [chart()], life: { tuning: null, spec: { path: 'docs/life.md', label: 'Pace' } }, stores: null }, FARM, { from: { branch: 'main' } })
  assert.equal(read.charts[0].game, 'farm')
  assert.equal(read.charts[0].spec.url, 'https://github.com/luismlorenzana/uma-farm/blob/main/docs/spec.md')
  assert.deepEqual(read.from, { branch: 'main' })
  assert.equal(read.life.spec.url, 'https://github.com/luismlorenzana/uma-farm/blob/main/docs/life.md')
  assert.equal(readExport(null, FARM), null)
  assert.throws(() => readExport({ schema: 2, game: 'farm', charts: [] }, FARM), /schema 2/)
  assert.throws(() => readExport({ schema: 1, game: 'quest', charts: [] }, FARM), /says it's quest's/)
  assert.throws(() => readExport({ schema: 1, game: 'farm', charts: [chart(), chart()] }, FARM), /twice/)
})

test('Life’s charts set the three games side by side, from the series, never typed', () => {
  const charts = lifeCharts(LIFE)
  assert.deepEqual(charts.map((c) => c.id), ['life.fill', 'life.pace', 'life.tiers.devoted', 'life.tiers.social', 'life.bars'])
  for (const c of charts) {
    assert.deepEqual(c.series.map((s) => s.id), ['farm', 'quest', 'cyberpunk'])
    for (const s of c.series) assert.equal(s.values.length, c.x.values.length)
    assert.match(c.spec.url, /uma-platform\/blob\/main\/docs\/life\/definition\.md$/)
  }
  const [fill, pace, devoted, social, bars] = charts
  assert.deepEqual(fill.x.values, ['A talk', 'A hand'])
  assert.deepEqual(fill.series[2].values, [5, 15])
  assert.equal(pace.series[0].values[pace.x.values.indexOf('True Love')], 5)
  assert.equal(pace.series[0].values[pace.x.values.indexOf('Trusted')], null)
  assert.deepEqual(devoted.series[1].values, [2, 8, 11, 17])
  assert.deepEqual(social.series[1].values, [null, null, null, null])
  assert.deepEqual(bars.x.values, [1, 2, 3])
  assert.deepEqual(bars.series[1].values, [40, 65, null])
  assert.deepEqual(lifeCharts(null), [])
  // A series from before the band has none to draw.
  for (const c of charts) assert.equal(c.band, undefined)
})

test('Life’s charts draw the one pace all three play in behind each game’s line, from the series’ band', () => {
  const band = { tiers: { devoted: { friend: [2, 3], trusted: [8, 10], dating: [10, 12], 'true-love': [15, 17] }, social: { friend: [2, 3], trusted: [10, 13], dating: [13, 17], 'true-love': [22, 26] } },
    bars: { week: [35, 45], weekAfter: 7, ceiling: 60, ceilingAfter: 3 }, fills: { talk: [9, 13], eat: [18, 27], festival: [23, 33] } }
  const [fill, pace, devoted, social, bars] = lifeCharts({ ...LIFE, band })
  assert.deepEqual(fill.band.values, [[9, 13], null])
  assert.equal(pace.band, undefined)
  assert.deepEqual(devoted.band.values, [[2, 3], [8, 10], [10, 12], [15, 17]])
  assert.deepEqual(social.band.values, [[2, 3], [10, 13], [13, 17], [22, 26]])
  assert.deepEqual(bars.band.values, [null, [0, 60], [35, 45]])
  assert.match(bars.note, /never over 60 after day 3, and 35 to 45 once the first week is over/)
  for (const c of [fill, devoted, social, bars]) assert.doesNotThrow(() => checkChart(c, 'life'))
  assert.throws(() => checkChart({ ...bars, band: { values: [null] } }, 'life'), /one range for every x/)
  assert.throws(() => checkChart({ ...bars, band: { values: [null, [60, 0], null] } }, 'life'), /a low and a high/)
})

test('the mechanics in the bundle: every game, exported or waiting, and Life across the three', () => {
  const m = readMechanics({ exports: { farm: { schema: 1, game: 'farm', charts: [chart()], stores: null } }, lifeSeries: LIFE, from: { farm: { branch: 'main' } } })
  assert.deepEqual(m.games.map((g) => [g.id, !!g.export, g.lifeShared]), [['farm', true, true], ['quest', false, true], ['cyberpunk', false, false]])
  assert.equal(m.life.charts.length, 5)
  assert.equal(buildBundle({}).mechanics, null)
  assert.equal(buildBundle({ exports: {} }).mechanics.games.length, 3)
})

// ── The screens, on an invented atlas and invented runs ──

const ATLAS = { areas: { start: 'Starting', battle: 'Battle', world: 'World' }, routes: [
  { id: 'title', area: 'start', name: 'The title', should: 'Opens on its scene' }, { id: 'fight', area: 'battle', name: 'A fight', should: 'Won with its trick' },
  { id: 'siege', area: 'battle', name: 'The big one', should: 'The big fight' }, { id: 'hub', area: 'world', name: 'The hub', should: 'A home you walk' }] }

test('the screens: every atlas route with its definition and pillar, and each game’s pictures by route', () => {
  const s = readScreens({ atlas: ATLAS, runs: {
    quest: { run: { at: '2027-01-01T10:00Z', routes: [{ id: 'fight', minute: 1.1, did: true, kept: true }, { id: 'title', minute: 0, did: true }] },
      files: { fight: 'fight.0123456789abcdef.webp', 'fight-turn-10': 'fight-turn-10.0123456789abcdef.webp', 'fight-turn-2': 'fight-turn-2.0123456789abcdef.webp', 'fight-won': 'fight-won.0123456789abcdef.webp',
        title: 'title.fedcba9876543210.webp', 'not-a-route': 'not-a-route.0123456789abcdef.webp' } },
    farm: null,
  } })
  assert.deepEqual(s.routes.map((r) => [r.id, r.pillar]), [['title', null], ['fight', 'fight'], ['siege', 'bigger'], ['hub', 'place']])
  assert.equal(s.routes[1].should, 'Won with its trick')
  const quest = s.games.find((g) => g.id === 'quest')
  assert.equal(quest.at, '2027-01-01T10:00Z')
  assert.deepEqual(quest.routes.fight, { file: 'fight.0123456789abcdef.webp', minute: 1.1, did: true, kept: true,
    extras: [{ file: 'fight-turn-2.0123456789abcdef.webp', label: 'turn 2' }, { file: 'fight-turn-10.0123456789abcdef.webp', label: 'turn 10' }, { file: 'fight-won.0123456789abcdef.webp', label: 'won' }] })
  assert.deepEqual(quest.routes.title, { file: 'title.fedcba9876543210.webp', minute: 0, did: true, kept: null, extras: [] })
  assert.equal(quest.routes['not-a-route'], undefined)
  assert.deepEqual(s.games.find((g) => g.id === 'farm'), { id: 'farm', at: null, from: null, routes: {} })
  assert.throws(() => readScreens({ atlas: ATLAS, runs: { quest: { run: { routes: [] }, files: { fight: 'fight.webp' } } } }), /hash-named/)
  assert.equal(readScreens({ atlas: null }), null)
  assert.equal(buildBundle({}).screens, null)
  assert.equal(buildBundle({ atlas: ATLAS }).screens.games.length, 3)
})

// ── Where each part came from, and keeping what the page had ──

const PULLS = [
  { number: 6, title: 'Six', url: 'https://github.com/x/pull/6', mergedAt: '2027-01-01T08:00:00Z', mergeCommit: { oid: 'c6' } },
  { number: 8, title: 'Eight', url: 'https://github.com/x/pull/8', mergedAt: '2027-01-03T08:00:00Z', mergeCommit: { oid: 'c8' } },
  { number: 7, title: 'Seven', url: 'https://github.com/x/pull/7', mergedAt: '2027-01-02T08:00:00Z', mergeCommit: { oid: 'c7' } },
]

test('each game’s latest merge, and the merge a worktree’s commit is', () => {
  assert.deepEqual(latestMerge(PULLS), { number: 8, title: 'Eight', url: 'https://github.com/x/pull/8', mergedAt: '2027-01-03T08:00:00Z', commit: 'c8' })
  assert.equal(latestMerge([]), null)
  assert.deepEqual(origin('c7', PULLS), { branch: 'main', commit: 'c7', merge: { number: 7, title: 'Seven', url: 'https://github.com/x/pull/7', mergedAt: '2027-01-02T08:00:00Z', commit: 'c7' } })
  assert.deepEqual(origin('c9', PULLS), { branch: 'main', commit: 'c9', merge: null })
  assert.deepEqual(origin(null, PULLS), { branch: 'main', commit: null, merge: null })
  const bundle = buildBundle({ merges: { farm: PULLS } })
  assert.deepEqual(bundle.games.map((g) => g.main?.number ?? null), [8, null, null])
})

test('a refresh never drops what the page had: what this run lacks, or has only older, is kept from the bucket’s bundle', () => {
  const exported = (game, builtAt, tuning = null) => ({ schema: 1, game, builtAt, charts: [chart({ id: `fight.${builtAt.slice(8, 10)}` })], life: { tuning, spec: null }, stores: null })
  const run = (at) => ({ run: { at, routes: [{ id: 'fight', minute: 1, did: true }] }, files: { fight: `fight.${at.slice(8, 10).padStart(16, '0')}.webp` } })
  // The page in the bucket: Farm and Quest exported, Farm's screens, Life's charts.
  const page = buildBundle({ exports: { farm: exported('farm', '2027-01-02T00:00:00Z', { bar: { talk: 9 } }), quest: exported('quest', '2027-01-02T00:00:00Z') },
    from: { farm: origin('c7', PULLS) }, lifeSeries: LIFE, atlas: ATLAS, runs: { farm: { ...run('2027-01-02T00:00:00Z'), from: origin('c7', PULLS) } }, merges: { farm: PULLS } })

  // A plain build from a checkout that has no export, no screens and no Life: everything the page had is still there.
  const bare = buildBundle({ atlas: ATLAS, previous: page })
  for (const id of ['farm', 'quest']) {
    const was = page.mechanics.games.find((g) => g.id === id), is = bare.mechanics.games.find((g) => g.id === id)
    assert.deepEqual(is.export, { ...was.export, carried: true })
  }
  assert.equal(bare.mechanics.games.find((g) => g.id === 'farm').export.from.merge.number, 7)
  assert.equal(bare.mechanics.games.find((g) => g.id === 'cyberpunk').export, null)
  assert.deepEqual(bare.mechanics.life, { ...page.mechanics.life, carried: true })
  assert.deepEqual(bare.screens.games.find((g) => g.id === 'farm'), { ...page.screens.games.find((g) => g.id === 'farm'), carried: true })
  assert.equal(buildBundle({ previous: page }).mechanics.games.length, 3)

  // An older export or run than the page's doesn't replace it; a newer one does, and Life plays the tuning the page shows.
  const older = buildBundle({ exports: { farm: exported('farm', '2027-01-01T00:00:00Z') }, atlas: ATLAS, runs: { farm: run('2027-01-01T00:00:00Z') }, previous: page })
  assert.equal(older.mechanics.games[0].export.builtAt, '2027-01-02T00:00:00Z')
  assert.equal(older.screens.games[0].at, '2027-01-02T00:00:00Z')
  const newer = buildBundle({ exports: { farm: exported('farm', '2027-01-03T00:00:00Z') }, from: { farm: origin('c8', PULLS) }, atlas: ATLAS,
    runs: { farm: { ...run('2027-01-03T00:00:00Z'), from: origin('c8', PULLS) } }, previous: page })
  assert.equal(newer.mechanics.games[0].export.builtAt, '2027-01-03T00:00:00Z')
  assert.equal(newer.mechanics.games[0].export.carried, undefined)
  assert.equal(newer.mechanics.games[0].export.from.merge.number, 8)
  assert.equal(newer.mechanics.games[1].export.carried, true)
  assert.deepEqual(newer.screens.games[0].from, origin('c8', PULLS))
  assert.equal(newer.screens.games[0].carried, undefined)
  const play = exportsToPlay({ quest: exported('quest', '2027-01-03T00:00:00Z') }, page)
  assert.deepEqual(play.farm.life.tuning, { bar: { talk: 9 } })
  assert.equal(play.quest.builtAt, '2027-01-03T00:00:00Z')
  assert.equal(play.cyberpunk, null)

  // A page of another schema keeps nothing, and the rule itself: missing or older loses, newer or alone wins.
  assert.equal(buildBundle({ atlas: ATLAS, previous: { ...page, schema: 2 } }).mechanics, null)
  const at = (x) => x.at
  assert.equal(keeps(null, { at: '2027-01-01' }, at), true)
  assert.equal(keeps({ at: '2027-01-02' }, { at: '2027-01-01' }, at), false)
  assert.equal(keeps({ at: null }, { at: '2027-01-01' }, at), true)
  assert.equal(keeps({ at: '2027-01-01' }, null, at), false)
})
