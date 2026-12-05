import { useId, useMemo, useState } from 'react'
import { RELATIONSHIP_BOARDS, RELATIONSHIP_LIMIT, canPickRelationship, relationshipPickCounts,
  relationshipPicksFor, relationshipRoster } from '@uma-platform/tiers'
import { matchesEntry } from './Board'
import { sourceLabel, type Edit, type Entry, type PreviewState, type Roster } from './model'
import { CharacterAvatar, type PortraitCatalog } from './previews'

function PickCount({ count }: { count: number }) {
  return <small className="rp-pick-count">Picked by {count}</small>
}

function PortraitPicker({ title, entries, counts, portraits, selection, onSelect, empty }: {
  title: string
  entries: Entry[]
  counts: ReadonlyMap<string, number>
  portraits: PortraitCatalog
  selection: string
  onSelect: (identity: string) => void
  empty: string
}) {
  const [query, setQuery] = useState('')
  const titleId = useId()
  const shown = entries.filter((entry) => matchesEntry(entry, query.trim()))
  return <section className="rp-picker" aria-labelledby={titleId}>
    <header>
      <h3 id={titleId}>{title}</h3>
      <input type="search" aria-label={'Search ' + title.toLowerCase() + ' characters'} placeholder="Search portraits" value={query}
        onChange={(event) => setQuery(event.target.value)} disabled={!entries.length} />
    </header>
    <div className="rp-picker-grid">
      {!shown.length && <p>{entries.length ? 'No matching characters.' : empty}</p>}
      {shown.map((entry) => <button type="button" key={entry.identity} className="rp-picker-card" aria-pressed={selection === entry.identity}
        onClick={() => onSelect(entry.identity)} title={entry.name + ' · ' + sourceLabel(entry.source)}>
        <CharacterAvatar entry={entry} portraits={portraits} />
        <strong>{entry.name}</strong>
        <small>{sourceLabel(entry.source)}</small>
        <PickCount count={counts.get(entry.identity) ?? 0} />
      </button>)}
    </div>
  </section>
}

type Board = typeof RELATIONSHIP_BOARDS[number]['id']

export function Relationships({ roster, state, portraits, edit }: {
  roster: Roster
  state: PreviewState
  portraits: PortraitCatalog
  edit: (edit: Edit) => boolean
}) {
  const [board, setBoard] = useState<Board>('uma')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const ranked = useMemo(() => relationshipRoster(state, roster.entries), [state, roster.entries])
  const eligible = new Map(ranked.map(({ entry }) => [entry.identity, entry]))
  const characters = ranked.filter((row) => row.board === board).map(({ entry }) => entry)
  const subject = characters.find((entry) => entry.identity === from)
  const picks = relationshipPicksFor(state, roster.entries)
  const counts = relationshipPickCounts(picks, new Set(eligible.keys()))
  const selected = picks.filter((pick) => pick.from === from)
  const full = selected.length >= RELATIONSHIP_LIMIT
  const targets = subject && !full ? ranked.filter(({ entry }) => canPickRelationship(picks, { from, to: entry.identity }))
    .sort((a, b) => a.order - b.order || a.spot - b.spot).map(({ entry }) => entry) : []
  const target = targets.find((entry) => entry.identity === to)

  return <section className="rp-board rp-relationships" aria-label="Relationships">
    <header className="rp-board-head"><div><h2>Relationships</h2></div></header>
    <div className="rp-rel-body">
      <div className="rp-band-switch rp-rel-boards" role="group" aria-label="Relationship board">
        {RELATIONSHIP_BOARDS.map(({ id, label }) => <button type="button" key={id} aria-pressed={board === id} onClick={() => {
          setBoard(id)
          setFrom('')
          setTo('')
        }}>{label}</button>)}
      </div>
      <div className="rp-rel-pickers">
        <PortraitPicker key={board} title="Character" entries={characters} counts={counts} portraits={portraits} selection={from}
          empty="No Tier 1–5 characters on this board." onSelect={(identity) => { setFrom(identity); setTo('') }} />
        <div className="rp-rel-editor">
          {subject && <section className="rp-rel-picks" aria-label={'Relationships for ' + subject.name}>
            <header><h3>{subject.name}’s relationships</h3><span>{selected.length} / {RELATIONSHIP_LIMIT}</span></header>
            <ul>
              {selected.map((pick) => {
                const entry = eligible.get(pick.to)
                return <li key={pick.to}>
                  {entry && <CharacterAvatar entry={entry} portraits={portraits} />}
                  <strong>{entry?.name ?? 'Outside Tiers 1–5'}</strong>
                  {entry && <PickCount count={counts.get(entry.identity) ?? 0} />}
                  <button type="button" aria-label={entry ? 'Remove ' + entry.name : 'Remove the parked relationship'}
                    onClick={() => edit({ kind: 'unlink', ...pick })}>Remove</button>
                </li>
              })}
              {Array.from({ length: RELATIONSHIP_LIMIT - selected.length }, (_, i) =>
                <li key={i} data-open="true">Open relationship</li>)}
            </ul>
          </section>}
          <PortraitPicker key={from} title="Choose a relationship" entries={targets} counts={counts}
            portraits={portraits} selection={to} empty={full ? 'Remove a pick to add another.' : subject
              ? 'No other eligible characters.' : 'Choose a character to start.'} onSelect={setTo} />
          <div className="rp-rel-actions">
            <button className="rp-primary" type="button" disabled={full || !subject || !target} onClick={() => {
              if (subject && target && edit({ kind: 'link', from: subject.identity, to: target.identity })) setTo('')
            }}>Add relationship</button>
          </div>
        </div>
      </div>
    </div>
  </section>
}
