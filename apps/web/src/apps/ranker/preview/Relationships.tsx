
import { useId, useState } from 'react'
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
  const links = state.links.filter((link) => link.lane === lane && active.has(link.from) && active.has(link.to))
  const outgoing = links.filter((link) => link.from === from)
  const incoming = links.filter((link) => link.to === from)
  const targets = subject ? characters.filter((entry) => entry.identity !== from && entry.source === subject.source &&
    !outgoing.some((link) => link.to === entry.identity)) : []
  const target = targets.find((entry) => entry.identity === to)

  return <section className="rp-board rp-relationships" aria-label="Relationships">
    <header className="rp-board-head"><div><h2>Relationships</h2><p>Tiers 1–5 · Directed links within a franchise</p></div></header>
    <div className="rp-rel-body">
      <div className="rp-band-switch rp-rel-boards" role="group" aria-label="Relationship board">
        {SHARED_LANES.map(({ id, label }) => <button type="button" key={id} aria-pressed={lane === id} onClick={() => {
          setLane(id)
          setFrom('')
          setTo('')
        }}>{label}</button>)}
      </div>
      <div className="rp-rel-pickers">
        <PortraitPicker key={lane} title="From" entries={characters} portraits={portraits} selection={from}
          empty="No ranked characters on this board." onSelect={(identity) => { setFrom(identity); setTo('') }} />
        <PortraitPicker key={`${lane}/${from}`} title="To" entries={targets} portraits={portraits} selection={to}
          empty={subject ? 'No eligible characters from this franchise.' : 'Choose a source character first.'} onSelect={setTo} />
      </div>
      <div className="rp-rel-actions">
        {subject && <p><strong>{subject.name}</strong>{target ? <> <span aria-hidden="true">→</span> <strong>{target.name}</strong></> : ''}</p>}
        <button className="rp-primary" type="button" disabled={!subject || !target} onClick={() => {
          if (subject && target && edit({ kind: 'link', lane, from: subject.identity, to: target.identity })) setTo('')
        }}>Add outgoing link</button>
      </div>
      {subject && <div className="rp-rel-lists">
        <section><h3>Outgoing <small>{outgoing.length} · Target of 5</small></h3>
          {outgoing.length === 0 && <p>No outgoing links.</p>}
          {outgoing.map((link) => <div key={link.to}><span>{active.get(link.to)?.name}</span>
            <button type="button" onClick={() => edit({ kind: 'unlink', ...link })}>Remove</button></div>)}
        </section>
        <section><h3>Incoming <small>{incoming.length}</small></h3>
          {incoming.length === 0 && <p>No incoming links.</p>}
          {incoming.map((link) => <div key={link.from}>{active.get(link.from)?.name}</div>)}
        </section>
      </div>}
    </div>
  </section>
}
