
import { useId, useState } from 'react'
import { canAddCanonRelationship, currentManualRelationships, manualRelationshipLimit, sameSlotRelationships } from '@uma-platform/tiers'
import { matchesEntry } from './Board'
import { laneLabel, positionOf, relationshipCharacters, SHARED_LANES, sourceLabel,
  type Edit, type Entry, type Lane, type PreviewState, type Roster } from './model'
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
  const at = subject && positionOf(state, lane, subject.id)
  const companions = at ? sameSlotRelationships(state, lane, at) : []
  const limit = manualRelationshipLimit(lane)
  const saved = state.links.filter((link) => link.lane === lane && link.from === from)
  const current = currentManualRelationships(state.links)
  const manual = current.filter((link) => link.lane === lane && link.from === from)
  const byTarget = new Map(manual.map((link) => [link.to, link]))
  const picks = characters.flatMap((entry) => {
    const link = byTarget.get(entry.identity)
    return link ? [{ link, entry }] : []
  })
  const parked = manual.filter((link) => !picks.some((pick) => pick.link === link))
  const previous = saved.filter((link) => !byTarget.has(link.to))
  const full = manual.length >= limit
  const targets = subject && !full ? characters.filter((entry) => canAddCanonRelationship(current, { lane, from, to: entry.identity }) &&
    !saved.some(({ to }) => to === entry.identity)) : []
  const target = targets.find((entry) => entry.identity === to)
  const oldNames = previous.length ? new Map([...roster.entries.values()].map((entry) => [entry.identity, entry.name])) : undefined

  return <section className="rp-board rp-relationships" aria-label="Relationships">
    <header className="rp-board-head"><div><h2>Relationships</h2></div></header>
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
          {subject && companions.length > 0 && <section className="rp-rel-picks" aria-label={`Relationships for ${subject.name}`}>
            <header><h3>{subject.name}’s relationships</h3></header>
            <ul>{companions.map(({ lane: targetLane, id }) => {
              const entry = id ? roster.entries.get(id) : undefined
              return <li key={targetLane} data-open={!entry}>
                <small>{laneLabel(targetLane)}</small>
                {entry && <CharacterAvatar entry={entry} portraits={portraits} />}
                <strong>{entry?.name ?? 'Open ranking spot'}</strong>
              </li>
            })}</ul>
          </section>}
          {subject && limit > 0 && <section className="rp-rel-picks" aria-label={`Relationships for ${subject.name}`}>
            <header><h3>{subject.name}’s relationships</h3><span>{manual.length} / {limit}</span></header>
            <ul>
              {picks.map(({ link, entry }) => <li key={link.to}>
                <CharacterAvatar entry={entry} portraits={portraits} />
                <strong>{entry.name}</strong>
                <button type="button" aria-label={`Remove ${entry.name}`} onClick={() => edit({ kind: 'unlink', ...link })}>Remove</button>
              </li>)}
              {parked.map((link) => <li key={link.to}>
                <strong>Outside Tiers 1–5</strong>
                <button type="button" aria-label="Remove the parked relationship" onClick={() => edit({ kind: 'unlink', ...link })}>Remove</button>
              </li>)}
              {Array.from({ length: limit - manual.length }, (_, i) => <li key={i} data-open="true">Open relationship</li>)}
            </ul>
          </section>}
          {subject && previous.length > 0 && <section className="rp-rel-picks">
            <details><summary>Previous picks ({previous.length})</summary>
              <ul>{previous.map((link) => <li key={link.to}>
                <strong>{oldNames?.get(link.to) ?? link.to}</strong>
                <button type="button" aria-label={`Remove ${oldNames?.get(link.to) ?? link.to}`} onClick={() => edit({ kind: 'unlink', ...link })}>Remove</button>
              </li>)}</ul>
            </details>
          </section>}
          {limit > 0 && <><PortraitPicker key={`${lane}/${from}`} title="Choose a relationship" entries={targets}
            portraits={portraits} selection={to} empty={full ? 'Remove a pick to add another.' : subject
              ? 'No other eligible characters on this board.' : 'Choose a character to start.'} onSelect={setTo} />
          <div className="rp-rel-actions">
            <button className="rp-primary" type="button" disabled={full || !subject || !target} onClick={() => {
              if (subject && target && edit({ kind: 'link', lane, from: subject.identity, to: target.identity })) setTo('')
            }}>Add relationship</button>
          </div></>}
        </div>
      </div>
    </div>
  </section>
}
