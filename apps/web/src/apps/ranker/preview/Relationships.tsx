import { Fragment, useId, useMemo, useState } from 'react'
import { RELATIONSHIP_BOARDS, RELATIONSHIP_LIMIT, canPickRelationship, relationshipPickCounts,
  relationshipPicksFor, relationshipRoster } from '@uma-platform/tiers'
import { matchesEntry } from './Board'
import { sortRelationshipCandidates, sourceLabel, type Edit, type Entry, type PreviewState, type Roster } from './model'
import { CharacterAvatar, type PortraitCatalog } from './previews'

function PickCount({ count }: { count: number }) {
  return <small className="rp-pick-count">Picked by {count}</small>
}

function PortraitPicker({ title, entries, counts, portraits, selection, onSelect, empty, groupOf }: {
  title: string
  entries: Entry[]
  counts: ReadonlyMap<string, number>
  portraits: PortraitCatalog
  selection: string
  onSelect: (identity: string) => void
  empty: string
  groupOf?: (entry: Entry) => string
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
      {shown.map((entry, index) => {
        const group = groupOf?.(entry), previous = shown[index - 1]
        return <Fragment key={entry.identity}>
          {group && (!previous || group !== groupOf?.(previous)) && <h4 className="rp-picker-group">{group}</h4>}
          <button type="button" className="rp-picker-card" aria-pressed={selection === entry.identity}
            onClick={() => onSelect(entry.identity)} title={entry.name + ' · ' + sourceLabel(entry.source)}>
            <CharacterAvatar entry={entry} portraits={portraits} />
            <strong>{entry.name}</strong>
            <small>{sourceLabel(entry.source)}</small>
            <PickCount count={counts.get(entry.identity) ?? 0} />
          </button>
        </Fragment>
      })}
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
  const eligibleIds = new Set(eligible.keys())
  const characters = ranked.filter((row) => row.board === board).map(({ entry }) => entry)
  const subject = characters.find((entry) => entry.identity === from)
  const picks = relationshipPicksFor(state, roster.entries, eligibleIds)
  const counts = relationshipPickCounts(picks, eligibleIds)
  const selected = picks.filter((pick) => pick.from === from)
  const full = selected.length >= RELATIONSHIP_LIMIT
  const targets = subject && !full ? sortRelationshipCandidates(
    ranked.filter(({ entry }) => canPickRelationship(picks, { from, to: entry.identity })), board, counts).map(({ entry }) => entry) : []
  const sameBoard = new Set(characters.map(({ identity }) => identity))
  const boardLabel = RELATIONSHIP_BOARDS.find(({ id }) => id === board)!.label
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
                const entry = eligible.get(pick.to)!
                return <li key={pick.to}>
                  <CharacterAvatar entry={entry} portraits={portraits} />
                  <strong>{entry.name}</strong>
                  <PickCount count={counts.get(entry.identity) ?? 0} />
                  <button type="button" aria-label={'Remove ' + entry.name}
                    onClick={() => edit({ kind: 'unlink', ...pick })}>Remove</button>
                </li>
              })}
              {Array.from({ length: RELATIONSHIP_LIMIT - selected.length }, (_, i) =>
                <li key={i} data-open="true">Open relationship</li>)}
            </ul>
          </section>}
          <PortraitPicker key={from} title="Choose a relationship" entries={targets} counts={counts}
            groupOf={(entry) => sameBoard.has(entry.identity) ? boardLabel : 'Other boards'}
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
