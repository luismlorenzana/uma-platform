// The four pillars side by side: the games across, the pillars down, each cell coloured by how deep its docs go or how many
// of its packets are done, with what plays and the biggest gap in words. A cell opens into the review's full words and
// its packets.
import { Chip } from '@luismlorenzana/uma-kit/ui'
import type { ReactNode } from 'react'
import { Inline } from './Inline'
import { cellStep, DEPTH_WORD, LENS_WORDS, plainText, progress, unplaced, type Cell, type DesignBundle, type Game, type Lens, type PillarId } from './data'
import { DoneBar, gameColour, GameMark, Legend, PacketLine, stepColour } from './parts'

function CellButton({ game, cell, pillar, lens, onOpen }: { game: Game; cell: Cell; pillar: string; lens: Lens; onOpen: () => void }) {
  const step = cellStep(game, cell, lens)
  const { done, total } = progress(game, cell)
  const depth = cell.depth ? `${DEPTH_WORD[cell.depth]} docs` : 'Docs not rated'
  return (
    <button type="button" onClick={onOpen} title={`${game.title} · ${pillar}: ${depth}; ${done} of ${total} packets done. Open for the details.`}
      className="flex h-full w-full flex-col gap-2 rounded-md border-t-8 p-3 text-left shadow-1 transition hover:shadow-2 focus-visible:outline-2 focus-visible:outline-accent"
      style={step === null
        ? { borderTopColor: 'var(--color-hairline-strong)', borderTopStyle: 'dashed', background: 'var(--color-raised)' }
        : { borderTopColor: stepColour(step), background: `color-mix(in oklab, ${stepColour(step)} 22%, var(--color-panel))` }}>
      <span className="flex flex-wrap items-center justify-between gap-2">
        <span className="rounded-full bg-panel px-2 py-0.5 text-xs font-bold text-ink shadow-1">{cell.depth ? DEPTH_WORD[cell.depth] : 'Not rated'}</span>
        <span className="text-xs tabular-nums text-ink-soft">{total ? `${done} of ${total} done` : 'No packets'}</span>
      </span>
      {cell.plays && <span className="line-clamp-3 text-sm text-ink"><span className="font-semibold">Plays: </span>{plainText(cell.plays)}</span>}
      {cell.gaps && <span className="line-clamp-3 text-sm text-ink-soft"><span className="font-semibold text-ink">Gap: </span>{plainText(cell.gaps)}</span>}
    </button>
  )
}

function Words({ title, children }: { title: string; children: ReactNode }) {
  return <section className="flex flex-col gap-1"><h3 className="text-xs font-bold uppercase tracking-wide text-ink-soft">{title}</h3><div className="text-sm leading-relaxed text-ink">{children}</div></section>
}

/** A cell's full words and its packets: what the Sheet shows. */
export function CellDetail({ game, pillar, bundle }: { game: Game; pillar: PillarId; bundle: DesignBundle }) {
  const cell = game.cells[pillar]
  const { done, total, packets } = progress(game, cell)
  const others = bundle.games.filter((g) => g.id !== game.id)
  return (
    <div className="flex flex-col gap-4 pb-4">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span className="rounded-full bg-sunken px-2.5 py-0.5 font-bold">{cell.depth ? `${DEPTH_WORD[cell.depth]} docs` : 'Docs not rated'}</span>
        <span className="min-w-48 flex-1"><DoneBar done={done} total={total} colour={gameColour(game.id)} label={`${game.title}'s packets for this pillar`} /></span>
      </div>
      {cell.canon && <Words title="The canon’s direction"><Inline text={cell.canon} /></Words>}
      {cell.docs && <Words title="Its docs"><Inline text={cell.docs} /></Words>}
      {cell.plays && <Words title="What plays"><Inline text={cell.plays} /></Words>}
      {cell.gaps && <Words title="The biggest gap"><Inline text={cell.gaps} /></Words>}
      {cell.ranked.length > 0 && <Words title="The gaps, ranked"><ol className="list-decimal space-y-1 pl-5">{cell.ranked.map((g, i) => <li key={i}><Inline text={g} /></li>)}</ol></Words>}
      {cell.alike && <Words title="Does it play like another game’s?"><Inline text={cell.alike} /></Words>}
      <Words title={`Packets (${done} of ${total} done)`}>
        {packets.length ? <ul>{packets.map((p) => <PacketLine key={p.number} packet={p} />)}</ul> : <p className="text-ink-soft">No packet is filed under this pillar.</p>}
      </Words>
      <Words title="The same pillar in the other games">
        <ul className="flex flex-col gap-1">{others.map((g) => {
          const c = g.cells[pillar], p = progress(g, c)
          return <li key={g.id} className="flex flex-wrap items-center gap-2"><GameMark game={g.id} title={g.title} /><span className="text-ink-soft">· {c.depth ? DEPTH_WORD[c.depth] : 'Not rated'} · {p.done} of {p.total} done</span></li>
        })}</ul>
      </Words>
      {game.review && <p className="text-xs text-ink-soft">From <a href={game.review.url} target="_blank" rel="noreferrer" className="underline underline-offset-2">{game.review.title}</a>{game.review.date ? `, ${game.review.date}` : ''}.</p>}
    </div>
  )
}

