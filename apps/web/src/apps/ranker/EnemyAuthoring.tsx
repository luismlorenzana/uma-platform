
import { ENEMY_GAMES, type EnemyAuthoringBoard, type EnemyAuthoringSlot, type EnemyGame, type EnemyRankCandidate } from '@uma-platform/tiers'
import { AppFrame, PlaceHeader } from '@luismlorenzana/uma-kit/shell'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { ApiError, request } from '../../api/client'
import { Art } from './art'
import { sourceLabel } from './preview/model'
import './enemy-authoring.css'

const route = '/api/ranker/enemy-authoring'
const games = { farm: 'Uma Farm', quest: 'Uma Quest', cyberpunk: 'Uma Cyberpunk' }
const ranks = { queen: 'Queen', herald: 'Herald', lieutenant: 'Lieutenant' }
interface Data { board: EnemyAuthoringBoard; candidates: EnemyRankCandidate[] }
const title = (slot: EnemyAuthoringSlot) => ranks[slot.rank] + (slot.rank === 'queen' ? '' : ' ' + slot.number)
const kind = (path: string | null) => path?.startsWith('assets/') ? 'pack' : 'release'

export function EnemyAuthoring() {
  const navigate = useNavigate()
  const [data, setData] = useState<Data | null>(null)
  const [game, setGame] = useState<EnemyGame>('cyberpunk')
  const [court, setCourt] = useState('')
  const [reserved, setReserved] = useState(false)
  const [target, setTarget] = useState<EnemyAuthoringSlot | null>(null)
  const [inspected, setInspected] = useState<EnemyRankCandidate | null>(null)
  const [search, setSearch] = useState('')
  const [franchise, setFranchise] = useState('')
  const [limit, setLimit] = useState(24)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [version, reload] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    void request<Data>(route, { signal: controller.signal }).then(setData).catch(error => {
      if (!controller.signal.aborted) setMessage(error instanceof ApiError && error.status === 404
        ? 'The shared enemy roster is awaiting installation.' : 'Could not load the enemy roster.')
    })
    return () => controller.abort()
  }, [version])

  async function save(slot: EnemyAuthoringSlot, id?: string) {
    if (!data) return
    const picks = { ...data.board.picks[game] }
    if (id) picks[slot.id] = id
    else delete picks[slot.id]
    setSaving(true)
    setMessage('Saving…')
    try {
      const board = await request<EnemyAuthoringBoard>(route + '/' + game, {
        method: 'PUT', body: JSON.stringify({ revision: data.board.revision, picks }),
      })
      setData({ ...data, board })
      setTarget(null)
      setMessage('Saved')
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        reload(version + 1)
        setMessage('Another edit was saved. Check the refreshed board before trying again.')
      } else setMessage('Could not save the slot. Try again.')
    } finally { setSaving(false) }
  }

  const selectedCourt = data?.board.roster.courts.find(item => item.system === court) ?? data?.board.roster.courts[0]
  const picks = data?.board.picks[game] ?? {}
  const used = new Set(Object.values(picks))
  const candidates = data?.candidates ?? []
  const byId = new Map(candidates.map(candidate => [candidate.id, candidate]))
  const options = [...new Set(candidates.map(candidate => candidate.franchise))]
  const shown = candidates.filter(candidate => !used.has(candidate.id) &&
    (!franchise || candidate.franchise === franchise) && candidate.name.toLowerCase().includes(search.trim().toLowerCase()))
  const slots = data?.board.roster.slots.filter(slot => slot.system === selectedCourt?.system && (reserved || !slot.reserved)) ?? []
  const resetSelection = () => { setTarget(null); setInspected(null) }
  const art = inspected?.art || inspected?.face || null

  return <AppFrame top={<PlaceHeader title="Enemies Authoring" words={{ back: 'Back to Ranker', about: 'About' }} onBack={() => void navigate('/ranker')} />}>
    <main className="enemy-authoring">
      <div className="ea-controls" aria-label="Game variants">
        {ENEMY_GAMES.map(id => <button key={id} type="button" disabled={saving} aria-pressed={game === id}
          onClick={() => { setGame(id); resetSelection() }}>{games[id]}</button>)}
        <span role="status">{message || (data ? Object.keys(picks).length + '/' + data.board.roster.slots.length + ' assigned' : 'Loading shared roster…')}</span>
      </div>
      {data && <>
        <div className="ea-controls" aria-label="Courts">
          {data.board.roster.courts.map(item => <button key={item.system} type="button" disabled={saving}
            aria-pressed={selectedCourt?.system === item.system}
            onClick={() => { setCourt(item.system); resetSelection() }}>{item.home[game]}</button>)}
          <label><input type="checkbox" checked={reserved} onChange={event => { setReserved(event.target.checked); resetSelection() }} /> Show DLC</label>
        </div>
        <div className="ea-groups">
          {(['outer', 'inner'] as const).map(position => {
            const members = slots.filter(slot => slot.position === position)
            return <section key={position}>
              <h2>{members[0]?.variants[game]} <small>{position}</small></h2>
              <div className="ea-cards">{members.map(slot => {
                const pick = byId.get(picks[slot.id] ?? '')
                const face = pick?.face ?? pick?.art ?? null
                return <button key={slot.id} type="button" className="ea-slot" disabled={saving} aria-pressed={target?.id === slot.id}
                  onClick={() => { setTarget(slot); setInspected(pick ?? null) }}>
                  {face && <Art path={face} kind={kind(face)} alt={pick?.name ?? ''} className="ea-face" />}
                  <span><strong>{title(slot)}</strong><small>{slot.reserved ? 'DLC' : 'Act ' + slot.act}{slot.party ? ' · Party ' + slot.party : slot.pair ? ' · ' + slot.pair : ''}</small>
                    <span>{pick?.name ?? picks[slot.id] ?? 'Open'}</span></span>
                </button>
              })}</div>
            </section>
          })}
        </div>
        <section className="ea-pool" aria-label="Unassigned sources">
          <header><h2>{target ? 'Source for ' + title(target) : 'Unassigned sources'}</h2>
            {target && picks[target.id] && <button type="button" disabled={saving} onClick={() => void save(target)}>Clear slot</button>}</header>
          <div className="ea-controls">
            <label>Find a source <input type="search" value={search} onChange={event => { setSearch(event.target.value); setLimit(24) }} /></label>
            <label>Franchise <select value={franchise} onChange={event => { setFranchise(event.target.value); setLimit(24) }}>
              <option value="">All franchises</option>{options.map(id => <option key={id} value={id}>{sourceLabel(id)}</option>)}
            </select></label>
          </div>
          <div className="ea-sources">
            <div className="ea-cards">{shown.slice(0, limit).map(candidate => {
              const path = candidate.face || candidate.art
              return <button key={candidate.id} type="button" aria-pressed={inspected?.id === candidate.id}
                onClick={() => setInspected(candidate)}><Art path={path} kind={kind(path)} alt={candidate.name} className="ea-face" />
                <span>{candidate.name}<small>{sourceLabel(candidate.franchise)}</small></span></button>
            })}</div>
            {inspected && <aside aria-label="Full source art">
              <h3>{inspected.name}</h3><Art path={art} kind={kind(art)} alt={inspected.name} className="ea-full" />
              {target && !used.has(inspected.id) && <button type="button" className="ea-assign" disabled={saving}
                onClick={() => void save(target, inspected.id)}>Assign to {title(target)}</button>}
            </aside>}
          </div>
          {!shown.length && <p>No matching sources.</p>}
          {shown.length > limit && <button type="button" onClick={() => setLimit(limit + 24)}>Show more</button>}
        </section>
      </>}
    </main>
  </AppFrame>
}
