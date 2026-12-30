import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { cellKey, cellStep, parseCellKey, plainText, progressStep, unplaced, type Cell, type DesignBundle, type Game, type Packet } from './data'
import { viewOf } from './DesignScreen'
import { inline } from './Inline'
import { CellDetail, PillarsView } from './PillarsView'
import { ShelfView } from './ShelfView'

// An invented bundle in the real shape: no game's docs, packets or research enter this repo.
const cell = (over: Partial<Cell> = {}): Cell => ({ canon: null, docs: '', depth: null, plays: '', gaps: '', ranked: [], alike: null, packets: [], ...over })
const packet = (number: number, state: Packet['state'], pillars: Packet['pillars'] = [], repo = 'o/game-one'): Packet =>
  ({ repo, number, title: `Invented packet ${number}`, state, url: `https://github.com/${repo}/issues/${number}`, closedAt: null, pillars })
const one: Game = {
  id: 'farm', title: 'Game One', repo: 'o/game-one', review: { title: 'Invented review', url: 'https://github.com/o/game-one/blob/main/docs/pillars.md', date: '2 January 2027' },
  cells: {
    bonds: cell({ depth: 'thin', plays: 'Tea for **two**', gaps: 'Tea fills like coffee', packets: [2] }),
    place: cell({ depth: 'thin', packets: [2, 3] }),
    fight: cell({ depth: 'deep', canon: 'Duels at dawn', docs: '**Deep:** [the spec](https://github.com/o/game-one/blob/main/docs/spec.md)', plays: 'All of it', gaps: 'The same duel twice',
      ranked: ['**The same duel twice.** A fix.', 'No dusk.'], alike: '**No** — Already its own', packets: [1] }),
    bigger: cell({ depth: 'precise' }),
  },
  packets: [packet(1, 'closed', ['fight']), packet(2, 'open', ['bonds', 'place']), packet(3, 'closed', ['place']), packet(4, 'open')],
}
const two: Game = { id: 'quest', title: 'Game Two', repo: 'o/game-two', review: null,
  cells: { bonds: cell(), place: cell(), fight: cell({ depth: 'precise' }), bigger: cell() }, packets: [] }
const bundle: DesignBundle = {
  schema: 1, builtAt: '2027-01-02T03:04:05.000Z', milestone: 'M9 · Invented',
  pillars: [{ id: 'bonds', title: 'Bonds' }, { id: 'place', title: 'The place you run' }, { id: 'fight', title: 'The fight' }, { id: 'bigger', title: 'The bigger mode' }],
  games: [one, two], shared: [packet(9, 'closed', ['bonds'], 'o/shared')],
  shelf: {
    source: { title: 'Invented shelf', url: 'https://github.com/o/shared/blob/main/docs/place.md', status: 'Invented.' },
    short: ['**Every place asks for something.**'],
    patterns: [{ group: 'upkeep', name: 'Pack first', what: 'One choice before each trip', seenIn: [{ name: 'Game Seven', url: 'https://en.wikipedia.org/w/index.php?search=Game%20Seven' }] },
      { group: 'gathering', name: 'A plot', what: 'Plant on the seasons', seenIn: [] }],
    pitfalls: [{ name: 'Two clocks', what: 'Deadlines fight', seenIn: [] }],
    rules: ['**Every store has two uses.**', 'Two or three stores.'],
    loops: { games: { farm: 'the city', quest: 'the road' }, rows: [{ aspect: 'Its stores', games: { farm: 'Power', quest: 'Bread' } }, { aspect: 'Gathering', games: { farm: 'A market' } }] },
    shared: [{ name: 'Stores', what: 'The counts' }],
  },
}
const html = (node: React.ReactElement) => renderToStaticMarkup(node)

