import { useEffect, useMemo, useRef, useState } from 'react'
import { franchiseAssignments, franchiseExcluded, franchiseSlots, franchiseSources, isCrossoverFranchise, type FranchiseRanking, type UmaTier } from '@uma-platform/tiers'
import { matchesEntry, type BandSet } from './Board'
import { BANDS, bandLabel, sourceLabel, type Entry, type FranchiseEdit, type Placement, type PreviewState, type Roster } from './model'
import { ApprovedProfiles, CharacterAvatar, SourceArt, sortFranchiseCandidates, type PortraitCatalog } from './previews'

type Slots = ReturnType<typeof franchiseSlots>
const slotNumber = (slot: string) => Number(slot.split(':')[1])
const spots = (slots: Slots, tier: UmaTier) => Object.keys(slots).reduce((max, slot) =>
  slot.startsWith(`${tier}:`) && slots[slot as Placement] ? Math.max(max, slotNumber(slot)) : max, 10)

interface Props {
  board: FranchiseRanking
  roster: Roster
  state: PreviewState
  portraits: PortraitCatalog
  query: string
  bandSet: BandSet
  showExcluded: boolean
  edit: (change: FranchiseEdit) => boolean
}

export function FranchiseBoard({ board, roster, state, portraits, query, bandSet, showExcluded, edit }: Props) {
  const [target, setTarget] = useState<Placement>()
  const [selected, setSelected] = useState<{ entry: Entry; target?: Placement }>()
  const slots = useMemo(() => franchiseSlots(state, board), [state, board])
  const excluded = useMemo(() => new Set(franchiseExcluded(state, board)), [state, board])
  const groups = useMemo(() => {
    const ranked = franchiseAssignments(state)
    const available = sortFranchiseCandidates(
      [...roster.entries.values()].filter((entry) => !ranked.has(entry.id) && matchesEntry(entry, query)), portraits,
    )
    return {
      shortlist: franchiseSources(board).map((source) => ({ source, entries: available.filter((entry) => entry.source === source && !excluded.has(entry.id)) })),
      excluded: franchiseSources(board).map((source) => ({ source, entries: available.filter((entry) => entry.source === source && excluded.has(entry.id)) }))
        .filter(({ entries }) => entries.length > 0),
    }
  }, [board, excluded, portraits, query, roster, state])
  const excludedCount = groups.excluded.reduce((count, group) => count + group.entries.length, 0)
  const bands = BANDS.filter(({ kind }) => kind === (bandSet === 'tiers' ? 'tier' : 'dlc'))
  const choose = (slot: Placement) => {
    setTarget(slot)
    document.getElementById('rp-shortlist')?.scrollIntoView({ block: 'start' })
  }
  const cards = (entries: Entry[], place?: Placement) => entries.length
    ? <div className="rp-candidates">{entries.map((entry) => <button className="rp-candidate" type="button" key={entry.id}
        onClick={() => setSelected({ entry, target: place })}>
        <CharacterAvatar entry={entry} portraits={portraits} />
        <span><strong>{entry.name}</strong><small>{entry.subtitle}</small></span>
      </button>)}</div>
    : <p className="rp-empty">{query ? 'No matches.' : 'No unranked characters.'}</p>

  return <>
    {showExcluded ? <section className="rp-board" aria-label="Not Using">
      <header className="rp-board-head"><div><h2>Not Using</h2><p>{excludedCount} characters</p></div></header>
      {groups.excluded.map(({ source, entries }) => <section className="rp-source-group" key={source}>
        <h3>{sourceLabel(source)} <span>{entries.length}</span></h3>{cards(entries)}
      </section>)}
      {excludedCount === 0 && <p className="rp-empty">{query ? 'No matches.' : 'No characters marked Not Using.'}</p>}
    </section> : <>
    <section className="rp-tier-board" aria-label={`${board.toUpperCase()} rankings`}>
      {bands.map(({ id: tier, label }) => {
        const count = spots(slots, tier)
        const filled = Object.entries(slots).filter(([at, id]) => at.startsWith(`${tier}:`) && id).length
        const row = Array.from({ length: count }, (_, index) => {
          const at: Placement = `${tier}:${index + 1}`
          return { at, spot: index + 1, entry: roster.entries.get(slots[at] ?? '') }
        }).filter(({ entry }) => !query || (entry && matchesEntry(entry, query)))
        return <section className="rp-tier-row" aria-label={label} key={tier}>
          <header className="rp-tier-label" data-dlc={bandSet === 'dlc'}><h2>{label}</h2><small>{filled} ranked</small></header>
          {row.length ? <ol className="rp-franchise-strip">{row.map(({ at, spot, entry }) =>
            <li key={at} value={spot} className="rp-cast-card">
              {entry ? <><span className="rp-cast-number" aria-hidden="true">{spot}</span>
                <button className="rp-cast-focus" type="button" aria-label={`${label}, spot ${spot}: ${entry.name}`}
                  title={`${entry.name} · ${entry.subtitle}`} onClick={() => setSelected({ entry })}>
                  <CharacterAvatar entry={entry} portraits={portraits} /><strong>{entry.name}</strong>
                </button></> : <button className="rp-franchise-open" type="button" aria-label={`Choose for ${label}, spot ${spot}`}
                  onClick={() => choose(at)}><span aria-hidden="true">+</span> Spot {spot}</button>}
            </li>)}</ol> : <p className="rp-tier-empty">No matches</p>}
        </section>
      })}
    </section>
    <section className="rp-board rp-shortlist" id="rp-shortlist" aria-label="Unranked characters">
      <header className="rp-board-head">
        <div><h2>Unranked</h2><p>{groups.shortlist.reduce((count, group) => count + group.entries.length, 0)} characters</p></div>
        {target && <button className="rp-target" type="button" onClick={() => setTarget(undefined)}>
          Filling {bandLabel(target.split(':')[0] as UmaTier)} · spot {slotNumber(target)} <span aria-label="Clear destination">×</span>
        </button>}
      </header>
      {groups.shortlist.map(({ source, entries }, index) => index === 0
        ? <section className="rp-source-group" key={source}><h3>{sourceLabel(source)} <span>{entries.length}</span></h3>{cards(entries, target)}</section>
        : <details className="rp-source-group rp-franchise-pool" key={source} open={query && entries.length ? true : undefined}>
          <summary>{sourceLabel(source)} <span>{entries.length}</span></summary>{cards(entries, target)}
        </details>)}
    </section>
    </>}
    {selected && <FranchiseCharacter key={selected.entry.id} board={board} entry={selected.entry} target={selected.target}
      excluded={excluded.has(selected.entry.id)} slots={slots} entries={roster.entries} portraits={portraits} close={() => setSelected(undefined)} edit={(change) => {
        if (!edit(change)) return false
        if (change.at === target) setTarget(undefined)
        return true
      }} />}
  </>
}

