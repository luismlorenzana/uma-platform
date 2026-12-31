// Uma Design's charts: bars and lines drawn from the numbers the games export and Life's simulator, never typed. Thin marks
// from a zero baseline, recessive grid, a legend for two series or more and the names at the lines' ends for up to four, a
// tooltip on every mark, and the numbers as a table under every chart. Colour follows the series' entity: a game's own colour
// for a game, the series slots in a fixed order inside one game's chart (colour.ts, checked by palette.test.ts).
import { useId, useState, type ReactNode } from 'react'
import type { Chart, GameId } from './data'
import { gameColour } from './parts'

const GAME_IDS: readonly string[] = ['farm', 'quest', 'cyberpunk']
/** The most series one chart draws with its own colours; beyond it the chart becomes small multiples. */
export const MOST_SERIES = 5

/** Each series' colour: a game's own when the series are games, else the game's colour alone, else the slots in order. */
export function coloursOf(chart: Pick<Chart, 'series' | 'game'>): string[] {
  if (chart.series.every((s) => GAME_IDS.includes(s.id))) return chart.series.map((s) => gameColour(s.id as GameId))
  if (chart.series.length === 1) return [chart.game ? gameColour(chart.game) : 'var(--design-step-2)']
  return chart.series.map((_, i) => `var(--design-series-${i})`)
}

/** Round numbers for an axis from zero: about four steps of 1, 2 or 5 times a power of ten. */
export function ticks(max: number, count = 4): number[] {
  if (!(max > 0)) return [0, 1]
  const raw = max / count, power = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 5, 10].map((m) => m * power).find((s) => s >= raw)!
  const top = Math.ceil(max / step - 1e-9) * step
  return Array.from({ length: Math.round(top / step) + 1 }, (_, i) => Math.round(i * step * 1e6) / 1e6)
}
/** Round numbers across a range that needn't start at zero: about five steps of 1, 2 or 5 times a power of ten. */
export function roundTicks(lo: number, hi: number, count = 5): number[] {
  if (!(hi > lo)) return [lo]
  const step = ticks(hi - lo, count)[1]!, out: number[] = []
  for (let t = Math.ceil(lo / step - 1e-9) * step; t <= hi + 1e-9; t += step) out.push(Math.round(t * 1e6) / 1e6)
  return out
}
export const fmt = (n: number | null | undefined, unit?: string): string =>
  n === null || n === undefined ? '—' : `${Number.isInteger(n) ? n : n.toFixed(Math.abs(n) < 10 ? 2 : 1).replace(/\.?0+$/, '')}${unit === '%' ? '%' : unit === '×' ? '×' : ''}`
const maxOf = (chart: Pick<Chart, 'series' | 'band'>) => Math.max(0, ...chart.series.flatMap((s) => s.values.filter((v): v is number => v !== null)), ...(chart.band?.values ?? []).map((r) => r?.[1] ?? 0))
/** The band behind the marks: quiet, under everything, so the games' colours stay the thing you read. */
const BAND = 'var(--color-hairline-strong)'
const bandText = (r: readonly [number, number] | null | undefined, unit?: string) => (r ? `${fmt(r[0], unit)}–${fmt(r[1], unit)}` : '—')
/** Bars with names too long to sit under them lie on their side. */
const lying = (chart: Chart) => chart.x.values.some((v) => String(v).length > 4) || chart.x.values.length * chart.series.length > 24

function Legend({ chart, colours }: { chart: Chart; colours: string[] }) {
  if (chart.series.length < 2 && !chart.band) return null
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-soft" aria-label="Series">
      {chart.series.length > 1 && chart.series.map((s, i) => <li key={s.id} className="flex items-center gap-1.5"><span aria-hidden className="h-2.5 w-2.5 rounded-xs" style={{ background: colours[i] }} />{s.label}</li>)}
      {chart.band && <li className="flex items-center gap-1.5"><span aria-hidden className="h-2.5 w-4 rounded-xs opacity-50" style={{ background: BAND }} />{chart.band.label}</li>}
    </ul>
  )
}