export function PillarsView({ bundle, lens, onLens, onOpen }: { bundle: DesignBundle; lens: Lens; onLens: (lens: Lens) => void; onOpen: (game: Game, pillar: PillarId) => void }) {
  const all = [...bundle.games.flatMap((g) => g.packets), ...bundle.shared]
  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-2">
        <h2 className="font-display text-xl font-bold">The four pillars, side by side</h2>
        <p className="max-w-3xl text-sm text-ink-soft">
          Each game’s bonds, the place you run, the fight and the bigger mode: how deep its docs go, what plays and its biggest gap, from each game’s own review, with
          the packets of {bundle.milestone ?? 'the milestone'} filed under each. Open a cell for the details.
        </p>
        <div className="max-w-md"><DoneBar done={all.filter((p) => p.state === 'closed').length} total={all.length} label={`Packets done across the games and the shared packages, ${bundle.milestone ?? ''}`} /></div>
      </header>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <div role="group" aria-label="Colour the cells by" className="flex items-center gap-2">
          <span className="text-xs font-semibold text-ink-soft">Colour by</span>
          {(['depth', 'progress'] as const).map((l) => <Chip key={l} selected={lens === l} onClick={() => onLens(l)}>{LENS_WORDS[l].label}</Chip>)}
        </div>
        <Legend lens={lens} />
      </div>
      {/* A phone: each pillar in turn, the three games stacked under it. */}
      <div className="flex flex-col gap-5 md:hidden">
        <ul className="flex flex-col gap-2">{bundle.games.map((g) => (
          <li key={g.id} className="rounded-md bg-panel p-3 shadow-1">
            <span className="font-display font-bold"><GameMark game={g.id} title={g.title} /></span>
            <DoneBar done={g.packets.filter((p) => p.state === 'closed').length} total={g.packets.length} colour={gameColour(g.id)} label={`${g.title}'s packets`} />
            {g.review && <a href={g.review.url} target="_blank" rel="noreferrer" className="text-xs text-ink-soft underline underline-offset-2">{g.review.title}</a>}
          </li>
        ))}</ul>
        {bundle.pillars.map((pillar) => (
          <section key={pillar.id} className="flex flex-col gap-2">
            <h3 className="font-display text-lg font-bold">{pillar.title}</h3>
            {bundle.games.map((g) => (
              <div key={g.id} className="flex flex-col gap-1">
                <span className="text-sm font-semibold"><GameMark game={g.id} title={g.title} /></span>
                <CellButton game={g} cell={g.cells[pillar.id]} pillar={pillar.title} lens={lens} onOpen={() => onOpen(g, pillar.id)} />
              </div>
            ))}
          </section>
        ))}
      </div>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[46rem] table-fixed border-separate border-spacing-2">
          <caption className="sr-only">The four pillars of each game: docs depth, what plays, the biggest gap and packets done</caption>
          <colgroup><col className="w-32 lg:w-40" />{bundle.games.map((g) => <col key={g.id} />)}</colgroup>
          <thead>
            <tr>
              <td />
              {bundle.games.map((g) => (
                <th key={g.id} scope="col" className="px-1 pb-1 text-left align-top">
                  <span className="flex flex-col gap-1.5">
                    <span className="font-display text-lg font-bold"><GameMark game={g.id} title={g.title} /></span>
                    <DoneBar done={g.packets.filter((p) => p.state === 'closed').length} total={g.packets.length} colour={gameColour(g.id)} label={`${g.title}'s packets`} />
                    {g.review
                      ? <a href={g.review.url} target="_blank" rel="noreferrer" className="text-xs font-normal text-ink-soft underline underline-offset-2">{g.review.title}</a>
                      : <span className="text-xs font-normal text-ink-faint">No review yet</span>}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {bundle.pillars.map((pillar) => (
              <tr key={pillar.id}>
                <th scope="row" className="px-1 text-left align-top">
                  <span className="font-display text-base font-bold">{pillar.title}</span>
                </th>
                {bundle.games.map((g) => (
                  <td key={g.id} className="h-px align-top">
                    <CellButton game={g} cell={g.cells[pillar.id]} pillar={pillar.title} lens={lens} onOpen={() => onOpen(g, pillar.id)} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {bundle.games.map((g) => (
          <div key={g.id} className="rounded-lg bg-panel p-4 shadow-1">
            <h3 className="font-display font-bold"><GameMark game={g.id} title={g.title} /> · across the pillars</h3>
            {unplaced(g.packets).length ? <ul className="mt-2">{unplaced(g.packets).map((p) => <PacketLine key={p.number} packet={p} />)}</ul>
              : <p className="mt-2 text-sm text-ink-soft">Every packet is under a pillar.</p>}
          </div>
        ))}
        <div className="rounded-lg bg-panel p-4 shadow-1">
          <h3 className="font-display font-bold">The shared packages</h3>
          {bundle.shared.length ? <ul className="mt-2">{bundle.shared.map((p) => <PacketLine key={p.number} packet={p} />)}</ul>
            : <p className="mt-2 text-sm text-ink-soft">No shared packet in this milestone.</p>}
        </div>
      </section>
      <p className="text-xs text-ink-soft">Built {new Date(bundle.builtAt).toLocaleString()} from each game’s docs on GitHub and the packets’ state then.</p>
    </div>
  )
}
