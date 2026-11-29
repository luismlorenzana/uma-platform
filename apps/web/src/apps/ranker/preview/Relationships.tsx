
import { useId, useState } from 'react'
import { RELATIONSHIP_LIMIT } from '@uma-platform/tiers'
import { matchesEntry } from './Board'
import { relationshipCharacters, SHARED_LANES, sourceLabel, type Edit, type Entry, type Lane, type PreviewState, type Roster } from './model'
import { CharacterAvatar, type PortraitCatalog } from './previews'

function PortraitPicker({ title, entries, portraits, selection, onSelect, empty }: {
  title: string
  entries: Entry[]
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
      <input type="search" aria-label={`Search ${title.toLowerCase()} characters`} placeholder="Search portraits" value={query}
        onChange={(event) => setQuery(event.target.value)} disabled={!entries.length} />
    </header>
    <div className="rp-picker-grid">
      {!shown.length && <p>{entries.length ? 'No matching characters.' : empty}</p>}
      {shown.map((entry) => <button type="button" key={entry.identity} className="rp-picker-card" aria-pressed={selection === entry.identity}
        onClick={() => onSelect(entry.identity)} title={`${entry.name} · ${sourceLabel(entry.source)}`}>
        <CharacterAvatar entry={entry} portraits={portraits} />
        <strong>{entry.name}</strong>
        <small>{sourceLabel(entry.source)}</small>
      </button>)}
    </div>
  </section>
}

export function Relationships({ roster, state, portraits, edit }: {
  roster: Roster
  state: PreviewState
  portraits: PortraitCatalog
  edit: (edit: Edit) => boolean
}) {
  const [lane, setLane] = useState<Lane>('uma')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const characters = relationshipCharacters(roster, state, lane)
  const subject = characters.find((entry) => entry.identity === from)
  const active = new Map(characters.map((entry) => [entry.identity, entry]))
  const saved = state.links.filter((link) => link.lane === lane && link.from === from)
  const picks = saved.flatMap((link) => {
    const entry = active.get(link.to)
    return entry ? [{ link, entry }] : []
  })
  const full = saved.length >= RELATIONSHIP_LIMIT
  const targets = subject ? characters.filter((entry) => entry.identity !== from && entry.source === subject.source &&
    !saved.some((link) => link.to === entry.identity)) : []
  const target = targets.find((entry) => entry.identity === to)

  return <section className="rp-board rp-relationships" aria-label="Relationships">
    <header className="rp-board-head"><div><h2>Relationships</h2><p>Choose up to five characters from the same franchise and board.</p></div></header>
    <div className="rp-rel-body">
      <div className="rp-band-switch rp-rel-boards" role="group" aria-label="Relationship board">
        {SHARED_LANES.map(({ id, label }) => <button type="button" key={id} aria-pressed={lane === id} onClick={() => {
          setLane(id)
          setFrom('')
          setTo('')
        }}>{label}</button>)}
      </div>
      <div className="rp-rel-pickers">
        <PortraitPicker key={lane} title="Character" entries={characters} portraits={portraits} selection={from}
          empty="No ranked characters on this board." onSelect={(identity) => { setFrom(identity); setTo('') }} />
        <div className="rp-rel-editor">
          {subject && <section className="rp-rel-picks" aria-label={`Relationships for ${subject.name}`}>
            <header><h3>{subject.name}’s relationships</h3><span>{saved.length} / {RELATIONSHIP_LIMIT}</span></header>
            {picks.length === 0 && <p>No picks in Tiers 1–5.</p>}
            {picks.length > 0 && <ul>
              {picks.map(({ link, entry }) => <li key={link.to}>
                <CharacterAvatar entry={entry} portraits={portraits} />
                <strong>{entry.name}</strong>
                <button type="button" aria-label={`Remove ${entry.name}`} onClick={() => edit({ kind: 'unlink', ...link })}>Remove</button>
              </li>)}
            </ul>}
            {saved.length > picks.length && <p>{saved.length - picks.length} saved outside Tiers 1–5.</p>}
          </section>}
          <PortraitPicker key={`${lane}/${from}`} title="Choose a relationship" entries={full ? [] : targets}
            portraits={portraits} selection={to} empty={full ? 'Remove a pick to add another.' : subject
              ? 'No other eligible characters from this franchise.' : 'Choose a character to start.'} onSelect={setTo} />
          <div className="rp-rel-actions">
            <button className="rp-primary" type="button" disabled={full || !subject || !target} onClick={() => {
              if (subject && target && edit({ kind: 'link', lane, from: subject.identity, to: target.identity })) setTo('')
            }}>Add relationship</button>
          </div>
        </div>
      </div>
    </div>
  </section>
}
