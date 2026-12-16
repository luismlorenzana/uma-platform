import { CYBERPUNK_SYSTEMS, CYBERPUNK_PARTY_TARGETS, CYBERPUNK_WAVE_SIZE, FRANCHISE_RANKINGS, RANKER_MAIN_BANDS, cyberpunkPartyPlan, cyberpunkPartyRanks, cyberpunkWave,
  relationshipPicksFor, type CyberpunkParties as Cast, type CyberpunkParty, type CyberpunkPartyRanks, type CyberpunkSystem,
  type FranchiseRanking, type RelationshipPick, type UmaTier } from '@uma-platform/tiers'
import { useEffect, useMemo, useRef, useState } from 'react'
import { bandLabel, sourceLabel, type Entry, type PreviewState, type Roster } from './model'
import { CharacterAvatar, type PortraitCatalog } from './previews'
import { canSwapPartySeat, editCyberpunkParties, partyChoices, partyHasRelationship, partyRelationshipLinks, type PartyEdit,
  type PartySeat } from './cyberpunk-party-model'
import { useCyberpunkParties } from './useCyberpunkParties'
import './cyberpunk-parties.css'

const waves = Array.from({ length: cyberpunkWave(CYBERPUNK_PARTY_TARGETS.parties) }, (_, index) => index + 1)
const boardLabel = (board: FranchiseRanking) => FRANCHISE_RANKINGS.find(({ id }) => id === board)!.label
type Entries = ReadonlyMap<string, Entry & { franchise: Entry['source'] }>
type PartyPlan = ReturnType<typeof cyberpunkPartyPlan>
type PartyPick = NonNullable<PartyPlan['parties'][number]['seats'][FranchiseRanking]>

function Balance({ counts }: { counts: PartyPlan['counts'] }) {
  const { placed, open, eligible, leaders, exactlyOneLeader, byBoard, bySystem, withoutSystem, targets, stale } = counts
  return <div className="rp-cp-balance" aria-label="Party balance">
    <ul className="rp-cp-totals">
      <li><strong>{placed}/{eligible}</strong> eligible ranked characters seated</li>
      <li><strong>{open}</strong> open seats across {targets.parties} parties</li>
      <li data-warning={leaders !== targets.leaders}><strong>{leaders}/{targets.leaders}</strong> leaders</li>
      <li data-warning={exactlyOneLeader !== targets.parties}><strong>{exactlyOneLeader}/{targets.parties}</strong> with one leader</li>
      <li data-warning={stale > 0}><strong>{stale}</strong> stale</li>
    </ul>
    <ul className="rp-cp-counts" aria-label="Board totals">
      {FRANCHISE_RANKINGS.map(({ id, label }) => <li key={id}>
        <strong>{label}</strong> {byBoard[id].placed}/{byBoard[id].eligible} seated · {byBoard[id].leaders} ★
      </li>)}
    </ul>
    <ul className="rp-cp-counts" aria-label="Home system totals">
      {CYBERPUNK_SYSTEMS.map(({ id, label }) => <li key={id} data-warning={bySystem[id].parties !== targets.perSystem}>
        <strong>{label}</strong> {bySystem[id].parties}/{targets.perSystem} parties · {bySystem[id].leaders} ★
      </li>)}
      {withoutSystem > 0 && <li data-warning="true">{withoutSystem} without a home</li>}
    </ul>
  </div>
}

function LeaderButton({ name, leader, disabled, toggle }: { name: string; leader: boolean; disabled?: boolean; toggle: () => void }) {
  const label = (leader ? 'Unmark ' : 'Mark ') + name + ' as leader'
  return <button type="button" className="rp-cp-star" aria-label={label} aria-pressed={leader} title={label}
    disabled={disabled} onClick={toggle}>{leader ? '★' : '☆'}</button>
}

