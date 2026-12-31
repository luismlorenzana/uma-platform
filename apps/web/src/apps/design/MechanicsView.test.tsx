import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ChartCard, coloursOf, fmt, roundTicks, ticks } from './charts'
import { sharedIds, onlyGame, type Chart, type DesignBundle } from './data'
import { pickOf } from './DesignScreen'
import { LoopDiagram, MechanicsView } from './MechanicsView'

// Invented charts in the real shape: no game's numbers enter this repo.
const bar = (over: Partial<Chart> = {}): Chart => ({
  id: 'fight.winrate', pillar: 'fight', title: 'Invented win rates', kind: 'bar', spec: { path: 'docs/spec.md', label: 'A part', url: 'https://github.com/o/r/blob/main/docs/spec.md' },
  x: { label: 'How it plays', values: ['Plays one way', 'Plays another way'] }, y: { label: 'Won', unit: '%' }, series: [{ id: 'won', label: 'Won', values: [40, null] }], game: 'farm', ...over,
})
const line: Chart = { ...bar(), id: 'growth.rank', kind: 'line', title: 'Invented rank', x: { label: 'Night', values: [1, 2, 3] }, y: { label: 'Rank' },
  series: [{ id: 'a', label: 'Series A', values: [1, 2, 4] }, { id: 'b', label: 'Series B', values: [1, null, 9] }] }
const life: Chart = { ...bar(), id: 'life.fill', pillar: 'bonds', title: 'Invented fill', game: undefined, x: { label: 'Time together', values: ['A talk'] }, y: { label: 'Points' },
  series: [{ id: 'farm', label: 'Game One', values: [10] }, { id: 'quest', label: 'Game Two', values: [10] }, { id: 'cyberpunk', label: 'Game Three', values: [5] }] }
const bundle = {
  schema: 1, builtAt: '2027-01-01T00:00:00Z', milestone: 'M9', shared: [],
  pillars: [{ id: 'bonds', title: 'Bonds' }, { id: 'place', title: 'The place you run' }, { id: 'fight', title: 'The fight' }, { id: 'bigger', title: 'The bigger mode' }],
  games: [{ id: 'farm', title: 'Game One' }, { id: 'quest', title: 'Game Two' }, { id: 'cyberpunk', title: 'Game Three' }],
  shelf: { loops: { games: { farm: 'the city' }, rows: [{ aspect: 'Its stores', games: { farm: 'Power and **fuel**' } }, { aspect: 'Gathering', games: { farm: 'A market' } },
    { aspect: 'Upkeep', games: { farm: 'The grid' } }, { aspect: 'Bonds', games: { farm: 'Supper' } }, { aspect: 'The fight', games: { farm: 'Lamps' } },
    { aspect: 'The bigger mode', games: { farm: 'The ledger' } }, { aspect: 'Packets', games: { farm: '[#9](https://github.com/o/r/issues/9) upkeep' } }] } },
  mechanics: {
    games: [
      { id: 'farm', export: { builtAt: '2027-01-01T00:00:00Z', from: { branch: 'main' }, charts: [bar(), line], stores: null }, lifeShared: true },
      { id: 'quest', export: { builtAt: null, from: null, charts: [bar({ game: 'quest' })], stores: null }, lifeShared: true },
      { id: 'cyberpunk', export: null, lifeShared: false },
    ],
    life: { days: 30, runs: 2, charts: [life] },
  },
} as unknown as DesignBundle
const html = (node: React.ReactElement) => renderToStaticMarkup(node)