/** Bars on their side, in HTML so long names wrap: one row a category, one thin bar a series. */
function LyingBars({ chart, colours }: { chart: Chart; colours: string[] }) {
  const axis = ticks(maxOf(chart), 3), top = axis.at(-1)!, label = chart.series.length === 1 && chart.x.values.length <= 12
  return (
    <div className="flex flex-col gap-1.5" role="img" aria-label={`${chart.title}: bars by ${chart.x.label.toLowerCase()}`}>
      {chart.x.values.map((x, i) => (
        <div key={String(x)} className="grid grid-cols-[minmax(4rem,10rem)_minmax(0,1fr)] items-center gap-3">
          <span className="text-right text-xs leading-tight text-ink">{x}</span>
          <span className="relative flex flex-col gap-0.5 border-l border-hairline-strong py-0.5">
            {chart.band?.values[i] && <span aria-hidden data-band className="absolute inset-y-0 rounded-xs opacity-50" title={`${x} · ${chart.band.label}: ${bandText(chart.band.values[i], chart.y.unit)}`}
              style={{ left: `calc((100% - ${label ? 3 : 0}rem) * ${chart.band.values[i]![0] / top})`, width: `calc((100% - ${label ? 3 : 0}rem) * ${(chart.band.values[i]![1] - chart.band.values[i]![0]) / top})`, minWidth: 2, background: BAND }} />}
            {chart.series.map((s, k) => {
              const v = s.values[i] ?? null
              return (
                <span key={s.id} className="flex items-center gap-1.5" title={`${x} · ${s.label}: ${fmt(v, chart.y.unit)}`}>
                  <span className="h-2.5 shrink-0 rounded-r-[4px] transition-opacity hover:opacity-80" style={{ width: v === null ? 0 : `calc((100% - ${label ? 3 : 0}rem) * ${v / top})`, minWidth: v ? 2 : 0, background: colours[k] }} />
                  {label && <span className="text-[11px] tabular-nums text-ink-soft">{fmt(v, chart.y.unit)}</span>}
                </span>
              )
            })}
          </span>
        </div>
      ))}
      <div className="grid grid-cols-[minmax(4rem,10rem)_minmax(0,1fr)] gap-3 text-[10px] tabular-nums text-ink-faint">
        <span className="text-right">{chart.y.label}</span>
        <span className="flex justify-between" style={{ width: label ? 'calc(100% - 3rem)' : '100%' }}>{axis.map((t) => <span key={t}>{fmt(t, chart.y.unit)}</span>)}</span>
      </div>
    </div>
  )
}

const W = 600, H = 220, M = { left: 40, right: 16, top: 12, bottom: 36 }

/** Standing bars, for short names (ranks, levels): grouped by category, each 2px apart. */
function StandingBars({ chart, colours }: { chart: Chart; colours: string[] }) {
  const axis = ticks(maxOf(chart)), top = axis.at(-1)!, n = chart.x.values.length, band = (W - M.left - M.right) / n
  const gap = 2, inner = Math.min(28, (band * 0.7 - gap * (chart.series.length - 1)) / chart.series.length)
  const y = (v: number) => H - M.bottom - (v / top) * (H - M.top - M.bottom)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`${chart.title}: bars by ${chart.x.label.toLowerCase()}`}>
      {axis.map((t) => <g key={t}><line x1={M.left} x2={W - M.right} y1={y(t)} y2={y(t)} stroke="var(--color-hairline)" /><text x={M.left - 6} y={y(t) + 3} textAnchor="end" fontSize="12" fill="var(--color-ink-faint)">{fmt(t, chart.y.unit)}</text></g>)}
      {chart.x.values.map((x, i) => {
        const left = M.left + i * band + (band - (inner * chart.series.length + gap * (chart.series.length - 1))) / 2, range = chart.band?.values[i]
        return (
          <g key={String(x)}>
            {range && <rect data-band x={M.left + i * band + band * 0.1} width={band * 0.8} y={y(range[1])} height={Math.max(1, y(range[0]) - y(range[1]))} rx="2" fill={BAND} opacity="0.5"><title>{`${x} · ${chart.band!.label}: ${bandText(range, chart.y.unit)}`}</title></rect>}
            {chart.series.map((s, k) => {
              const v = s.values[i] ?? null
              if (v === null) return null
              const h = Math.max(0, y(0) - y(v)), r = Math.min(4, inner / 2, h)
              const bx = left + k * (inner + gap), by = y(v)
              return <path key={s.id} d={`M${bx},${y(0)} V${by + r} Q${bx},${by} ${bx + r},${by} H${bx + inner - r} Q${bx + inner},${by} ${bx + inner},${by + r} V${y(0)} Z`} fill={colours[k]}><title>{`${x} · ${s.label}: ${fmt(v, chart.y.unit)}`}</title></path>
            })}
            <text x={M.left + i * band + band / 2} y={H - M.bottom + 14} textAnchor="middle" fontSize="12" fill="var(--color-ink-soft)">{x}</text>
          </g>
        )
      })}
      <line x1={M.left} x2={W - M.right} y1={y(0)} y2={y(0)} stroke="var(--color-hairline-strong)" />
      <text x={(W + M.left) / 2} y={H - 4} textAnchor="middle" fontSize="12" fill="var(--color-ink-faint)">{chart.x.label}</text>
    </svg>
  )
}

