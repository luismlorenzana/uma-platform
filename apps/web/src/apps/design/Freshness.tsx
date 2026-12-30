// How old the page is, beside each game's latest merge into main (#481): a page built before the games' latest work says so,
// in words and a mark, never colour alone. The latest merges come from GitHub through the owner's browser (data.ts, loadMerges);
// without them the strip falls back on the merges the bundle saw when it was built.
import { ago, behind, standing, type DesignBundle, type GameId, type LiveMerges, type Origin } from './data'
import { GameMark, OriginText } from './parts'

/** Each game's merges from GitHub: loading (absent), read, or unreadable ('error'). */
export type LiveState = Partial<Record<GameId, LiveMerges | 'error'>>

/** How far behind main a part is, in words: current, n merges behind, or nothing when it can't be told. */
function Behind({ from, live }: { from: Origin | null | undefined; live: LiveMerges | null }) {
  const n = behind(from, live)
  if (n === null) return null
  return <span className="font-semibold">{n === 0 ? ', the latest' : `, ${n} behind`}</span>
}

export function Freshness({ bundle, live, now = Date.now() }: { bundle: DesignBundle; live: LiveState; now?: number }) {
  const rows = bundle.games.map((game) => {
    const got = live[game.id], merges = got && got !== 'error' ? got : null
    return { game, merges, error: got === 'error', loading: got === undefined, stand: standing(bundle.builtAt, merges, game.main),
      charts: bundle.mechanics?.games.find((g) => g.id === game.id)?.export ?? null, screens: bundle.screens?.games.find((g) => g.id === game.id) ?? null }
  })
  const since = rows.reduce((n, r) => n + (r.stand.since ?? 0), 0), more = rows.some((r) => r.stand.more)
  const allRead = rows.every((r) => r.stand.live)
  // A merge can land after a part was made but before the page was finished: that part is behind though none came since.
  const partsBehind = rows.some((r) => [r.charts?.from, r.screens?.from].some((from) => (behind(from, r.merges) ?? 0) > 0))
  return (
    <section aria-label="How old this page is" className="rounded-lg bg-panel px-4 py-3 shadow-1">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="text-sm">
          <span className="font-semibold text-ink">Built {ago(bundle.builtAt, now)}</span>{' '}
          <span className="text-ink-soft">({new Date(bundle.builtAt).toLocaleString()})</span>
        </p>
        <p role="status" className="text-sm font-semibold text-ink">
          {since > 0 ? <><span aria-hidden>⚠ </span>Out of date: {since}{more ? '+' : ''} merge{since === 1 && !more ? '' : 's'} since it was built</>
            : partsBehind ? <><span aria-hidden>⚠ </span>Behind: some charts or screens miss a game’s latest merge</>
              : allRead ? <><span aria-hidden>✓ </span>Up to date with each game’s main</> : null}
        </p>
      </div>
      <ul className="mt-2 grid gap-x-6 gap-y-2 text-xs text-ink-soft md:grid-cols-3">
        {rows.map(({ game, stand, error, loading, merges, charts, screens }) => (
          <li key={game.id} className="flex flex-col gap-0.5">
            <span className="text-sm font-semibold text-ink"><GameMark game={game.id} title={game.title} /></span>
            <span>
              {stand.latest
                ? <>Latest merge <a href={stand.latest.url} target="_blank" rel="noreferrer" className="font-semibold text-ink underline decoration-hairline-strong underline-offset-2 hover:decoration-accent">#{stand.latest.number}</a>, {ago(stand.latest.mergedAt, now)}</>
                : 'No merge seen yet'}
              {loading && <> · asking GitHub…</>}
            </span>
            {stand.since !== null && <span className="font-semibold text-ink">{stand.since === 0 ? 'None since this page' : `${stand.since}${stand.more ? '+' : ''} since this page`}</span>}
            {error && <span>GitHub couldn’t be read: that’s the latest when the page was built</span>}
            <span>Charts{charts ? <><OriginText from={charts.from} /><Behind from={charts.from} live={merges} /></> : ' not exported yet'}</span>
            <span>Screens{screens?.at ? <><OriginText from={screens.from} /><Behind from={screens.from} live={merges} /></> : ' not recorded yet'}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
