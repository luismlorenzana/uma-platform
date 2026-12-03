
import { useEffect, useRef, useState } from 'react'
import type { UmaTier } from '@uma-platform/tiers'
import { BANDS, bandLabel, laneLabel, laneTransfers, placesInBand, positionOf, rankMove, SHARED_LANES, type Edit, type Entry, type Placement, type PreviewState, type Roster } from './model'
import type { Choice } from './Board'
import { ApprovedProfiles, CharacterAvatar, SourceArt, type PortraitCatalog } from './previews'

interface CharacterDialogProps {
  choice: Choice
  entry: Entry
  roster: Roster
  state: PreviewState
  portraits: PortraitCatalog
  close: () => void
  select: (choice: Choice) => void
  edit: (edit: Edit) => boolean
}

export function CharacterDialog({ choice, entry, roster, state, portraits, close, select, edit }: CharacterDialogProps) {
  const { lane, id } = choice
  const current = positionOf(state, lane, id)
  const currentBand = current?.split(':')[0] as UmaTier | undefined
  const transfers = current ? laneTransfers(state, lane, id, current) : []
  const from = choice.target ?? current
  const [band, setBand] = useState<UmaTier>(() => (from?.split(':')[0] as UmaTier) ?? 'T1')
  const [spot, setSpot] = useState(() => Number(from?.split(':')[1] ?? 1))
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => { dialog.current?.showModal() }, [])

  const destination: Placement = `${band}:${spot}`
  const occupant = state.slots[lane][destination]
  const other = occupant && occupant !== id ? roster.entries.get(occupant) : undefined
  const needsUma = lane !== 'enemies' && lane !== 'uma' && (!state.slots.uma[destination] || Boolean(other && current && !state.slots.uma[current]))
  const reserved = lane === 'uma' && Boolean(state.franchiseRankings?.uma?.[destination])
  const out = state.excluded[lane].includes(id)
  const faction = entry.source === 'uma' ? roster.factions.get(entry.identity) : null
  const change = (at: Placement | 'shortlist' | 'out', replace?: string) => {
    if (edit({ kind: 'place', lane, id, at, replace, ...(at === 'shortlist' && out ? { restore: true } : {}) })) close()
  }
  const move = (direction: -1 | 1, wholeTier = false) => current && rankMove(state, lane, id, current, direction, wholeTier)
  const step = (direction: -1 | 1, wholeTier = false) => {
    const next = move(direction, wholeTier)
    if (!next || !edit(next)) return
    const [tier, position] = next.at.split(':')
    setBand(tier as UmaTier)
    setSpot(Number(position))
  }

  return <dialog ref={dialog} className="rp-dialog" aria-labelledby="rp-character-name"
    onCancel={(event) => { event.preventDefault(); close() }}
    onKeyDown={(event) => {
      if (event.altKey || event.ctrlKey || event.metaKey || (event.target instanceof Element && event.target.closest('input, select, textarea, [contenteditable]'))) return
      const direction = event.key === '[' || event.key === '{' ? -1 : event.key === ']' || event.key === '}' ? 1 : 0
      if (!direction) return
      event.preventDefault()
      step(direction, event.shiftKey || event.key === '{' || event.key === '}')
    }}
    onClick={(event) => { if (event.target === dialog.current) close() }}>
    <div className="rp-dialog-body">
      <header className="rp-dialog-head">
        <CharacterAvatar entry={entry} portraits={portraits} />
        <div><h2 id="rp-character-name">{entry.name}</h2><p>{entry.subtitle} · {laneLabel(lane)}{faction && ` · ${faction}`}</p></div>
        <button type="button" className="rp-icon-button" aria-label="Close character" onClick={close}>×</button>
      </header>
      <ApprovedProfiles entry={entry} portraits={portraits} />
      <div className="rp-dialog-grid">
        <div>
          <div className="rp-current"><strong>Current placement</strong><span>{current && currentBand ? `${bandLabel(currentBand)} · Spot ${current.split(':')[1]}` : out ? 'Not using' : 'Shortlist'}</span></div>
          {current && <div className="rp-move-controls" role="group" aria-label="Move rank">
            <button type="button" disabled={!move(-1)} title="Move up one slot ([)" onClick={() => step(-1)}>↑ Move up</button>
            <button type="button" disabled={!move(1)} title="Move down one slot (])" onClick={() => step(1)}>↓ Move down</button>
            <button type="button" disabled={!move(-1, true)} title="Move to the tier above (Shift+[)" onClick={() => step(-1, true)}>⇈ Tier up</button>
            <button type="button" disabled={!move(1, true)} title="Move to the tier below (Shift+])" onClick={() => step(1, true)}>⇊ Tier down</button>
          </div>}
          <div className="rp-edit-fields">
            <label>Tier<select value={band} onChange={(event) => { setBand(event.target.value as UmaTier); setSpot(1) }}>
              {BANDS.map((item) => <option value={item.id} key={item.id}>{item.label}</option>)}
            </select></label>
            <label>Spot<select value={spot} onChange={(event) => setSpot(Number(event.target.value))}>
              {Array.from({ length: placesInBand(state, lane, band) + 1 }, (_, index) => {
                const number = index + 1
                const pick = roster.entries.get(state.slots[lane][`${band}:${number}`] ?? '')
                return <option key={number} value={number}>{number} · {pick?.name ?? 'Open'}</option>
              })}
            </select></label>
          </div>
          <button type="button" className="rp-primary rp-move" disabled={reserved || needsUma || destination === current} onClick={() => change(destination, other?.id)}>
            {other ? current ? `Swap with ${other.name}` : `Place here · shortlist ${other.name}` : 'Place in slot'}
          </button>
          {needsUma && <p className="rp-hint">A ranked Uma must anchor each destination.</p>}
          {reserved && <p className="rp-hint">Use the UMA franchise tab to move the character in this spot.</p>}
          <div className="rp-dialog-actions">
            <button type="button" disabled={!current && !out} onClick={() => change('shortlist')}>Move to Shortlist</button>
            <button type="button" disabled={out} onClick={() => change('out')}>Not using</button>
          </div>
          {transfers.length > 0 && <div className="rp-dialog-actions rp-lane-transfers" role="group" aria-label="Move between peoples">
            {transfers.map((transfer) => {
              const other = roster.entries.get(transfer.replace ?? '')
              return <button key={transfer.to} type="button" onClick={() => {
                if (edit(transfer)) select({ lane: transfer.to, id })
              }}>
                <strong>{laneLabel(transfer.to)}</strong>
                <span>{other ? `Swap with ${other.name}` : 'Move to open slot'}</span>
              </button>
            })}
          </div>}
          {current && lane !== 'enemies' && <section className="rp-slot-group">
            <h3>Same slot</h3>
            {SHARED_LANES.filter((item) => item.id !== lane).map((item) => {
              const pick = roster.entries.get(state.slots[item.id][current] ?? '')
              return <div key={item.id}><span>{item.label}</span>{pick
                ? <button type="button" onClick={() => select({ lane: item.id, id: pick.id })}><CharacterAvatar entry={pick} portraits={portraits} />{pick.name}</button>
                : <span>Open</span>}</div>
            })}
          </section>}
        </div>
        <details className="rp-source-art">
          <summary>Source art</summary>
          <SourceArt entry={entry} />
        </details>
      </div>
    </div>
  </dialog>
}
