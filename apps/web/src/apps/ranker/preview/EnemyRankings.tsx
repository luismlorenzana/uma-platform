import { ENEMY_RANKS, QUEST_ENEMY_KINGDOMS, QUEST_ENEMY_RANK_TOTAL, boardOf, cyberpunkRankSlots, isEnemyRankSlot, nextCyberpunkSlot, questCategoryName,
  type EnemyRankBoard, type EnemyRankCandidate, type EnemyRankData, type EnemyRankGame, type EnemyRankPick, type EnemyRankSlot } from '@uma-platform/tiers'
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { ApiError, request } from '../../../api/client'
import { bandLabel, sourceLabel, type Entry } from './model'
import { CharacterAvatar, SourceArt, type PortraitCatalog } from './previews'
import './enemy-rankings.css'

export const ENEMY_RANK_TABS = [
  { id: 'cyberpunk', label: 'Uma Cyberpunk Enemies' },
  { id: 'quest', label: 'Uma Quest Enemies' },
] as const

function candidateEntry(candidate: EnemyRankCandidate): Entry {
  return { id: candidate.id, identity: candidate.id, name: candidate.name, subtitle: sourceLabel(candidate.franchise),
    source: candidate.franchise, face: candidate.face, art: candidate.art,
    characterId: candidate.franchise === 'uma' ? Number(candidate.id) : undefined }
}

function sourceRank(candidate: EnemyRankCandidate): string {
  if (candidate.oldEnemyTier) return `Enemies · ${bandLabel(candidate.oldEnemyTier)}`
  return candidate.tier ? `${boardOf(candidate.board)?.title ?? sourceLabel(candidate.franchise)} · ${candidate.tier}` : 'Unranked'
}

const slotTitle = (slot: EnemyRankSlot) =>
  `${ENEMY_RANKS.find(({ id }) => id === slot.rank)?.label} · Spot ${String(slot.spot).padStart(2, '0')}`

function EnemySourcePanel({ candidate, close, rank }: {
  candidate: EnemyRankCandidate
  close: () => void
  rank?: () => void
}) {
  const panel = useRef<HTMLElement>(null)
  useEffect(() => {
    panel.current?.scrollIntoView({ block: 'nearest' })
  }, [candidate.id])

  const entry = candidateEntry(candidate)
  return <aside ref={panel} className="rp-enemy-inspector" aria-label="Source art">
    <header>
      <div><h3>{candidate.name}</h3><p>{sourceLabel(candidate.franchise)} · {entry.art ? 'Source art' : 'Source portrait'}</p></div>
      <button type="button" className="rp-enemy-secondary" onClick={close}>Close art</button>
    </header>
    {entry.art || entry.face
      ? <SourceArt key={candidate.id} entry={{ ...entry, art: entry.art ?? entry.face }} />
      : <p className="rp-empty">No source art available.</p>}
    {rank && <button type="button" className="rp-primary" onClick={rank}>Select for ranking</button>}
  </aside>
}

