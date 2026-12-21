
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CANON_SLOT, CROSSOVER_FRANCHISES, FRANCHISE_RANKINGS, franchiseAssignments, parseRankerCanon, relationshipKey, relationshipPicksFor,
  type FranchiseRanking, type RankerCanon, type UmaTier } from '@uma-platform/tiers'
import { Link, useSearchParams } from 'react-router'
import { ApiError, request } from '../../../api/client'
import type { RankerData } from '../data'
import { CyberpunkParties } from './CyberpunkParties'
import { FranchiseBoard } from './FranchiseBoard'
import { CrossoverSources } from './CrossoverSources'
import { Relationships } from './Relationships'
import { applyEdit, automaticDraft, bandLabel, isExclusionEdit, isRelationshipEdit, reviewFranchiseMove, seedRoster,
  type BandSet, type Edit, type FranchiseEdit, type PreviewState, type Roster } from './model'
import { DEFAULT_PORTRAIT_MODE, PORTRAIT_MODES, portraitCatalog, type BaseArtPortraitIndex, type PortraitCatalog, type PortraitMode,
  type PublishedEnemyGame, type PublishedWorld, type QuestPortraitIndex } from './previews'
import './preview.css'

type View = `franchise-${FranchiseRanking}` | 'relationships' | 'cyberpunk-parties'
const previewMode = import.meta.env.DEV && import.meta.env.VITE_RANKER_PREVIEW === '1'

const describeDestination = (at: FranchiseEdit['at']) => {
  if (at === 'shortlist') return 'Unranked'
  if (at === 'out') return 'Not Using'
  const [tier, spot] = at.split(':')
  return `${bandLabel(tier as UmaTier)} · Spot ${spot}`
}

function isEdit(value: unknown): value is Edit {
  if (typeof value !== 'object' || value === null || !('kind' in value)) return false
  if (value.kind === 'link' || value.kind === 'unlink') return 'from' in value && 'to' in value &&
    typeof value.from === 'string' && typeof value.to === 'string'
  return value.kind === 'franchise-place' && 'board' in value && FRANCHISE_RANKINGS.some(({ id }) => id === value.board) &&
    'id' in value && typeof value.id === 'string' && 'from' in value && (value.from === null || typeof value.from === 'string' && CANON_SLOT.test(value.from)) &&
    'at' in value && typeof value.at === 'string' && (value.at === 'shortlist' || value.at === 'out' || CANON_SLOT.test(value.at)) &&
    'replace' in value && (value.replace === null || typeof value.replace === 'string')
}

function savedEdits(key: string): Edit[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    return Array.isArray(value) ? value.filter(isEdit) : []
  } catch {
    return []
  }
}

