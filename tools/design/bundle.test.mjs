// Uma Design's bundle builder, on invented pages and issues only: no game's docs, canon or story enter this repo.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { absolutize, buildBundle, cells, depthOf, listItems, packet, pillarsIn, pillarsOfIssue, readReview, readRoadmapReview, readShelf, sections, seenIn, tables, tally } from './bundle.mjs'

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