describe('Uma Design: the rules the page draws by', () => {
  it('colours a cell by its docs depth or its share of packets done, and leaves an unrated or empty one uncoloured', () => {
    expect([progressStep(0, 0), progressStep(0, 3), progressStep(1, 3), progressStep(2, 4), progressStep(3, 3)]).toEqual([null, 0, 1, 2, 3])
    expect(cellStep(one, one.cells.fight, 'depth')).toBe(3)
    expect(cellStep(one, one.cells.bigger, 'depth')).toBe(2)
    expect(cellStep(two, two.cells.bonds, 'depth')).toBeNull()
    expect(cellStep(one, one.cells.place, 'progress')).toBe(2)
    expect(cellStep(one, one.cells.bigger, 'progress')).toBeNull()
    expect(unplaced(one.packets).map((p) => p.number)).toEqual([4])
    expect(plainText('**Deep:** [the spec](x.md), `code`')).toBe('Deep: the spec, code')
  })
  it('keeps a cell and a page in the address', () => {
    expect(cellKey('farm', 'fight')).toBe('farm.fight')
    expect(parseCellKey('farm.fight', bundle)?.game.title).toBe('Game One')
    for (const bad of [null, '', 'farm', 'nope.fight', 'farm.nope']) expect(parseCellKey(bad, bundle)).toBeNull()
    expect([viewOf('/design'), viewOf('/design/'), viewOf('/design/shelf'), viewOf('/design/shelf/'), viewOf('/design/other')]).toEqual(['pillars', 'pillars', 'shelf', 'shelf', 'pillars'])
  })
  it('draws inline Markdown as elements, never markup, and only http(s) links as links', () => {
    const out = renderToStaticMarkup(<>{inline('**bold [link](https://a.b/c)** `code` *em* [local](x.md) <script>alert(1)</script>')}</>)
    expect(out).toContain('<strong class="font-semibold text-ink">bold <a href="https://a.b/c"')
    expect(out).toContain('<code')
    expect(out).toContain('<em>em</em>')
    expect(out).toContain('<span>local</span>')
    expect(out).not.toContain('<script>')
    expect(out).toContain('&lt;script&gt;')
  })
})

describe('Uma Design: the pillars', () => {
  it('lays the games across and the pillars down, each cell with its depth, packets, what plays and its gap', () => {
    const out = html(<PillarsView bundle={bundle} lens="depth" onLens={() => undefined} onOpen={() => undefined} />)
    for (const text of ['Game One', 'Game Two', 'Bonds', 'The place you run', 'The fight', 'The bigger mode', 'Deep', 'Precise', 'Thin', 'Not rated',
      'Plays: </span>Tea for two', 'Gap: </span>Tea fills like coffee', '1 of 2 done', 'No packets', 'Invented review', 'No review yet', 'M9 · Invented',
      'Colour key: Docs depth', 'game-one#4', 'shared#9']) expect(out).toContain(text)
    expect(out).toContain('var(--design-step-3)')
    expect(out).toContain('border-top-style:dashed')
    // Each cell once in the phone's stacked list and once in the matrix.
    expect((out.match(/<button type="button" title="/g) ?? []).length).toBe(16)
  })
  it('switches the colour key with the lens', () => {
    const out = html(<PillarsView bundle={bundle} lens="progress" onLens={() => undefined} onOpen={() => undefined} />)
    for (const text of ['Colour key: Packets done', 'None done', 'Under half', 'Half or more', 'All done']) expect(out).toContain(text)
  })
  it('opens a cell into the review’s words, ranked gaps, packets with links, and the same pillar in the other games', () => {
    const out = html(<CellDetail game={one} pillar="fight" bundle={bundle} />)
    for (const text of ['The canon’s direction', 'Duels at dawn', 'Its docs', 'href="https://github.com/o/game-one/blob/main/docs/spec.md"', 'The gaps, ranked', 'No dusk.',
      'Does it play like another game’s?', 'Already its own', 'Packets (1 of 1 done)', 'href="https://github.com/o/game-one/issues/1"', 'done', 'Game Two', 'From <a']) expect(out).toContain(text)
    expect(html(<CellDetail game={two} pillar="bonds" bundle={bundle} />)).toContain('No packet is filed under this pillar.')
  })
})

describe('Uma Design: the shelf', () => {
  it('shows each game’s loop side by side, the patterns with links to look each game up, the pitfalls and the rules', () => {
    const out = html(<ShelfView bundle={bundle} />)
    for (const text of ['Each game’s loop, side by side', 'the city', 'the road', 'Its stores', 'Power', 'Bread', 'Pack first', 'Upkeep', 'A plot', 'Gathering',
      'href="https://en.wikipedia.org/w/index.php?search=Game%20Seven"', 'Two clocks', 'Pitfall', 'Every store has two uses.', 'What the shared packages give', 'Invented shelf'])
      expect(out).toContain(text)
    expect(out).not.toMatch(/<img/)
  })
  it('says so when the bundle has no shelf', () => {
    expect(html(<ShelfView bundle={{ ...bundle, shelf: null }} />)).toContain('The shelf is empty')
  })
})