function Editor({ roster, portraits, canon, portraitMode, choosePortraits }: {
  roster: Roster
  portraits: PortraitCatalog
  canon: RankerCanon
  portraitMode: PortraitMode
  choosePortraits: (mode: PortraitMode) => void
}) {
  const key = `uma-ranker-cloud-draft/1/${roster.seedKey}`
  const [edits, setEdits] = useState(() => savedEdits(key))
  const latestEdits = useRef(edits)
  const storedDraft = useRef(edits.length ? JSON.stringify(edits) : null)
  const inFlight = useRef(false)
  const retriedConflict = useRef(false)
  const [published, setPublished] = useState(canon)
  const [saving, setSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')
  const [autoPaused, setAutoPaused] = useState(false)
  const [storageFailed, setStorageFailed] = useState(false)
  const [view, setView] = useState<View>(() =>
    new URLSearchParams(window.location.search).get('tab') === 'cyberpunk-parties' ? 'cyberpunk-parties' : 'franchise-uma')
  const [searchParams, setSearchParams] = useSearchParams()
  const source = CROSSOVER_FRANCHISES.find((id) => id === searchParams.get('source'))
  const onSources = Boolean(source) || searchParams.get('source') === 'all'
  const currentView = onSources ? null : view
  const [bandSet, setBandSet] = useState<BandSet>('tiers')
  const [showExcluded, setShowExcluded] = useState(false)
  const [query, setQuery] = useState('')
  const state = useMemo(() => {
    const start = published.state
    const seeded: PreviewState = { ...start, relationshipPicks: relationshipPicksFor(start, roster.entries) }
    return edits.reduce((previous, edit) => applyEdit(roster, previous, edit), seeded)
  }, [edits, roster, published])
  const franchise = FRANCHISE_RANKINGS.find(({ id }) => currentView === `franchise-${id}`)
  const onCyberpunkParties = currentView === 'cyberpunk-parties'
  const [openedCyberpunkParties, setOpenedCyberpunkParties] = useState(onCyberpunkParties)
  const pending = edits.length > 0
  const automatic = useMemo(() => automaticDraft(roster, published.state, edits), [edits, published, roster])
  const ranked = [...franchiseAssignments(state).keys()].length
  const automaticReady = automatic.edits.length > 0

  const save = useCallback((next: Edit[]) => {
    latestEdits.current = next
    setEdits(next)
    try {
      if (next.length) {
        const serialized = JSON.stringify(next)
        localStorage.setItem(key, serialized)
        storedDraft.current = serialized
      } else if (localStorage.getItem(key) === storedDraft.current) {
        localStorage.removeItem(key)
        storedDraft.current = null
      }
      setStorageFailed(false)
    } catch {
      setStorageFailed(true)
    }
  }, [key])
  const edit = (change: Edit): boolean => {
    if (applyEdit(roster, state, change) === state) return false
    if (!inFlight.current) { setSaveMessage(''); retriedConflict.current = false; setAutoPaused(false) }
    save([...latestEdits.current, change])
    return true
  }
  const publish = useCallback(async (batch: Edit[], desired: PreviewState) => {
    if (!batch.length || inFlight.current) return
    const intended = new Map(batch.filter(isRelationshipEdit).map((change) => [relationshipKey(change), change.kind === 'link']))
    const actual = new Set(desired.relationshipPicks?.map(relationshipKey))
    const sent = new Set(batch.filter((change) => !isRelationshipEdit(change) ||
      intended.get(relationshipKey(change)) === actual.has(relationshipKey(change))))
    const label = batch.some((change) => change.kind === 'franchise-place' && !isExclusionEdit(change)) ? 'Ranking changes' :
      batch.some(isExclusionEdit) ? (batch.some(isRelationshipEdit) ? 'Not Using and relationship changes' : 'Not Using changes') : 'Relationships'
    if (!sent.size) {
      setAutoPaused(true)
      setSaveMessage('Those relationship picks need available ranking spots. The browser kept your draft.')
      return
    }
    const finish = () => {
      const remaining = latestEdits.current.filter((change) => !sent.has(change))
      save(remaining)
      setAutoPaused(false)
      retriedConflict.current = false
      setSaveMessage(`${label} saved to cloud.`)
    }
    if (JSON.stringify(desired) === JSON.stringify(published.state)) { finish(); return }
    inFlight.current = true
    setSaving(true)
    setSaveMessage('Saving to cloud…')
    try {
      const next = await request<RankerCanon>('/api/ranker/canon', {
        method: 'PUT', body: JSON.stringify({ revision: published.revision, state: desired }),
      })
      setPublished(next)
      finish()
    } catch (error) {
      const conflict = error instanceof ApiError && error.status === 409
      if (conflict && !retriedConflict.current) {
        try {
          const current = parseRankerCanon((error.body as { current?: unknown })?.current)
          if (current.revision > published.revision) {
            retriedConflict.current = true
            setPublished(current)
            setSaveMessage('Retrying against the latest cloud revision…')
            return
          }
        } catch { /* Keep the browser draft if the latest revision was unavailable. */ }
      }
      setAutoPaused(true)
      const message = error instanceof ApiError ? (error.body as { error?: string })?.error ?? error.message : String(error)
      setSaveMessage(conflict ? 'A newer revision was published. Reload to retry this browser draft.' : `Save failed. ${message}`)
    } finally {
      inFlight.current = false
      setSaving(false)
    }
  }, [published, save])

  useEffect(() => {
    if (saving || autoPaused || !automaticReady) return
    const timer = window.setTimeout(() => {
      const draft = automaticDraft(roster, published.state, latestEdits.current)
      void publish(draft.edits, draft.state)
    }, 350)
    return () => window.clearTimeout(timer)
  }, [published, saving, autoPaused, roster, automaticReady, publish])

  const retryAutomaticSave = useCallback(() => {
    retriedConflict.current = false
    setSaveMessage('')
    setAutoPaused(false)
  }, [])
  useEffect(() => {
    if (!autoPaused || !pending) return
    window.addEventListener('online', retryAutomaticSave)
    return () => window.removeEventListener('online', retryAutomaticSave)
  }, [autoPaused, pending, retryAutomaticSave])

  const resolveMove = (move: FranchiseEdit, revised: FranchiseEdit | null) => {
    if (inFlight.current) return
    save(latestEdits.current.flatMap((edit) => edit === move ? revised ? [revised] : [] : [edit]))
    retryAutomaticSave()
  }

  useEffect(() => {
    if (!storageFailed || !edits.length) return
    const preventLoss = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = '' }
    window.addEventListener('beforeunload', preventLoss)
    return () => window.removeEventListener('beforeunload', preventLoss)
  }, [storageFailed, edits.length])

  const changeView = (next: View) => {
    if (onSources || next === 'cyberpunk-parties' || view === 'cyberpunk-parties') {
      const params = new URLSearchParams(searchParams)
      params.delete('source')
      if (next === 'cyberpunk-parties') {
        setOpenedCyberpunkParties(true)
        params.set('tab', 'cyberpunk-parties')
      } else params.delete('tab')
      setSearchParams(params, { replace: true })
    }
    setView(next); setQuery(''); setShowExcluded(false)
  }
  return <div className="rp">
    <header className="rp-top">
      <div className="rp-inner rp-top-inner">
        <span className="rp-mark" aria-hidden="true">U</span>
        <span className="rp-brand">Uma Platform</span>
        <a href="/" className="rp-brand">Platform home</a>
        <span className="rp-status"><i /> {previewMode ? 'Local preview · ' : ''}Canon r{published.revision}</span>
      </div>
    </header>
    <main className="rp-inner">
      <section className="rp-intro">
        <h1>Uma Ranker</h1>
        <dl className="rp-summary">
          <div><dt>Ranked characters</dt><dd>{ranked}</dd></div>
        </dl>
      </section>
      <nav className="rp-nav" aria-label="Ranker">
        {FRANCHISE_RANKINGS.map(({ id, label }) => <button type="button" key={id} aria-pressed={currentView === `franchise-${id}`}
          onClick={() => changeView(`franchise-${id}`)}>{label}</button>)}
        <Link className="rp-shortlist-link" to="?source=all" aria-current={onSources ? 'page' : undefined}>Franchises</Link>
        <button type="button" aria-pressed={currentView === 'relationships'} onClick={() => changeView('relationships')}>Relationships</button>
        <button type="button" aria-pressed={onCyberpunkParties} onClick={() => changeView('cyberpunk-parties')}>Cyberpunk Parties</button>
        <a className="rp-shortlist-link" href="/ranker/enemies">Enemies Authoring</a>
      </nav>
      <div className="rp-workspace">
        <div className="rp-toolbar">
          {franchise && <>
            <div className="rp-band-switch" role="group" aria-label="Rank rows">
              <button type="button" aria-pressed={!showExcluded && bandSet === 'tiers'} onClick={() => { setShowExcluded(false); setBandSet('tiers') }}>Tiers 1–4</button>
              <button type="button" aria-pressed={!showExcluded && bandSet === 'dlc'} onClick={() => { setShowExcluded(false); setBandSet('dlc') }}>DLC 1–4</button>
              <button type="button" aria-pressed={showExcluded} onClick={() => setShowExcluded(true)}>Not Using</button>
            </div>
            <label className="rp-search"><span aria-hidden="true">⌕</span><input type="search" value={query} placeholder="Find a character or franchise" aria-label="Find a character or franchise" onChange={(event) => setQuery(event.target.value)} /></label>
            {!showExcluded && <a className="rp-shortlist-link" href="#rp-shortlist">Unranked ↓</a>}
          </>}
          <div className="rp-band-switch rp-portrait-switch" role="group" aria-label="Portrait source">
            {PORTRAIT_MODES.map(({ id, name }) => <button type="button" key={id} aria-pressed={portraitMode === id}
              onClick={() => choosePortraits(id)}>{name}</button>)}
          </div>
          {!onCyberpunkParties && <div className="rp-preview-controls">
            <span role="status">
              {saveMessage || (pending ? 'Automatic edits pending.' : '')}
              {pending && (storageFailed ? ' Keep this page open. Browser storage failed.' : !saving && ' Draft saved in this browser.')}
            </span>
            {autoPaused && pending && <button type="button" onClick={retryAutomaticSave}>Retry automatic save</button>}
            <button type="button" disabled={saving || !pending} onClick={() => save(edits.slice(0, -1))}>Undo</button>
          </div>}
        </div>
        {!onCyberpunkParties && automatic.conflicts.length > 0 && <section className="rp-board rp-save-conflicts" aria-label="Ranking moves to review">
          <h2>Ranking moves to review</h2>
          <p>The source or destination differs from the current cloud ranking. These moves are still in this browser.</p>
          <ul>{automatic.conflicts.map((move) => {
            const revised = reviewFranchiseMove(roster, automatic.state, move)
            const occupant = revised?.replace ? roster.entries.get(revised.replace)?.name : undefined
            const otherBoards = franchiseAssignments(automatic.state).get(move.id)?.filter((board) => board !== move.board)
            return <li key={move.board}>
              <div><strong>{roster.entries.get(move.id)?.name ?? move.id}</strong> · {move.board.toUpperCase()} · {describeDestination(move.at)}
                {occupant && <p>{occupant} currently occupies that spot.</p>}
                {otherBoards?.length ? <p>Ranked on {otherBoards.map((board) => board.toUpperCase()).join(', ')}. Move to Unranked there to use this board.</p> : null}
              </div>
              <button type="button" disabled={saving} onClick={() => resolveMove(move, null)}>Discard this draft move</button>
              {revised && <button type="button" className="rp-primary" disabled={saving} onClick={() => resolveMove(move, revised)}>
                {occupant ? revised.from ? `Swap with ${occupant}` : `Replace ${occupant}` : 'Save this move'}
              </button>}
            </li>
          })}</ul>
        </section>}
        {onSources && <CrossoverSources key={source ?? 'all'} source={source} roster={roster} state={state}
          portraits={portraits} edit={edit} />}
        {franchise && <FranchiseBoard key={franchise.id} board={franchise.id} roster={roster} state={state}
          portraits={portraits} query={query.trim()} bandSet={bandSet} showExcluded={showExcluded} edit={edit} />}
        {currentView === 'relationships' && <Relationships roster={roster} state={state} portraits={portraits} edit={edit} />}
        {openedCyberpunkParties && <CyberpunkParties active={onCyberpunkParties} roster={roster}
          state={published.state} portraits={portraits} />}
      </div>
    </main>
  </div>
}

