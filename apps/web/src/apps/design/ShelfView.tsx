// The reference shelf: docs/ecosystem/place.md's research as cards. Each game's loop side by side, the patterns by kind,
// what goes wrong, and the rules all three follow. Other games appear only as their names and a link to look them up;
// nothing of theirs is hosted here.
import { Chip } from '@luismlorenzana/uma-kit/ui'
import { useState } from 'react'
import { Inline } from './Inline'
import type { DesignBundle, GameId, PatternGroup, Shelf, ShelfEntry } from './data'
import { GameMark } from './parts'

const GROUPS: readonly { id: PatternGroup | 'all'; label: string }[] = [
  { id: 'all', label: 'All patterns' }, { id: 'upkeep', label: 'Upkeep' }, { id: 'gathering', label: 'Gathering' }, { id: 'crosslink', label: 'How the parts feed each other' },
]
const GROUP_WORD: Readonly<Record<PatternGroup, string>> = { upkeep: 'Upkeep', gathering: 'Gathering', crosslink: 'Cross-link' }

function SeenIn({ entry }: { entry: ShelfEntry }) {
  if (!entry.seenIn.length) return null
  return (
    <p className="mt-auto flex flex-wrap gap-1.5 pt-2 text-xs">
      <span className="text-ink-soft">Seen in</span>
      {entry.seenIn.map((g) => (
        <a key={g.name} href={g.url} target="_blank" rel="noreferrer" title={`Look up ${g.name} (opens Wikipedia)`}
          className="rounded-full border border-hairline-strong px-2 py-0.5 text-ink-soft hover:border-accent hover:text-ink">{g.name} ↗</a>
      ))}
    </p>
  )
}

function Card({ entry, kicker }: { entry: ShelfEntry; kicker: string }) {
  return (
    <article className="flex flex-col gap-1 rounded-lg bg-panel p-4 shadow-1">
      <span className="text-[11px] font-bold uppercase tracking-wide text-ink-faint">{kicker}</span>
      <h4 className="font-display text-base font-bold">{entry.name}</h4>
      <p className="text-sm text-ink"><Inline text={entry.what} /></p>
      <SeenIn entry={entry} />
    </article>
  )
}

function Loops({ shelf, bundle }: { shelf: Shelf; bundle: DesignBundle }) {
  const games = bundle.games.filter((g) => shelf.loops.games[g.id] !== undefined)
  if (!games.length) return null
  return (
    <section className="flex flex-col gap-3">
      <h3 className="font-display text-lg font-bold">Each game’s loop, side by side</h3>
      <div className="overflow-x-auto rounded-lg bg-panel shadow-1">
        <table className="w-full min-w-[52rem] table-fixed text-left text-sm">
          <caption className="sr-only">Each game’s stores, upkeep, gathering, and what they give bonds, the fight and the bigger mode</caption>
          <colgroup><col className="w-36" />{games.map((g) => <col key={g.id} />)}</colgroup>
          <thead><tr className="border-b border-hairline">
            <td />
            {games.map((g) => (
              <th key={g.id} scope="col" className="px-3 py-3 align-bottom">
                <span className="font-display font-bold"><GameMark game={g.id} title={g.title} /></span>
                <span className="block text-xs font-normal text-ink-soft">{shelf.loops.games[g.id as GameId]}</span>
              </th>
            ))}
          </tr></thead>
          <tbody>{shelf.loops.rows.map((row) => (
            <tr key={row.aspect} className="border-b border-hairline align-top last:border-0">
              <th scope="row" className="px-3 py-3 font-semibold">{row.aspect}</th>
              {games.map((g) => <td key={g.id} className="px-3 py-3 leading-relaxed">{row.games[g.id] ? <Inline text={row.games[g.id]!} /> : <span className="text-ink-faint">—</span>}</td>)}
            </tr>
          ))}</tbody>
        </table>
      </div>
    </section>
  )
}

export function ShelfView({ bundle }: { bundle: DesignBundle }) {
  const [group, setGroup] = useState<PatternGroup | 'all'>('all')
  const shelf = bundle.shelf
  if (!shelf) return <p className="text-ink-soft">The shelf is empty: the bundle was built without docs/ecosystem/place.md.</p>
  const patterns = shelf.patterns.filter((p) => group === 'all' || p.group === group)
  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h2 className="font-display text-xl font-bold">The reference shelf</h2>
        <p className="max-w-3xl text-sm text-ink-soft">
          What other games do with upkeep and gathering, and how the three parts feed each other: patterns to learn from, never to copy.
          From <a href={shelf.source.url} target="_blank" rel="noreferrer" className="underline underline-offset-2">{shelf.source.title}</a>.
        </p>
        {shelf.short.length > 0 && (
          <ul className="grid max-w-5xl gap-2 sm:grid-cols-2">{shelf.short.map((s, i) => <li key={i} className="rounded-md bg-sunken px-3 py-2 text-sm"><Inline text={s} /></li>)}</ul>
        )}
      </header>
      <Loops shelf={shelf} bundle={bundle} />
      <section className="flex flex-col gap-3">
        <h3 className="font-display text-lg font-bold">Patterns ({shelf.patterns.length})</h3>
        <div role="group" aria-label="Show patterns" className="flex flex-wrap gap-2">
          {GROUPS.map((g) => <Chip key={g.id} selected={group === g.id} onClick={() => setGroup(g.id)}>{g.label}</Chip>)}
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{patterns.map((p) => <Card key={`${p.group}.${p.name}`} entry={p} kicker={GROUP_WORD[p.group]} />)}</div>
      </section>
      <section className="flex flex-col gap-3">
        <h3 className="font-display text-lg font-bold">What goes wrong ({shelf.pitfalls.length})</h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{shelf.pitfalls.map((p) => <Card key={p.name} entry={p} kicker="Pitfall" />)}</div>
      </section>
      <section className="flex flex-col gap-3">
        <h3 className="font-display text-lg font-bold">The rules for all three games</h3>
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">{shelf.rules.map((r, i) => (
          <li key={i} className="flex gap-3 rounded-lg bg-panel p-4 shadow-1">
            <span className="font-display text-2xl font-bold tabular-nums text-ink-faint">{i + 1}</span>
            <span className="text-sm"><Inline text={r} /></span>
          </li>
        ))}</ol>
      </section>
      {shelf.shared.length > 0 && (
        <section className="flex flex-col gap-3">
          <h3 className="font-display text-lg font-bold">What the shared packages give</h3>
          <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{shelf.shared.map((s) => (
            <div key={s.name} className="rounded-lg bg-sunken p-3"><dt className="font-semibold">{s.name}</dt><dd className="text-sm text-ink-soft"><Inline text={s.what} /></dd></div>
          ))}</dl>
        </section>
      )}
    </div>
  )
}
