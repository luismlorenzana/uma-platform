// Each game's mechanics as charts, from the numbers it exports and Life's simulator: one game at a time, its loop between the
// place, bonds and the fight drawn from the place research, then its charts by pillar; or the three side by side, Life's charts
// with the games as series and each chart more than one game exports set in a row.
import { Chip } from '@luismlorenzana/uma-kit/ui'
import { useState, type ReactNode } from 'react'
import { ChartCard } from './charts'
import { Inline } from './Inline'
import { onlyGame, plainText, sharedIds, type DesignBundle, type GameId, type PillarId } from './data'
import { gameColour, GameMark } from './parts'

export type Pick = GameId | 'all'

/** The loop between the place you run, bonds and the fight, as the research gives it for this game (place.md). */
export function LoopDiagram({ bundle, game }: { bundle: DesignBundle; game: GameId }) {
  const [open, setOpen] = useState<string | null>(null)
  const rows = bundle.shelf?.loops.rows ?? []
  const text = (aspect: string) => rows.find((r) => r.aspect === aspect)?.games[game]
  if (!text('Its stores')) return null
  const node = (aspect: string, title: string, tone: 'in' | 'hub' | 'out') => {
    const words = text(aspect)
    if (!words) return null
    const on = open === aspect
    return (
      <button type="button" aria-expanded={on} onClick={() => setOpen(on ? null : aspect)}
        className={`flex w-full flex-col gap-1 rounded-md border-2 p-3 text-left text-sm transition hover:shadow-2 ${tone === 'hub' ? 'bg-panel' : 'bg-raised'}`}
        style={{ borderColor: tone === 'hub' ? gameColour(game) : 'var(--color-hairline-strong)' }}>
        <span className="font-display font-bold">{title}</span>
        <span className={on ? 'text-ink' : 'line-clamp-3 text-ink-soft'}>{on ? <Inline text={words} /> : plainText(words)}</span>
      </button>
    )
  }
  const arrow = (label: string) => <span aria-hidden className="flex items-center justify-center text-xs font-semibold text-ink-faint md:flex-col"><span className="text-xl leading-none">→</span>{label}</span>
  return (
    <section className="flex flex-col gap-2" aria-label="The loop">
      <h3 className="font-display text-lg font-bold">The loop: the place, bonds and the fight</h3>
      <div className="grid items-center gap-3 md:grid-cols-[1fr_auto_1fr_auto_1fr]">
        <div className="flex flex-col gap-2">{node('Gathering', 'Gathering feeds it', 'in')}{node('Upkeep', 'Upkeep draws on it', 'in')}</div>
        {arrow('settles')}
        {node('Its stores', 'Its stores', 'hub')}
        {arrow('spent on')}
        <div className="flex flex-col gap-2">{node('Bonds', 'Bonds', 'out')}{node('The fight', 'The fight', 'out')}{node('The bigger mode', 'The bigger mode', 'out')}</div>
      </div>
      <p className="text-xs text-ink-soft">From the place research, each game’s loop. Open a box for its full words.</p>
    </section>
  )
}

/** What a chart id the games share is about, above the games' own charts of it. */
const SHARED_WORDS: Readonly<Record<string, string>> = {
  'fight.winrate': 'How often a fight is won, by how it’s played',
  'fight.costs': 'What a move costs',
  'bonds.spend': 'What the fight spends of the bond',
}

function Grid({ children }: { children: ReactNode }) {
  return <div className="grid gap-4 lg:grid-cols-2">{children}</div>
}