export default function RankerPreview({ preview = false }: { preview?: boolean }) {
  const [roster, setRoster] = useState<Roster | null>(null)
  const [canon, setCanon] = useState<RankerCanon>()
  const [worlds, setWorlds] = useState<PublishedWorld[]>([])
  const [questPortraits, setQuestPortraits] = useState<QuestPortraitIndex | null>(null)
  const [baseArt, setBaseArt] = useState<BaseArtPortraitIndex | null>(null)
  const [enemyGames, setEnemyGames] = useState<PublishedEnemyGame[]>([])
  const [portraitMode, setPortraitMode] = useState<PortraitMode>(() => {
    try {
      const saved = localStorage.getItem('uma-ranker-portrait-source')
      return PORTRAIT_MODES.find(({ id }) => id === saved)?.id ?? DEFAULT_PORTRAIT_MODE
    } catch { return DEFAULT_PORTRAIT_MODE }
  })
  const portraits = useMemo(() => portraitCatalog(worlds, enemyGames, questPortraits, portraitMode, baseArt), [worlds, enemyGames, questPortraits, portraitMode, baseArt])
  const [error, setError] = useState<string | null>(null)
  const choosePortraits = (mode: PortraitMode) => {
    setPortraitMode(mode)
    try { localStorage.setItem('uma-ranker-portrait-source', mode) } catch { /* The selection still works for this visit. */ }
  }

  useEffect(() => {
    const controller = new AbortController()
    const options = { signal: controller.signal }
    if (previewMode && preview) void navigator.serviceWorker?.register('/ranker/preview-portrait-worker.js', { scope: '/ranker/preview' }).catch(() => undefined)
    void request<RankerData>('/api/ranker', options).then((data) => {
      if (controller.signal.aborted) return
      if (!data.canon) throw new Error('The five boards have not been published here yet.')
      setCanon(data.canon)
      setRoster(seedRoster(data, data.canon))
    })
      .catch((failure: unknown) => {
        if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : String(failure))
      })
    void request<PublishedWorld[]>('/api/art/universes', options)
      .then((albums) => { if (!controller.signal.aborted) setWorlds(albums) })
      .catch(() => undefined)
    void request<QuestPortraitIndex>('/api/ranker/content/quest-portraits/index.json', options)
      .then((index) => { if (!controller.signal.aborted) setQuestPortraits(index) })
      .catch(() => undefined)
    void request<BaseArtPortraitIndex>('/api/ranker/content/portraits/base-art.json', { ...options, cache: 'no-cache' })
      .then((index) => { if (!controller.signal.aborted) setBaseArt(index) })
      .catch(() => undefined)
    void request<PublishedEnemyGame[]>('/api/enemy-art/games', options)
      .then((games) => { if (!controller.signal.aborted) setEnemyGames(games) })
      .catch(() => undefined)
    return () => controller.abort()
  }, [preview])

  if (roster && canon) return <Editor roster={roster} portraits={portraits} canon={canon}
    portraitMode={portraitMode} choosePortraits={choosePortraits} />
  return <div className="rp rp-loading" role={error ? 'alert' : 'status'}>
    <h1>Uma Ranker</h1>
    <p>{error ?? 'Loading the boards…'}</p>
    {error && <button type="button" onClick={() => window.location.reload()}>Try again</button>}
  </div>
}