/** Lines over x, 2px, with a crosshair and every series' value at the x under the pointer. */
function Lines({ chart, colours }: { chart: Chart; colours: string[] }) {
  const [at, setAt] = useState<number | null>(null)
  const clip = useId()
  const values = chart.x.values, n = values.length, numeric = values.every((v) => typeof v === 'number')
  const lo = numeric ? Math.min(...(values as number[])) : 0, hi = numeric ? Math.max(...(values as number[])) : n - 1
  const x = (i: number) => M.left + ((numeric ? (values[i] as number) - lo : i) / Math.max(1e-9, hi - lo)) * (W - M.left - M.right)
  const axis = ticks(maxOf(chart)), top = axis.at(-1)!
  const y = (v: number) => H - M.bottom - (v / top) * (H - M.top - M.bottom)
  const path = (vals: readonly (number | null)[]) => vals.map((v, i) => (v === null ? null : `${i === 0 || vals[i - 1] === null ? 'M' : 'L'}${x(i).toFixed(1)},${y(v).toFixed(1)}`)).filter(Boolean).join(' ')
  const xTicks = numeric ? roundTicks(lo, hi) : values.map((_, i) => i)
  // Names at the lines' ends, for two to four lines whose ends sit well apart; the legend names them otherwise.
  const lastY = chart.series.map((s) => { const v = s.values.filter((n): n is number => n !== null).at(-1); return v === undefined ? null : y(v) })
  const apart = lastY.every((a, i) => a !== null && lastY.every((b, j) => i === j || b === null || Math.abs(a - b) >= 12))
  const ends = chart.series.length <= 4 && chart.series.length > 1 && apart
  const move = (e: React.PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect(), px = ((e.clientX - box.left) / box.width) * W
    let best = 0
    for (let i = 1; i < n; i++) if (Math.abs(x(i) - px) < Math.abs(x(best) - px)) best = i
    setAt(best)
  }
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W + (ends ? 80 : 0)} ${H}`} className="w-full touch-none" role="img" aria-label={`${chart.title}: lines over ${chart.x.label.toLowerCase()}`}
        onPointerMove={move} onPointerDown={move} onPointerLeave={() => setAt(null)}>
        <clipPath id={clip}><rect x={M.left} y={0} width={W - M.left - M.right + 4} height={H} /></clipPath>
        {axis.map((t) => <g key={t}><line x1={M.left} x2={W - M.right} y1={y(t)} y2={y(t)} stroke="var(--color-hairline)" /><text x={M.left - 6} y={y(t) + 3} textAnchor="end" fontSize="12" fill="var(--color-ink-faint)">{fmt(t, chart.y.unit)}</text></g>)}
        {xTicks.map((t) => {
          const i = numeric ? values.findIndex((v) => v === t) : t
          const px = numeric ? M.left + ((t - lo) / Math.max(1e-9, hi - lo)) * (W - M.left - M.right) : x(i)
          return <text key={t} x={px} y={H - M.bottom + 14} textAnchor="middle" fontSize="12" fill="var(--color-ink-soft)">{numeric ? t : values[i]}</text>
        })}
        <line x1={M.left} x2={W - M.right} y1={y(0)} y2={y(0)} stroke="var(--color-hairline-strong)" />
        <text x={(W + M.left) / 2} y={H - 4} textAnchor="middle" fontSize="12" fill="var(--color-ink-faint)">{chart.x.label}</text>
        <g clipPath={`url(#${clip})`}>
          {chart.band?.values.map((r, i) => {
            if (!r) return null
            const from = i === 0 ? x(i) : (x(i - 1) + x(i)) / 2, to = i === n - 1 ? x(i) : (x(i) + x(i + 1)) / 2
            return <rect key={i} data-band x={from} width={Math.max(1, to - from)} y={y(r[1])} height={Math.max(1, y(r[0]) - y(r[1]))} fill={BAND} opacity="0.5" />
          })}
          {chart.series.map((s, k) => <path key={s.id} d={path(s.values)} fill="none" stroke={colours[k]} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />)}
        </g>
        {ends && chart.series.map((s, k) => {
          const last = s.values.map((v, i) => [v, i] as const).filter(([v]) => v !== null).at(-1)
          return last ? <text key={s.id} x={x(last[1]) + 6} y={y(last[0]!) + 3} fontSize="12" fill="var(--color-ink)">{s.label}</text> : null
        })}
        {at !== null && (
          <g>
            <line x1={x(at)} x2={x(at)} y1={M.top} y2={y(0)} stroke="var(--color-ink-faint)" strokeDasharray="3 3" />
            {chart.series.map((s, k) => { const v = s.values[at]; return v === null || v === undefined ? null : <circle key={s.id} cx={x(at)} cy={y(v)} r="4" fill={colours[k]} stroke="var(--color-panel)" strokeWidth="2" /> })}
          </g>
        )}
      </svg>
      {at !== null && (
        <div role="status" className="pointer-events-none absolute top-1 rounded-sm bg-raised px-2 py-1 text-xs shadow-2"
          style={{ left: `${Math.min(70, (x(at) / (W + (ends ? 80 : 0))) * 100)}%` }}>
          <p className="font-semibold">{chart.x.label} {String(values[at])}</p>
          {chart.series.map((s, k) => <p key={s.id} className="flex items-center gap-1.5 tabular-nums"><span className="h-2 w-2 rounded-full" style={{ background: colours[k] }} />{s.label}: {fmt(s.values[at], chart.y.unit)}</p>)}
          {chart.band?.values[at] && <p className="tabular-nums text-ink-soft">{chart.band.label}: {bandText(chart.band.values[at], chart.y.unit)}</p>}
        </div>
      )}
    </div>
  )
}

