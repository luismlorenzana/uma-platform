// Small pieces the design pages share: a bar of done out of all, the lens's legend, a packet's line and a game's mark.
import type { CSSProperties } from 'react'
import { GAME_COLOURS, RAMP, SERIES } from './colour'
import { LENS_STEPS, LENS_WORDS, type GameId, type Lens, type Origin, type Packet } from './data'

/** The chart colours for the mode in effect, as CSS variables the pages read: --design-step-0…3, --design-farm…, --design-series-0…4. */
export function designVars(mode: 'light' | 'dark'): CSSProperties {
  const vars: Record<string, string> = {}
  RAMP[mode].forEach((colour, i) => { vars[`--design-step-${i}`] = colour })
  for (const [game, colour] of Object.entries(GAME_COLOURS[mode])) vars[`--design-${game}`] = colour
  SERIES[mode].forEach((colour, i) => { vars[`--design-series-${i}`] = colour })
  return vars as CSSProperties
}
export const stepColour = (step: number) => `var(--design-step-${step})`
export const gameColour = (game: GameId) => `var(--design-${game})`

/** Done out of all, as a thin bar measured from zero, with the numbers beside it. */
export function DoneBar({ done, total, colour = stepColour(3), label }: { done: number; total: number; colour?: string; label: string }) {
  const share = total ? done / total : 0
  return (
    <span className="flex items-center gap-2" title={`${label}: ${done} of ${total} done`}>
      <span role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}
        className="relative h-1.5 min-w-16 flex-1 overflow-hidden rounded-full bg-sunken">
        <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${share * 100}%`, background: colour }} />
      </span>
      <span className="whitespace-nowrap text-xs tabular-nums text-ink-soft">{done} of {total}</span>
    </span>
  )
}

/** The lens's steps as swatches with their words, and the swatch for a cell it has nothing to say about. */
export function Legend({ lens }: { lens: Lens }) {
  return (
    <ul aria-label={`Colour key: ${LENS_WORDS[lens].label}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-soft">
      {LENS_STEPS[lens].map(({ step, label }) => (
        <li key={label} className="flex items-center gap-1.5"><span className="size-3 rounded-xs" style={{ background: stepColour(step) }} />{label}</li>
      ))}
      <li className="flex items-center gap-1.5"><span className="size-3 rounded-xs border border-dashed border-hairline-strong bg-raised" />{LENS_WORDS[lens].none}</li>
    </ul>
  )
}

/** A game's mark: its colour beside its name, so the colour is never the only sign of which game. */
export function GameMark({ game, title }: { game: GameId; title: string }) {
  return <span className="inline-flex items-center gap-1.5"><span aria-hidden className="size-2.5 rounded-full" style={{ background: gameColour(game) }} />{title}</span>
}

/** One packet: done or open in words and a mark, its number and title, a link to the issue. */
export function PacketLine({ packet }: { packet: Packet }) {
  const done = packet.state === 'closed'
  return (
    <li className="flex items-start gap-2 py-1 text-sm">
      <span aria-hidden className={`mt-1.5 size-2.5 shrink-0 rounded-full ${done ? 'bg-ink-soft' : 'border-2 border-ink-faint'}`} />
      <span className="min-w-0">
        <a href={packet.url} target="_blank" rel="noreferrer" className="font-semibold text-ink underline decoration-hairline-strong underline-offset-2 hover:decoration-accent">
          {packet.repo.split('/')[1]}#{packet.number}
        </a>{' '}
        <span className="text-ink">{packet.title}</span>{' '}
        <span className="text-xs font-semibold text-ink-soft">{done ? 'done' : 'open'}</span>
      </span>
    </li>
  )
}

/** Where a game's export or playthrough came from, as words after its noun: ` from main at #412 (abc1234)`, linked to the merge. */
export function OriginText({ from }: { from: Origin | null | undefined }) {
  if (!from?.branch) return <> from a checkout it didn’t record</>
  const short = from.commit?.slice(0, 7)
  return (
    <> from {from.branch}{from.merge
      ? <> at <a href={from.merge.url} target="_blank" rel="noreferrer" title={from.merge.title} className="underline decoration-hairline-strong underline-offset-2 hover:decoration-accent">#{from.merge.number}</a>{short && <> (<code>{short}</code>)</>}</>
      : short ? <> at <code>{short}</code></> : null}</>
  )
}