export function FranchiseCharacter({ board, entry, target, excluded, slots, entries, portraits, close, edit, destination }: {
  board: FranchiseRanking; entry: Entry; target?: Placement; excluded: boolean; slots: Slots; entries: Roster['entries']; portraits: PortraitCatalog;
  close: () => void; edit: Props['edit'];
  destination?: { boards: readonly FranchiseRanking[]; select: (board: FranchiseRanking) => void }
}) {
  const current = Object.keys(slots).find((at) => slots[at as Placement] === entry.id) as Placement | undefined
  const first = target ?? current ?? 'T1:1'
  const [tier, setTier] = useState(first.split(':')[0] as UmaTier)
  const [spot, setSpot] = useState(slotNumber(first))
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  const at: Placement = `${tier}:${spot}`
  const other = entries.get(slots[at] ?? '')
  const same = other?.id === entry.id
  const shared = isCrossoverFranchise(entry.source)
  const put = (destination: FranchiseEdit['at'], keepOpen = false) => {
    const toRank = destination !== 'shortlist' && destination !== 'out'
    if (!edit({ kind: 'franchise-place', board, id: entry.id, from: current ?? null, at: destination,
      replace: toRank ? slots[destination] ?? null : null })) return
    if (keepOpen && toRank) {
      setTier(destination.split(':')[0] as UmaTier)
      setSpot(slotNumber(destination))
    } else close()
  }
  const step = (direction: -1 | 1): Placement | undefined => {
    if (!current) return
    const fromTier = current.split(':')[0] as UmaTier
    const number = slotNumber(current) + direction
    if (number > 0 && number <= spots(slots, fromTier)) return `${fromTier}:${number}`
    const adjacent = BANDS[BANDS.findIndex(({ id }) => id === fromTier) + direction]?.id
    if (adjacent) return `${adjacent}:${direction < 0 ? spots(slots, adjacent) : 1}`
  }
  const up = step(-1), down = step(1)
  return <dialog className="rp-dialog" ref={ref} aria-labelledby="rp-franchise-character"
    onCancel={(event) => { event.preventDefault(); close() }} onClick={(event) => { if (event.target === ref.current) close() }}>
    <div className="rp-dialog-body">
      <header className="rp-dialog-head">
        <CharacterAvatar entry={entry} portraits={portraits} />
        <div><h2 id="rp-franchise-character">{entry.name}</h2><p>{[entry.subtitle, entry.rarity, board.toUpperCase()].filter(Boolean).join(' · ')}</p></div>
        <button className="rp-icon-button" type="button" onClick={close} aria-label="Close character">×</button>
      </header>
      <ApprovedProfiles entry={entry} portraits={portraits} />
      <div className="rp-dialog-grid">
        <div>
          {current && <div className="rp-move-controls" role="group" aria-label="Move rank">
            <button type="button" disabled={!up} onClick={() => up && put(up, true)}>↑ Move up</button>
            <button type="button" disabled={!down} onClick={() => down && put(down, true)}>↓ Move down</button>
          </div>}
          {!excluded && <div className="rp-edit-fields">
            {destination && <label>Board<select value={board} onChange={(event) => {
              const next = destination.boards.find((id) => id === event.target.value)
              if (next) { destination.select(next); setTier('T1'); setSpot(1) }
            }}>
              {destination.boards.map((id) => <option value={id} key={id}>{id.toUpperCase()}</option>)}
            </select></label>}
            <label>Tier<select value={tier} onChange={(event) => { setTier(event.target.value as UmaTier); setSpot(1) }}>
              {BANDS.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
            </select></label>
            <label>Spot<select value={spot} onChange={(event) => setSpot(Number(event.target.value))}>
              {Array.from({ length: Math.min(9999, spots(slots, tier) + 1) }, (_, index) => {
                const pick = entries.get(slots[`${tier}:${index + 1}`] ?? '')
                return <option key={index + 1} value={index + 1}>{index + 1}{pick && ` · ${pick.name}`}</option>
              })}
            </select></label>
          </div>}
          <div className="rp-move-controls">
            {!excluded && <button className="rp-primary" type="button" disabled={same} onClick={() => put(at)}>
              {other && !same ? current ? `Swap with ${other.name}` : `Replace ${other.name}` : 'Place character'}
            </button>}
            {(current || excluded) && <button type="button" onClick={() => put('shortlist')}>
              {excluded && shared ? 'Restore to Unranked on all boards' : 'Move to Unranked'}
            </button>}
            {!excluded && <button type="button" onClick={() => put('out')}>{shared ? 'Not Using on all boards' : 'Not Using'}</button>}
          </div>
        </div>
        <div className="rp-source-art"><h3>Source art</h3><SourceArt entry={entry} /></div>
      </div>
    </div>
  </dialog>
}