function UnrankedEnemies({ panelRef, target, selected, current, candidates, board, portraits, subtypes, subtype, disabled,
  inspected, inspect, closeArt, setSubtype, cancel, clear, updateSubtype, choose }: {
  panelRef: RefObject<HTMLElement | null>
  target: EnemyRankSlot | null
  selected: EnemyRankCandidate | undefined
  current: EnemyRankPick | null | undefined
  candidates: EnemyRankCandidate[]
  board: EnemyRankBoard
  portraits: PortraitCatalog
  subtypes: readonly string[]
  subtype: string
  disabled: boolean
  inspected: EnemyRankCandidate | null
  inspect: (candidate: EnemyRankCandidate) => void
  closeArt: () => void
  setSubtype: (value: string) => void
  cancel: () => void
  clear: () => void
  updateSubtype: () => void
  choose: (candidate: EnemyRankCandidate) => void
}) {
  const [query, setQuery] = useState('')
  const [franchise, setFranchise] = useState('')
  const [previouslyRanked, setPreviouslyRanked] = useState(false)
  const [limit, setLimit] = useState(48)

  const available = useMemo(() => {
    const used = new Set(Object.entries(board.slots).flatMap(([key, pick]) =>
      pick && isEnemyRankSlot(board.game, key) ? [pick.id] : []))
    return candidates.filter(({ id, eligible }) => eligible && !used.has(id))
      .sort((a, b) => Number(Boolean(b.oldEnemyTier)) - Number(Boolean(a.oldEnemyTier)) || a.name.localeCompare(b.name))
  }, [candidates, board.game, board.slots])
  const franchises = [...new Set(available.map(({ franchise }) => franchise))].sort((a, b) => sourceLabel(a).localeCompare(sourceLabel(b)))
  const needle = query.trim().toLowerCase()
  const shown = available.filter((candidate) => (!franchise || candidate.franchise === franchise) &&
    (!previouslyRanked || candidate.oldEnemyTier !== null) &&
    `${candidate.name} ${sourceLabel(candidate.franchise)}`.toLowerCase().includes(needle))
  const canRankInspected = !disabled && inspected && available.some(({ id }) => id === inspected.id)

  return <section ref={panelRef} className="rp-board rp-enemy-pool" aria-label="Unranked enemies">
      <header className="rp-board-head">
        <div><h2>Unranked</h2><p>{shown.length} {shown.length === 1 ? 'candidate' : 'candidates'}</p></div>
        {target && <span className="rp-target" role="status">Filling {slotTitle(target)}</span>}
      </header>
      <div className="rp-enemy-filters">
        <label>Search candidates<input type="search" value={query} onChange={(e) => { setQuery(e.target.value); setLimit(48) }} /></label>
        <label>Franchise<select value={franchise} onChange={(e) => { setFranchise(e.target.value); setLimit(48) }}>
          <option value="">All franchises</option>
          {franchises.map((id) => <option key={id} value={id}>{sourceLabel(id)}</option>)}
        </select></label>
        {subtypes.length > 0 && <label>Subtype<select value={subtype} disabled={disabled} onChange={(e) => setSubtype(e.target.value)}>
          <option value="">Unspecified</option>
          {subtypes.map((name) => <option key={name} value={name}>{name}</option>)}
        </select></label>}
        <label className="rp-enemy-checkbox"><input type="checkbox" checked={previouslyRanked}
          onChange={(e) => { setPreviouslyRanked(e.target.checked); setLimit(48) }} /> Ranked in Enemies</label>
        {target && current && <button type="button" className="rp-enemy-secondary" disabled={disabled} onClick={clear}>Clear slot</button>}
        {target && current && subtypes.length > 0 && subtype !== (current.subtype ?? '') &&
          <button type="button" className="rp-enemy-secondary" disabled={disabled} onClick={updateSubtype}>Update subtype</button>}
        {(target || selected) && <button type="button" className="rp-enemy-secondary" onClick={cancel}>Cancel selection</button>}
      </div>
      <div className="rp-enemy-pool-layout" data-inspecting={Boolean(inspected)}>
        <div>
          {!shown.length && <p className="rp-empty">No candidates match.</p>}
          <div className="rp-enemy-candidates">
            {shown.slice(0, limit).map((candidate) => <div className="rp-enemy-candidate" key={candidate.id}>
              <button type="button" className="rp-candidate" aria-pressed={candidate.id === selected?.id} disabled={disabled} onClick={() => choose(candidate)}>
                <CharacterAvatar entry={candidateEntry(candidate)} portraits={portraits} />
                <span><strong>{candidate.name}</strong><small>{sourceLabel(candidate.franchise)} · {sourceRank(candidate)}</small>
                  {board.game === 'quest' && candidate.questCategory && <small>Quest · {questCategoryName(candidate.questCategory)}</small>}
                </span>
              </button>
              <button type="button" className="rp-enemy-art-button" aria-label={`View source art for ${candidate.name}`}
                aria-pressed={inspected?.id === candidate.id} onClick={() => inspect(candidate)}>Art</button>
            </div>)}
          </div>
          {shown.length > limit && <button type="button" className="rp-enemy-secondary" onClick={() => setLimit(limit + 48)}>Show more</button>}
        </div>
        {inspected && <EnemySourcePanel candidate={inspected} close={closeArt}
          rank={canRankInspected ? () => choose(inspected) : undefined} />}
      </div>
  </section>
}