/** The numbers under a chart, as a table: what a screen reader reads, and what to check a bar against. */
function Numbers({ chart }: { chart: Chart }) {
  return (
    <details className="text-xs">
      <summary className="cursor-pointer text-ink-soft">The numbers</summary>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full text-left tabular-nums">
          <thead><tr className="border-b border-hairline"><th scope="col" className="py-1 pr-3 font-semibold">{chart.x.label}</th>{chart.series.map((s) => <th key={s.id} scope="col" className="py-1 pr-3 font-semibold">{s.label}{chart.y.unit ? ` (${chart.y.unit})` : ''}</th>)}{chart.band && <th scope="col" className="py-1 pr-3 font-semibold">{chart.band.label}</th>}</tr></thead>
          <tbody>{chart.x.values.map((x, i) => <tr key={String(x)} className="border-b border-hairline last:border-0"><th scope="row" className="py-1 pr-3 font-normal">{x}</th>{chart.series.map((s) => <td key={s.id} className="py-1 pr-3">{fmt(s.values[i], chart.y.unit)}</td>)}{chart.band && <td className="py-1 pr-3 text-ink-soft">{bandText(chart.band.values[i], chart.y.unit)}</td>}</tr>)}</tbody>
        </table>
      </div>
    </details>
  )
}

/** Faceted bars as one table: the names down the left, a column of bars a series, each on its own scale from zero, with its
 * value beside each bar. The chart's unit is its first series' (a share won); the others are counts (rounds, turns). */
