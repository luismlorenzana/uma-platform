import { ENEMY_GAMES, ENEMY_SLOT_RANKS, type EnemyAuthoringBoard, type EnemyAuthoringSlot, type EnemyGame } from '@uma-platform/tiers'
import { AppFrame, PlaceHeader } from '@luismlorenzana/uma-kit/shell'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { ApiError, request } from '../../api/client'
import { Art } from './art'
import './enemy-authoring.css'

const route = '/api/ranker/enemy-authoring'
const pageSize = 30
const games = { farm: 'Uma Farm', quest: 'Uma Quest', cyberpunk: 'Uma Cyberpunk' }
const ranks = { queen: 'Queen', herald: 'Herald', lieutenant: 'Lieutenant' }
interface Candidate { id: string; name: string; face: string | null; art: string | null }
interface Data { board: EnemyAuthoringBoard; candidates: Candidate[] }
const title = (slot: EnemyAuthoringSlot) => ranks[slot.rank] + (slot.rank === 'queen' ? '' : ' ' + slot.number)
const kind = (path: string | null) => path?.startsWith('assets/') ? 'pack' : 'release'

function SourceArtDialog({ candidate, close }: { candidate: Candidate; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const viewport = useRef<HTMLDivElement>(null)
  const [zoomed, setZoomed] = useState(false)
  const art = candidate.art ?? candidate.face
  useEffect(() => { dialog.current?.showModal() }, [])
  return <dialog ref={dialog} className="ea-dialog" aria-labelledby="ea-art-title" onClose={close}>
    <header>
      <h2 id="ea-art-title">{candidate.name}</h2>
      {art && <button type="button" aria-pressed={zoomed} onClick={() => {
        if (zoomed) viewport.current?.scrollTo(0, 0)
        setZoomed(!zoomed)
      }}>2× zoom</button>}
      <button type="button" autoFocus onClick={() => dialog.current?.close()}>Close</button>
    </header>
    {art ? <div ref={viewport} className="ea-art-viewport" data-zoomed={zoomed} tabIndex={0} aria-label="Source image">
      <Art path={art} kind={kind(art)} alt={candidate.name} className="ea-full" />
    </div> : <p>No source art available.</p>}
  </dialog>
}

export function EnemyAuthoring() {
  const navigate = useNavigate()
  const poolHeading = useRef<HTMLHeadingElement>(null)
  const [data, setData] = useState<Data | null>(null)
  const [game, setGame] = useState<EnemyGame>('cyberpunk')
  const [court, setCourt] = useState('')
  const [reserved, setReserved] = useState(false)
  const [target, setTarget] = useState<EnemyAuthoringSlot | null>(null)
  const [inspected, setInspected] = useState<Candidate | null>(null)
  const [search, setSearch] = useState('')
  const [view, setView] = useState<'unranked' | 'excluded'>('unranked')
  const [limit, setLimit] = useState(pageSize)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [loadError, setLoadError] = useState('')
  const [version, reload] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    void request<Data>(route, { signal: controller.signal }).then(result => {
      setData({ ...result, candidates: [...result.candidates].sort((a, b) => a.name.localeCompare(b.name)) })
      setLoadError('')
    }).catch(error => {
      if (!controller.signal.aborted) setLoadError(error instanceof ApiError && error.status === 404
        ? 'The shared enemy roster is awaiting installation.' : 'Could not load the enemy roster.')
    })
    return () => controller.abort()
  }, [version])

  async function save(sharedPicks: Record<string, string>, wontRank: string[], success: string) {
    if (!data || saving) return
    setSaving(true)
    setMessage('Saving…')
    try {
      const board = await request<EnemyAuthoringBoard>(route, {
        method: 'PUT', body: JSON.stringify({ revision: data.board.revision, sharedPicks, wontRank }),
      })
      setData({ ...data, board })
      setMessage(success)
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setData(null)
        reload(current => current + 1)
        setMessage('Another edit was saved. Check the refreshed board and try again.')
      } else setMessage('Could not save the change. Try again.')
    } finally { setSaving(false) }
  }

  const selectedCourt = data?.board.roster.courts.find(item => item.system === court) ?? data?.board.roster.courts[0]
  const picks = data?.board.sharedPicks ?? {}
  const wontRank = data?.board.wontRank ?? []
  const used = new Set(Object.values(picks)), excluded = new Set(wontRank)
  const candidates = data?.candidates ?? []
  const byId = new Map(candidates.map(candidate => [candidate.id, candidate]))
  const unranked = candidates.filter(candidate => !used.has(candidate.id) && !excluded.has(candidate.id))
  const pool = view === 'unranked' ? unranked : candidates.filter(candidate => excluded.has(candidate.id))
  const shown = pool.filter(candidate => candidate.name.toLowerCase().includes(search.trim().toLowerCase()))
  const slots = data?.board.roster.slots.filter(slot => slot.system === selectedCourt?.system && (reserved || !slot.reserved)) ?? []
  const targetPick = target ? picks[target.id] : undefined
  const targetSource = targetPick ? byId.get(targetPick) : undefined

  function selectSlot(slot: EnemyAuthoringSlot) {
    setTarget(slot)
    setView('unranked')
    if (window.matchMedia('(max-width: 62rem)').matches) {
      poolHeading.current?.focus({ preventScroll: true })
      poolHeading.current?.scrollIntoView({ block: 'start' })
    }
  }

  function clearSlot(exclude = false) {
    if (!target) return
    const next = { ...picks }
    delete next[target.id]
    if (exclude && targetSource) {
      void save(next, [...wontRank, targetSource.id], targetSource.name + ' moved to Won’t Rank.')
    } else void save(next, wontRank, 'Slot cleared across all three games.')
  }

  return <AppFrame top={<PlaceHeader title="Enemies Authoring" words={{ back: 'Back to Ranker', about: 'About' }} onBack={() => void navigate('/ranker')} />}>
    <main className="enemy-authoring" aria-label="Shared enemy ranking" tabIndex={0}>
      <div className="ea-inner">
        {loadError ? <div className="ea-empty"><p>{loadError}</p><button type="button" onClick={() => {
          setLoadError('')
          reload(current => current + 1)
        }}>Retry</button></div> : !data ? <p role="status">Loading shared roster…</p> : <>
          <header className="ea-top">
            <div>
              <h2>Nikke enemy roster</h2>
              <p>{Object.keys(picks).length} of {data.board.roster.slots.length} assigned across all three games</p>
            </div>
            <div className="ea-toolbar">
              <label>World labels <select value={game} onChange={event => {
                const next = ENEMY_GAMES.find(id => id === event.target.value)
                if (next) setGame(next)
              }}>{ENEMY_GAMES.map(id => <option key={id} value={id}>{games[id]}</option>)}</select></label>
              <label><input type="checkbox" checked={reserved} onChange={event => {
                setReserved(event.target.checked)
                if (!event.target.checked && target?.reserved) setTarget(null)
              }} /> Show DLC</label>
            </div>
          </header>
          <nav className="ea-courts" aria-label="Courts">
            {data.board.roster.courts.map(item => {
              const visible = data.board.roster.slots.filter(slot => slot.system === item.system && (reserved || !slot.reserved))
              const filled = visible.filter(slot => picks[slot.id]).length
              return <button key={item.system} type="button" aria-pressed={selectedCourt?.system === item.system}
                onClick={() => { setCourt(item.system); setTarget(null) }}>{item.home[game]} <span>{filled}/{visible.length}</span></button>
            })}
          </nav>
          <div className="ea-workspace">
            <section className="ea-board" aria-label="Court slots">
              {(['outer', 'inner'] as const).map(position => {
                const members = slots.filter(slot => slot.position === position)
                return <section className="ea-power" key={position}>
                  <div className="ea-power-head"><h3>{members[0]?.variants[game]}</h3><span>{position}</span></div>
                  {ENEMY_SLOT_RANKS.map(rank => <div className="ea-rank" key={rank}>
                    <div className="ea-slots">{members.filter(slot => slot.rank === rank).map(slot => {
                      const id = picks[slot.id], pick = id ? byId.get(id) : undefined
                      const face = pick?.face ?? pick?.art ?? null
                      return <button key={slot.id} id={'enemy-slot-' + slot.id} className="ea-slot" type="button"
                        data-open={!id} aria-pressed={target?.id === slot.id} onClick={() => selectSlot(slot)}>
                        {face && <Art path={face} kind={kind(face)} alt="" className="ea-slot-face" />}
                        <span><strong>{title(slot)}</strong><small>{slot.reserved ? 'DLC' : 'Act ' + slot.act}</small>
                          <span>{pick?.name ?? id ?? 'Open'}</span></span>
                      </button>
                    })}</div>
                  </div>)}
                </section>
              })}
            </section>
            <section className="ea-pool" aria-labelledby="ea-pool-title">
              <header className="ea-pool-head">
                <div className="ea-pool-heading">
                  <h2 ref={poolHeading} id="ea-pool-title" tabIndex={-1}>Candidates</h2>
                  <p role="status">{message}</p>
                </div>
                {target ? <div className="ea-target">
                  <div><strong>{title(target)}</strong><span>{target.variants[game]}</span>
                    <a href={'#enemy-slot-' + target.id}>View slot</a></div>
                  {targetPick && <div className="ea-target-actions">
                    {targetSource && <button type="button" onClick={() => setInspected(targetSource)}>View art</button>}
                    <button type="button" disabled={saving} onClick={() => clearSlot()}>Unrank</button>
                    {targetSource && <button type="button" disabled={saving} onClick={() => clearSlot(true)}>Won’t Rank</button>}
                  </div>}
                </div> : <p className="ea-hint">Select a slot to assign a candidate.</p>}
                <div className="ea-toolbar ea-pool-tools" aria-label="Candidate filters">
                  <div className="ea-pool-tabs">
                    <button type="button" aria-pressed={view === 'unranked'} onClick={() => { setView('unranked'); setLimit(pageSize) }}>
                      Unranked <span>{unranked.length}</span>
                    </button>
                    <button type="button" aria-pressed={view === 'excluded'} onClick={() => { setView('excluded'); setLimit(pageSize) }}>
                      Won’t Rank <span>{wontRank.length}</span>
                    </button>
                  </div>
                  <input type="search" aria-label="Search Nikke candidates" placeholder="Search Nikke characters" value={search}
                    onChange={event => { setSearch(event.target.value); setLimit(pageSize) }} />
                </div>
              </header>
              <div className="ea-candidates">
                {shown.slice(0, limit).map(candidate => {
                  const path = candidate.face ?? candidate.art
                  return <article key={candidate.id} className="ea-candidate">
                    <button type="button" className="ea-portrait" aria-label={'View source art for ' + candidate.name} onClick={() => setInspected(candidate)}>
                      <Art path={path} kind={kind(path)} alt="" className="ea-face" />
                      <strong>{candidate.name}</strong>
                    </button>
                    <div className="ea-actions">
                      {view === 'excluded' ? <button type="button" disabled={saving} aria-label={'Restore ' + candidate.name}
                        onClick={() => void save(picks, wontRank.filter(id => id !== candidate.id), candidate.name + ' restored to Unranked.')}>Restore</button> : <>
                        {target && <button type="button" className="ea-primary" disabled={saving} aria-label={(targetPick ? 'Replace with ' : 'Assign ') + candidate.name}
                          onClick={() => void save({ ...picks, [target.id]: candidate.id }, wontRank, candidate.name + ' saved across all three games.')}>
                          {targetPick ? 'Replace' : 'Assign'}
                        </button>}
                        <button type="button" disabled={saving} aria-label={'Won’t Rank ' + candidate.name}
                          onClick={() => void save(picks, [...wontRank, candidate.id], candidate.name + ' moved to Won’t Rank.')}>Won’t Rank</button>
                      </>}
                    </div>
                  </article>
                })}
              </div>
              {!shown.length && <p className="ea-empty">{search.trim() ? 'No matches.' : view === 'excluded' ? 'No candidates set aside.' : 'No unranked candidates.'}</p>}
              {shown.length > limit && <button type="button" className="ea-more" onClick={() => setLimit(limit + pageSize)}>
                Show {Math.min(pageSize, shown.length - limit)} more
              </button>}
            </section>
          </div>
        </>}
      </div>
    </main>
    {inspected && <SourceArtDialog candidate={inspected} close={() => setInspected(null)} />}
  </AppFrame>
}