export function EnemyRankings({ game, active, live, portraits }: {
  game: EnemyRankGame; active: boolean; live: boolean; portraits: PortraitCatalog
}) {
  const route = `/api/ranker/enemy-ranks/${game}`
  const [loaded, setLoaded] = useState<EnemyRankData | null>(null)
  const [draft, setDraft] = useState<EnemyRankBoard | null>(null)
  const [kingdomId, setKingdomId] = useState('aldenmark')
  const [side, setSide] = useState(0)
  const [selection, setSelection] = useState<{ slot: EnemyRankSlot } | { id: string } | null>(null)
  const [subtype, setSubtype] = useState('')
  const [inspected, setInspected] = useState<EnemyRankCandidate | null>(null)
  const pool = useRef<HTMLElement>(null)
  const rows = useRef<HTMLDivElement>(null)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [loadError, setLoadError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const title = ENEMY_RANK_TABS.find(({ id }) => id === game)!.label

  useEffect(() => {
    if (!active || loaded) return
    const abort = new AbortController()
    void request<EnemyRankData>(route, { signal: abort.signal }).then((result) => {
      if (abort.signal.aborted) return
      setLoaded(result)
      setDraft(result.board)
    }).catch(() => { if (!abort.signal.aborted) setLoadError(true) })
    return () => abort.abort()
  }, [active, loaded, route, attempt])

  const reload = () => {
    setLoaded(null)
    setDraft(null)
    setLoadError(false)
    setMessage('')
    setSelection(null)
    setSubtype('')
    setInspected(null)
    setAttempt((count) => count + 1)
  }
  const save = async () => {
    if (!draft || saving) return
    setSaving(true)
    setMessage('Saving…')
    try {
      const board = await request<EnemyRankBoard>(route, { method: 'PUT', body: JSON.stringify(draft) })
      setLoaded((current) => current && { ...current, board })
      setDraft(board)
      setMessage(`${live ? 'Rankings published' : 'Draft saved'} · r${board.revision}`)
    } catch (error) {
      setMessage(error instanceof ApiError ? (error.body as { error?: string })?.error ?? 'Could not save rankings.' : 'Could not save rankings.')
    } finally { setSaving(false) }
  }

  const candidates = useMemo(() => new Map(loaded?.candidates.map((candidate) => [candidate.id, candidate])), [loaded])
  const kingdom = QUEST_ENEMY_KINGDOMS.find(({ id }) => id === kingdomId) ?? QUEST_ENEMY_KINGDOMS[0]!
  const power = game === 'quest' ? kingdom.powers[side] : undefined
  const target = selection && 'slot' in selection ? selection.slot : null
  const selected = selection && 'id' in selection ? candidates.get(selection.id) : undefined
  const dirty = draft !== loaded?.board
  const filled = Object.entries(draft?.slots ?? {}).filter(([key, pick]) => pick && isEnemyRankSlot(game, key)).length
  const cancelSelection = () => { setSelection(null); setSubtype('') }
  const setPick = (slot: EnemyRankSlot, pick: EnemyRankPick | null) => {
    if (saving || !draft) return
    const slots = { ...draft.slots, [slot.key]: pick }
    if (pick) for (const [key, previous] of Object.entries(slots)) {
      if (previous?.id === pick.id && !isEnemyRankSlot(game, key)) delete slots[key]
    }
    setDraft({ ...draft, slots })
    setMessage('')
  }
  const assign = (slot: EnemyRankSlot, id: string) => {
    setPick(slot, { id, ...(subtype ? { subtype } : {}) })
    cancelSelection()
  }
  const selectSlot = (slot: EnemyRankSlot) => {
    if (selected) { assign(slot, selected.id); return }
    setSelection({ slot })
    setSubtype(draft?.slots[slot.key]?.subtype ?? '')
    pool.current?.scrollIntoView({ block: 'start' })
  }
  return <section className="rp-board rp-enemy-board" aria-label={title} hidden={!active}>
    <header className="rp-board-head"><div><h2>{title}</h2>
      {draft && <p>{game === 'quest' ? `${filled} / ${QUEST_ENEMY_RANK_TOTAL} ranked` : `${filled} ranked`}</p>}
    </div><a className="rp-shortlist-link" href={`/ranker/${game}`}>{game === 'quest' ? 'Quest casting' : 'Cyberpunk casting'}</a></header>
    {loadError && <div className="rp-enemy-actions"><p role="alert">Could not load enemy ranks.</p><button type="button"
      className="rp-enemy-secondary" onClick={reload}>Try again</button></div>}
    {!draft && !loadError && <p className="rp-empty" role="status">Loading enemy ranks…</p>}
    {draft && <>
      <div className="rp-enemy-actions">
        <p role="status">{message || (dirty ? 'Unsaved changes' : `${live ? 'Published' : 'Draft'} revision ${draft.revision}`)}</p>
        <button type="button" className="rp-enemy-secondary" disabled={saving || !dirty} onClick={reload}>Reload saved rankings</button>
        <button type="button" className="rp-primary" disabled={saving || !dirty} onClick={() => void save()}>{live ? 'Publish rankings' : 'Save local draft'}</button>
      </div>
      {power && <div className="rp-enemy-powers">
        <div className="rp-band-switch" role="group" aria-label="Kingdom">
          {QUEST_ENEMY_KINGDOMS.map(({ id, name }) => <button type="button" key={id} aria-pressed={id === kingdom.id}
            onClick={() => { setKingdomId(id); setSide(0); cancelSelection() }}>{name}</button>)}
        </div>
        <div className="rp-enemy-power-options" role="group" aria-label="Antagonist power">
          {kingdom.powers.map((item, i) => <button type="button" key={item.id} aria-pressed={power.id === item.id}
            onClick={() => { setSide(i); cancelSelection() }}>
            <small>{item.position}</small><strong>{item.name}</strong><span>{item.faction}</span>
            <small>{item.slots.filter(({ key }) => draft.slots[key]).length} / {item.slots.length} ranked</small>
          </button>)}
        </div>
      </div>}
      <div ref={rows} className="rp-enemy-rows">
        {selected && <div className="rp-enemy-placement">
          <p role="status">Choose a slot for <strong>{selected.name}</strong>.</p>
          <button type="button" className="rp-enemy-secondary" onClick={cancelSelection}>Cancel selection</button>
        </div>}
        {ENEMY_RANKS.map(({ id, label }) => {
          const slots = power ? power.slots.filter(({ rank }) => rank === id) : cyberpunkRankSlots(draft, id)
          const next = game === 'cyberpunk' ? nextCyberpunkSlot(draft, id) : undefined
          const count = slots.filter(({ key }) => draft.slots[key]).length
          return <section className="rp-enemy-row" key={id} aria-label={label}>
            <header><h3>{label}</h3><small>{power ? `${count} / ${slots.length} ranked` : `${count} ranked`}</small></header>
            <div className="rp-enemy-slots">
              {slots.map((slot) => {
                const pick = draft.slots[slot.key]
                const candidate = pick && candidates.get(pick.id)
                return <div className="rp-enemy-slot-card" key={slot.key}>
                  <button type="button" className="rp-enemy-slot" data-open={!pick} disabled={saving}
                  aria-label={pick ? `Edit ${slotTitle(slot)} · ${candidate?.name ?? 'Unavailable candidate'}` : `Choose for ${slotTitle(slot)}`}
                  aria-pressed={target?.key === slot.key} onClick={() => selectSlot(slot)}>
                  <small>{String(slot.spot).padStart(2, '0')}</small>
                  {candidate && <CharacterAvatar entry={candidateEntry(candidate)} portraits={portraits} />}
                  <strong>{candidate?.name ?? (pick ? 'Unavailable candidate' : 'Open')}</strong>
                  {pick?.subtype && <small>{pick.subtype}</small>}
                  {slot.power && candidate?.questCategory && candidate.questCategory !== slot.power &&
                    <small>Quest category · {questCategoryName(candidate.questCategory)}</small>}
                  </button>
                  {candidate && <button type="button" className="rp-enemy-art-button" aria-label={`View source art for ${candidate.name}`}
                    aria-pressed={inspected?.id === candidate.id} onClick={() => setInspected(candidate)}>Art</button>}
                </div>
              })}
              {next && <button type="button" className="rp-enemy-slot" data-open="true" disabled={saving}
                aria-label={`Add candidate to ${label}`} aria-pressed={target?.key === next.key}
                onClick={() => selectSlot(next)}>+ Add candidate</button>}
            </div>
          </section>
        })}
      </div>
      {loaded && <UnrankedEnemies panelRef={pool} target={target} selected={selected} current={target ? draft.slots[target.key] : null}
        candidates={loaded.candidates} board={draft} portraits={portraits} subtypes={power?.subtypes ?? []} subtype={subtype}
        disabled={saving} inspected={inspected} inspect={setInspected} closeArt={() => setInspected(null)}
        setSubtype={setSubtype} cancel={cancelSelection}
        clear={() => { if (target) setPick(target, null); cancelSelection() }}
        updateSubtype={() => {
          const pick = target && draft.slots[target.key]
          if (target && pick) setPick(target, { id: pick.id, ...(subtype ? { subtype } : {}) })
        }}
        choose={(candidate) => {
          if (target) { assign(target, candidate.id); return }
          setSelection({ id: candidate.id })
          rows.current?.scrollIntoView({ block: 'start' })
        }} />}
    </>}
  </section>
}