function FacetBars({ chart }: { chart: Chart }) {
  const colour = coloursOf({ series: [chart.series[0]!], game: chart.game })[0]!
  const tops = chart.series.map((s) => ticks(maxOf({ series: [s] }), 2).at(-1)!)
  const unit = (k: number) => (k === 0 ? chart.y.unit : undefined)
  return (
    <div className="overflow-x-auto" role="img" aria-label={`${chart.title}: ${chart.series.map((s) => s.label).join(', ')}, by ${chart.x.label.toLowerCase()}`}>
      <table className="w-full min-w-[18rem] border-separate border-spacing-x-3 border-spacing-y-1 text-xs">
        <thead><tr><td />{chart.series.map((s, k) => <th key={s.id} scope="col" className="text-left font-semibold text-ink-soft">{s.label}{unit(k) ? ` (${unit(k)})` : ''}</th>)}</tr></thead>
        <tbody>{chart.x.values.map((x, i) => (
          <tr key={String(x)}>
            <th scope="row" className="w-[1%] whitespace-nowrap text-right font-normal text-ink">{x}</th>
            {chart.series.map((s, k) => {
              const v = s.values[i] ?? null
              return (
                <td key={s.id} title={`${x} · ${s.label}: ${fmt(v, unit(k))}`}>
                  <span className="flex min-w-28 items-center gap-1.5 border-l border-hairline-strong">
                    <span className="h-2.5 shrink-0 rounded-r-[4px]" style={{ width: v ? `calc((100% - 3rem) * ${v / tops[k]!})` : 0, minWidth: v ? 2 : 0, background: colour }} />
                    <span className="tabular-nums text-ink-soft">{fmt(v, unit(k))}</span>
                  </span>
                </td>
              )
            })}
          </tr>
        ))}</tbody>
      </table>
    </div>
  )
}

/** One chart drawn, without its card: bars or lines, or one small chart a series when it's faceted or has too many. */
export function Plot({ chart }: { chart: Chart }) {
  if (chart.kind === 'bar' && (chart.facet || chart.series.length > MOST_SERIES)) return <FacetBars chart={chart} />
  if (chart.facet || chart.series.length > MOST_SERIES) {
        return (
      <div className="grid gap-4 sm:grid-cols-2">
        {chart.series.map((s, i) => {
          // The chart's unit is its first series' (a share won); the others are counts (rounds, turns).
          const unit = i === 0 ? chart.y.unit : undefined
          return (
            <div key={s.id} className="flex flex-col gap-1">
              <p className="text-xs font-semibold text-ink-soft">{s.label}{unit ? ` (${unit})` : ''}</p>
              <Plot chart={{ ...chart, facet: false, series: [s], y: { label: s.label, ...(unit && { unit }) } }} />
            </div>
          )
        })}
      </div>
    )
  }
  const colours = coloursOf(chart)
  return (
    <div className="flex flex-col gap-2">
      <Legend chart={chart} colours={colours} />
      {chart.kind === 'line' ? <Lines chart={chart} colours={colours} /> : lying(chart) ? <LyingBars chart={chart} colours={colours} /> : <StandingBars chart={chart} colours={colours} />}
    </div>
  )
}

/** A chart in its card: its title, where its numbers come from, the chart, its note and its numbers. */
export function ChartCard({ chart, kicker }: { chart: Chart; kicker?: ReactNode }) {
  return (
    <figure className="flex min-w-0 flex-col gap-3 rounded-lg bg-panel p-4 shadow-1">
      <figcaption className="flex flex-col gap-0.5">
        {kicker && <span className="text-[11px] font-bold uppercase tracking-wide text-ink-faint">{kicker}</span>}
        <span className="font-display font-bold leading-snug">{chart.title}</span>
        <a href={chart.spec.url} target="_blank" rel="noreferrer" className="text-xs text-ink-soft underline decoration-hairline-strong underline-offset-2 hover:decoration-accent">
          {chart.spec.path} · {chart.spec.label}
        </a>
      </figcaption>
      <Plot chart={chart} />
      {chart.note && <p className="text-xs text-ink-soft">{chart.note}</p>}
      <Numbers chart={chart} />
    </figure>
  )
}