function SeatPicker({ cast, seat, party, ranks, entries, portraits, relationships, edit, close }: {
  cast: Cast; seat: PartySeat; party: CyberpunkParty; ranks: CyberpunkPartyRanks; entries: Entries; portraits: PortraitCatalog
  relationships: RelationshipPick[]; edit: (edit: PartyEdit) => void; close: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [tier, setTier] = useState<UmaTier | ''>('')
  const [leadersOnly, setLeadersOnly] = useState(false)
  const [destination, setDestination] = useState('')
  const current = party.seats[seat.board]
  const choices = partyChoices(cast, seat.board, ranks, entries, tier, leadersOnly)
  const destinations = current ? cast.parties.filter(({ number }) => canSwapPartySeat(cast, seat, number, ranks)) : []
  const other = cast.parties[Number(destination) - 1]?.seats[seat.board]
  const place = (id: string | null) => { edit({ kind: 'place', seat, id }); close() }
  useEffect(() => {
    const picker = dialog.current
    picker?.showModal()
    return () => picker?.close()
  }, [])
  return <dialog ref={dialog} className="rp-cp-picker" aria-labelledby="rp-cp-picker-title"
    onCancel={(event) => { event.preventDefault(); close() }}>
    <header>
      <div><h3 id="rp-cp-picker-title">Party {party.number} · {boardLabel(seat.board)}</h3>
        {current && <p>{entries.get(current)?.name ?? current}</p>}</div>
      <button type="button" onClick={close}>Close</button>
    </header>
    <div className="rp-cp-filters">
      <label>Tier <select value={tier} onChange={(event) => setTier(event.target.value as UmaTier | '')}>
        <option value="">All main tiers</option>
        {RANKER_MAIN_BANDS.map(({ id }) => <option key={id} value={id}>{bandLabel(id)}</option>)}
      </select></label>
      <label><input type="checkbox" checked={leadersOnly} onChange={(event) => setLeadersOnly(event.target.checked)} /> Leaders only</label>
      {current && <button type="button" onClick={() => place(null)}>Clear seat</button>}
    </div>
    {destinations.length > 0 && <div className="rp-cp-filters">
      <label>Move or swap with <select value={destination} onChange={(event) => setDestination(event.target.value)}>
        <option value="">Choose a party</option>
        {destinations.map(({ number, seats }) => {
          const id = seats[seat.board]
          return <option key={number} value={number}>Party {number} · {id ? entries.get(id)?.name ?? id : 'Open'}</option>
        })}
      </select></label>
      <button type="button" disabled={!destinations.some(({ number }) => number === Number(destination))}
        onClick={() => { edit({ kind: 'swap', seat, destination: Number(destination) }); close() }}>{other ? 'Swap seats' : 'Move seat'}</button>
    </div>}
    <div className="rp-cp-pool" aria-label="Unplaced characters">
      {choices.length === 0 && <p>No unplaced characters match.</p>}
      {choices.map(([id, rank]) => {
        const entry = entries.get(id)!
        const connected = partyHasRelationship(id, party, seat.board, relationships, entries)
        return <div className="rp-cp-candidate" key={id}>
          <button type="button" className="rp-cp-character" onClick={() => place(id)}>
            <CharacterAvatar entry={entry} portraits={portraits} />
            <span><strong>{entry.name}</strong><small>{sourceLabel(entry.source)} · {bandLabel(rank.tier)}</small>
              {connected && <small className="rp-cp-related">↗ Party relationship</small>}</span>
          </button>
          <LeaderButton name={entry.name} leader={cast.leaders.includes(id)} toggle={() => edit({ kind: 'leader', id })} />
        </div>
      })}
    </div>
  </dialog>
}

export function CyberpunkParties({ active, roster, state, portraits }: {
  active: boolean; roster: Roster; state: PreviewState; portraits: PortraitCatalog
}) {
  const { cast, status, message, change, retry } = useCyberpunkParties(active)
  const [selection, setSelection] = useState<PartySeat | null>(null)
  const [dragging, setDragging] = useState<PartySeat | null>(null)
  const ranks = useMemo(() => cyberpunkPartyRanks(state), [state])
  const entries = useMemo(() => new Map([...roster.entries].map(([id, entry]) => [id, { ...entry, franchise: entry.source }])), [roster.entries])
  const relationships = useMemo(() => relationshipPicksFor(state, roster.entries), [state, roster.entries])
  const plan = useMemo(() => cast && cyberpunkPartyPlan(cast, ranks, entries), [cast, ranks, entries])
  const edit = (action: PartyEdit) => change((current) => editCyberpunkParties(current, action, ranks, entries))
  const selectedParty = selection && cast?.parties[selection.number - 1]

  function seatCard(number: number, board: FranchiseRanking, pick: PartyPick | null) {
    const label = boardLabel(board)
    const entry = pick && entries.get(pick.id)
    const canDrop = Boolean(cast && dragging?.board === board && canSwapPartySeat(cast, dragging, number, ranks))
    const seat = { number, board }
    return <div key={board} className="rp-cp-seat" data-open={!pick} data-stale={pick?.stale} data-drop={canDrop}
      onDragOver={(event) => { if (canDrop) { event.preventDefault(); event.dataTransfer.dropEffect = 'move' } }}
      onDrop={(event) => {
        if (canDrop && dragging) { event.preventDefault(); edit({ kind: 'swap', seat: dragging, destination: number }) }
        setDragging(null)
      }}>
      <button type="button" className="rp-cp-character"
        aria-label={'Party ' + number + ' ' + label + ': ' + (pick ? pick.name + (pick.stale ? ', stale' : '') : 'Open seat')}
        draggable={Boolean(pick && !pick.stale)}
        onDragStart={(event) => {
          event.dataTransfer.setData('text/plain', label + ' · Party ' + number)
          event.dataTransfer.effectAllowed = 'move'
          setDragging(seat)
        }}
        onDragEnd={() => setDragging(null)}
        onClick={() => setSelection(seat)}>
        {entry && <CharacterAvatar entry={entry} portraits={portraits} />}
        <span><strong>{pick?.name ?? 'Open seat'}</strong>
          <small>{label}{pick?.tier ? ' · ' + bandLabel(pick.tier) : ''}</small>
          {pick?.stale && <small className="rp-cp-warning">Stale seat</small>}</span>
      </button>
      {pick && <LeaderButton name={pick.name} leader={pick.leader}
        disabled={!pick.leader && !FRANCHISE_RANKINGS.some(({ id }) => ranks[id].get(pick.id)?.eligible)}
        toggle={() => edit({ kind: 'leader', id: pick.id })} />}
    </div>
  }

  if (!active) return null
  return <section className="rp-board rp-cp" aria-label="Cyberpunk Parties">
    <header className="rp-board-head"><h2>Cyberpunk Parties</h2>
      <div className="rp-cp-save">
        <span role="status">{message || (status === 'saving' ? 'Saving…' : status === 'saved' ? 'All changes saved' : 'Loading parties…')}</span>
        {status === 'error' && <button type="button" onClick={retry}>{cast ? 'Retry save' : 'Retry loading'}</button>}
      </div>
    </header>
    {cast && plan && <>
      <Balance counts={plan.counts} />
      <nav className="rp-cp-waves" aria-label="Writing waves">
        {waves.map((wave) => <a key={wave} href={'#cyberpunk-wave-' + wave}>Wave {wave}</a>)}
      </nav>
      {waves.map((wave) => <section className="rp-cp-wave" key={wave} id={'cyberpunk-wave-' + wave} aria-label={'Wave ' + wave}>
        <h3>Wave {wave} <small>Parties {(wave - 1) * CYBERPUNK_WAVE_SIZE + 1}–{wave * CYBERPUNK_WAVE_SIZE}</small></h3>
        {plan.parties.filter((party) => party.wave === wave).map(({ number, system, seats }) => {
          const party = cast.parties[number - 1]!
          const links = partyRelationshipLinks(party, relationships, entries)
          const leaderCount = Object.values(seats).filter((pick) => pick?.leader).length
          return <article className="rp-cp-row" key={number} aria-label={'Party ' + number}>
            <header className="rp-cp-row-head">
              <strong>Party {number} <small>· Wave {cyberpunkWave(number)}</small></strong>
              <label>Home system <select value={system ?? ''} aria-label={'Party ' + number + ' home system'}
                onChange={(event) => edit({ kind: 'system', number, system: (event.target.value || null) as CyberpunkSystem | null })}>
                <option value="">No home system</option>
                {CYBERPUNK_SYSTEMS.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
              </select></label>
              {leaderCount !== 1 && <span className="rp-cp-warning">{leaderCount === 0 ? 'No leader' : leaderCount + ' leaders'}</span>}
              <div className="rp-cp-order" aria-label={'Party ' + number + ' order'}>
                <button type="button" aria-label={'Move party ' + number + ' up'} disabled={number === 1}
                  onClick={() => edit({ kind: 'reorder', number, direction: -1 })}>↑</button>
                <button type="button" aria-label={'Move party ' + number + ' down'} disabled={number === CYBERPUNK_PARTY_TARGETS.parties}
                  onClick={() => edit({ kind: 'reorder', number, direction: 1 })}>↓</button>
              </div>
            </header>
            <div className="rp-cp-seats">{FRANCHISE_RANKINGS.map(({ id }) => seatCard(number, id, seats[id]))}</div>
            {links.length > 0 && <ul className="rp-cp-links" aria-label="Party relationships">
              {links.map(({ from, to }) => <li key={from + '/' + to}>
                {entries.get(from)?.name ?? from} <span aria-label="picked">→</span> {entries.get(to)?.name ?? to}
              </li>)}
            </ul>}
          </article>
        })}
      </section>)}
      {selection && selectedParty && <SeatPicker key={selection.number + '/' + selection.board} cast={cast} seat={selection}
        party={selectedParty} ranks={ranks} entries={entries} portraits={portraits} relationships={relationships}
        edit={edit} close={() => setSelection(null)} />}
    </>}
  </section>
}