describe('Uma Design’s charts', () => {
  it('measures from zero in round steps, and writes values with their unit', () => {
    expect(ticks(57.5)).toEqual([0, 20, 40, 60])
    expect(ticks(4)).toEqual([0, 1, 2, 3, 4])
    expect(ticks(0)).toEqual([0, 1])
    expect(roundTicks(-12, 12)).toEqual([-10, -5, 0, 5, 10])
    expect([fmt(57.5, '%'), fmt(1.234, '×'), fmt(null), fmt(12)]).toEqual(['57.5%', '1.23×', '—', '12'])
  })
  it('colours by entity: a game’s own colour for a game, the slots in order inside one game’s chart', () => {
    expect(coloursOf(life)).toEqual(['var(--design-farm)', 'var(--design-quest)', 'var(--design-cyberpunk)'])
    expect(coloursOf(bar())).toEqual(['var(--design-farm)'])
    expect(coloursOf(line)).toEqual(['var(--design-series-0)', 'var(--design-series-1)'])
  })
  it('draws bars and lines with a link to their spec page, a legend for two series, and the numbers as a table', () => {
    const bars = html(<ChartCard chart={bar()} />)
    for (const text of ['Invented win rates', 'href="https://github.com/o/r/blob/main/docs/spec.md"', 'docs/spec.md · A part', 'Plays one way · Won: 40%', 'The numbers', '<table']) expect(bars).toContain(text)
    const lines = html(<ChartCard chart={line} />)
    for (const text of ['<svg', 'aria-label="Series"', 'Series A', 'stroke-width="2"']) expect(lines).toContain(text)
    expect(lines).toContain('Night')
    const faceted = html(<ChartCard chart={bar({ facet: true, series: [{ id: 'won', label: 'Won', values: [40, 60] }, { id: 'rounds', label: 'Rounds', values: [3, 4] }] })} />)
    expect(faceted).toContain('Won (%)')
    expect(faceted).toContain('>Rounds<')
  })
  it('draws a band behind the marks where it says something, names it, and puts its ranges in the numbers', () => {
    const band = { label: 'The band all three play in', values: [[8, 12]] as const }
    const banded = html(<ChartCard chart={{ ...life, band }} />)
    for (const text of ['data-band', 'The band all three play in', 'A talk · The band all three play in: 8–12', '<td class="py-1 pr-3 text-ink-soft">8–12</td>']) expect(banded).toContain(text)
    // One game's Life chart still names the band, with no legend of games.
    const alone = html(<ChartCard chart={onlyGame({ ...life, band }, 'farm')} />)
    expect(alone).toContain('aria-label="Series"'); expect(alone).not.toContain('Game Two')
    const lined = html(<ChartCard chart={{ ...line, band: { label: 'The band', values: [null, [0, 6], [3, 5]] } }} />)
    expect((lined.match(/data-band/g) ?? []).length).toBe(2)
    expect(lined).toContain('<td class="py-1 pr-3 text-ink-soft">—</td>')
    expect(html(<ChartCard chart={life} />)).not.toContain('data-band')
  })
})

describe('Uma Design: the mechanics', () => {
  it('shows one game’s loop from the research, its charts by pillar, Life’s charts for it alone, and where its stores will come from', () => {
    const out = html(<MechanicsView bundle={bundle} pick="farm" onPick={() => undefined} />)
    for (const text of ['The loop: the place, bonds and the fight', 'Gathering feeds it', 'Its stores', 'Power and fuel', 'Invented win rates', 'Invented rank',
      'Invented fill', 'Life, the shared table', 'No stores yet', 'href="https://github.com/o/r/issues/9"', 'from main']) expect(out).toContain(text)
    expect(html(<MechanicsView bundle={bundle} pick="cyberpunk" onPick={() => undefined} />)).toContain('hasn’t exported its numbers yet')
  })
  it('sets the games side by side: Life with the games as series, and every chart more than one game exports in a row', () => {
    expect(sharedIds(bundle.mechanics!)).toEqual(['fight.winrate'])
    expect(onlyGame(life, 'quest').series.map((s) => s.id)).toEqual(['quest'])
    const out = html(<MechanicsView bundle={bundle} pick="all" onPick={() => undefined} />)
    for (const text of ['Life, the three games together', 'Game One: the shared table', 'Game Three: its own tuning', 'How often a fight is won, by how it’s played']) expect(out).toContain(text)
    expect((out.match(/leading-snug">Invented win rates/g) ?? []).length).toBe(2)
  })
  it('says so when the bundle has no mechanics, and reads the game from the address', () => {
    expect(html(<MechanicsView bundle={{ ...bundle, mechanics: null }} pick="all" onPick={() => undefined} />)).toContain('No mechanics in this bundle yet')
    expect([pickOf('quest'), pickOf(null), pickOf('nope')]).toEqual(['quest', 'all', 'all'])
    expect(html(<LoopDiagram bundle={bundle} game="quest" />)).toBe('')
  })
})