function OneGame({ bundle, game }: { bundle: DesignBundle; game: GameId }) {
  const mine = bundle.mechanics!.games.find((g) => g.id === game)!, title = bundle.games.find((g) => g.id === game)?.title ?? game
  const life = bundle.mechanics!.life
  const packets = bundle.shelf?.loops.rows.find((r) => r.aspect === 'Packets')?.games[game]
  const section = (pillar: PillarId): ReactNode => {
    const charts = (mine.export?.charts ?? []).filter((c) => c.pillar === pillar)
    const lifeHere = pillar === 'bonds' && life ? life.charts.map((c) => onlyGame(c, game)).filter((c) => c.series.length) : []
    const place = pillar === 'place'
    if (!charts.length && !lifeHere.length && !place) return null
    return (
      <section key={pillar} className="flex flex-col gap-3">
        <h3 className="font-display text-lg font-bold">{bundle.pillars.find((p) => p.id === pillar)?.title}</h3>
        {place && !mine.export?.stores && (
          <p className="rounded-md bg-sunken p-3 text-sm">No stores yet: the stores engine’s season charts arrive with the game’s upkeep packet{packets ? <>: <Inline text={packets} /></> : '.'}</p>
        )}
        <Grid>
          {charts.map((c) => <ChartCard key={c.id} chart={c} />)}
          {lifeHere.map((c) => <ChartCard key={c.id} chart={c} kicker={`Life${mine.lifeShared ? ', the shared table' : ', its own tuning'}`} />)}
        </Grid>
      </section>
    )
  }
  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-ink-soft">
        {mine.export
          ? <>{title}’s numbers, exported {mine.export.builtAt ? new Date(mine.export.builtAt).toLocaleString() : ''}{mine.export.from?.branch ? ` from ${mine.export.from.branch}` : ''} by <code>pnpm design:export</code>.</>
          : <>{title} hasn’t exported its numbers yet (<code>pnpm design:export</code> in its repo, then a design sync).</>}
      </p>
      <LoopDiagram bundle={bundle} game={game} />
      {(['fight', 'bigger', 'bonds', 'place'] as const).map(section)}
    </div>
  )
}

function SideBySide({ bundle }: { bundle: DesignBundle }) {
  const mechanics = bundle.mechanics!
  const ids = sharedIds(mechanics)
  return (
    <div className="flex flex-col gap-6">
      {mechanics.life && (
        <section className="flex flex-col gap-3">
          <h3 className="font-display text-lg font-bold">Life, the three games together</h3>
          <p className="max-w-3xl text-sm text-ink-soft">The bond half played by Life’s simulator on each game’s own tuning ({mechanics.life.runs} players of each kind, {mechanics.life.days} days).
            {mechanics.games.map((g) => g.lifeShared === null ? '' : ` ${bundle.games.find((x) => x.id === g.id)?.title}: ${g.lifeShared ? 'the shared table' : 'its own tuning'}.`).join('')}</p>
          <Grid>{mechanics.life.charts.map((c) => <ChartCard key={c.id} chart={c} />)}</Grid>
        </section>
      )}
      {ids.map((id) => {
        const charts = mechanics.games.flatMap((g) => g.export?.charts.filter((c) => c.id === id) ?? [])
        return (
          <section key={id} className="flex flex-col gap-3">
            <h3 className="font-display text-lg font-bold">{SHARED_WORDS[id] ?? charts[0]?.title}</h3>
            <div className="grid gap-4 lg:grid-cols-3">
              {charts.map((c) => <ChartCard key={c.game} chart={c} kicker={<GameMark game={c.game!} title={bundle.games.find((g) => g.id === c.game)?.title ?? ''} />} />)}
            </div>
          </section>
        )
      })}
      {!ids.length && !mechanics.life && <p className="text-ink-soft">Nothing to set side by side yet.</p>}
    </div>
  )
}

export function MechanicsView({ bundle, pick, onPick }: { bundle: DesignBundle; pick: Pick; onPick: (pick: Pick) => void }) {
  if (!bundle.mechanics) return <p className="text-ink-soft">No mechanics in this bundle yet: the next design sync reads each game’s <code>pnpm design:export</code> and Life’s simulator.</p>
  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-2">
        <h2 className="font-display text-xl font-bold">Each game’s mechanics, from its own numbers</h2>
        <p className="max-w-3xl text-sm text-ink-soft">Every chart is drawn from numbers the game exports from its own rules and simulator, or from Life’s simulator, never typed by hand. Each names the spec page its numbers come from.</p>
        <div role="group" aria-label="Which game" className="flex flex-wrap gap-2">
          {bundle.games.map((g) => <Chip key={g.id} selected={pick === g.id} onClick={() => onPick(g.id)}><GameMark game={g.id} title={g.title} /></Chip>)}
          <Chip selected={pick === 'all'} onClick={() => onPick('all')}>Side by side</Chip>
        </div>
      </header>
      {pick === 'all' ? <SideBySide bundle={bundle} /> : <OneGame bundle={bundle} game={pick} />}
    </div>
  )
}
