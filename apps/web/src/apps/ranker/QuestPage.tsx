import {
  BOARDS, FRANCHISES, QUEST_KINGDOMS, QUEST_MEMBER_IDS, QUEST_PEOPLES, QUEST_POWERS,
  boardOf, boardsWithCanon, isQuestCategory, isQuestPower, outfitIndex, pools, questCandidates, questCategory, questCategoryName,
  questParty, questPlan, questUsed, rankedIdentities, seedQuestCast, swapQuestMembers, withQuestParty,
  type QuestCandidate, type QuestCast, type QuestCategory, type QuestMember, type QuestPick, type QuestPlan, type QuestPlanPick,
} from '@uma-platform/tiers'
import { AppFrame, PlaceHeader } from '@luismlorenzana/uma-kit/shell'
import { Button, Panel } from '@luismlorenzana/uma-kit/ui'
import { useMemo, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { ApiError, request } from '../../api/client'
import { Art } from './art'
import { useRanker, type RankerData } from './data'
import { TierBadge } from './Detail'
import './quest.css'

type PartyRow = QuestPlan['tiers'][number]['parties'][number]
type Slot = { uma: string; member: QuestMember; role: 'ally' | 'antagonist' }
const PAGE_SIZE = 24
const preview = import.meta.env.DEV && import.meta.env.VITE_RANKER_PREVIEW === '1'
const franchise = (id: QuestCandidate['franchise']) => id === 'uma' ? 'Uma Musume' : FRANCHISES.find((item) => item.id === id)?.label ?? id
const rankLabel = (candidate: QuestCandidate) => `${boardOf(candidate.board)?.title} · ${candidate.tier ?? 'Unranked'}`

export function questInputs({ catalog, states: raw, profiles, casts, quest, canon }: RankerData) {
  const states = boardsWithCanon(raw, canon)
  const ranked = rankedIdentities(catalog, states, profiles)
  const candidates = questCandidates(catalog, states, profiles, pools(catalog, states, profiles))
  return { ranked, candidates, initial: quest ?? seedQuestCast(ranked, candidates, casts.cyberpunk) }
}

function Face({ path, kind, alt, full = false }: { path: string | null; kind: 'pack' | 'release'; alt: string; full?: boolean }) {
  const className = full ? 'quest-full' : 'quest-face'
  if (preview && path) {
    const url = kind === 'pack' ? `/api/ranker/content/${path}` : `/api/master/files/${path}`
    const source = full ? url : `/api/ranker/preview/portrait/v1/square${url}`
    return <img src={source} alt={alt} className={className} loading="lazy" />
  }
  return <Art path={path} kind={kind} alt={alt} className={className} />
}

function CandidateFace({ candidate, name, full = false }: { candidate?: QuestCandidate; name: string; full?: boolean }) {
  return <Face path={full ? candidate?.art ?? candidate?.face ?? null : candidate?.face ?? null}
    alt={name} kind={candidate?.franchise === 'uma' ? 'release' : 'pack'} full={full} />
}

function CategoryOptions({ unassigned }: { unassigned: string }) {
  return <>
    <option value="">{unassigned}</option>
    <optgroup label="Party peoples">{QUEST_PEOPLES.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}</optgroup>
    <optgroup label="Antagonist powers">{QUEST_POWERS.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}</optgroup>
    <option value="not-for-quest">Not for Quest</option>
  </>
}

function CategoryCounts({ plan }: { plan: QuestPlan }) {
  const block = (title: string, groups: QuestPlan['byPower']) => <div>
    <h3 className="mb-2 font-semibold">{title}</h3>
    <ul className="quest-count-grid">
      {groups.map(({ id, name, categorized, filled, target }) => <li key={id}>
        <strong>{name}</strong>
        <span>{categorized} / {target} categorized</span>
        <span>{filled} cast</span>
      </li>)}
    </ul>
  </div>
  return <div className="grid gap-4">
    {block('Party peoples', plan.byPeople.filter(({ id }) => id !== 'uma'))}
    {block('Antagonist powers', plan.byPower)}
  </div>
}

function PageSize({ page, count, onPage }: { page: number; count: number; onPage: (page: number) => void }) {
  if (count <= PAGE_SIZE) return null
  return <div className="flex flex-wrap items-center gap-2">
    <Button size="sm" variant="secondary" disabled={!page} onClick={() => onPage(page - 1)}>Previous</Button>
    <span className="text-sm text-ink-soft">{page * PAGE_SIZE + 1}–{Math.min(count, (page + 1) * PAGE_SIZE)} of {count}</span>
    <Button size="sm" variant="secondary" disabled={(page + 1) * PAGE_SIZE >= count} onClick={() => onPage(page + 1)}>Next</Button>
  </div>
}

function Categories({ candidates, cast, plan, setCategories }: {
  candidates: readonly QuestCandidate[]; cast: QuestCast; plan: QuestPlan
  setCategories: (ids: readonly string[], category: QuestCategory | null) => boolean
}) {
  const [query, setQuery] = useState('')
  const [board, setBoard] = useState('')
  const [source, setSource] = useState('')
  const [tier, setTier] = useState('')
  const [category, setCategory] = useState('all')
  const [bulk, setBulk] = useState('')
  const [selected, setSelected] = useState<Set<string>>(() => new Set())
  const [full, setFull] = useState(false)
  const [page, setPage] = useState(0)
  const used = useMemo(() => questUsed(cast), [cast])
  const found = candidates.filter((candidate) => {
    const saved = questCategory(cast, candidate.id)
    return candidate.name.toLowerCase().includes(query.trim().toLowerCase()) &&
      (!source || candidate.franchise === source) &&
      (category === 'all' || (saved ?? '') === category) &&
      candidate.ranks.some((rank) => (!board || rank.board === board) && (!tier || (rank.tier ?? 'unranked') === tier))
  })
  const current = Math.min(page, Math.max(0, Math.ceil(found.length / PAGE_SIZE) - 1))
  const cards = found.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE)
  const choose = (ids: readonly string[], on: boolean) => setSelected((before) => {
    const next = new Set(before)
    for (const id of ids) if (on) next.add(id); else next.delete(id)
    return next
  })
  const changeFilter = (setter: (value: string) => void, value: string) => { setter(value); setPage(0) }
  return <div className="grid gap-4">
    <CategoryCounts plan={plan} />
    <div className="quest-filters">
      <label>Name<input type="search" value={query} onChange={(e) => changeFilter(setQuery, e.target.value)} /></label>
      <label>Source board<select value={board} onChange={(e) => changeFilter(setBoard, e.target.value)}>
        <option value="">Every board</option>
        {BOARDS.filter(({ id }) => id !== 'umas').map(({ id, title }) => <option key={id} value={id}>{title}</option>)}
      </select></label>
      <label>Franchise<select value={source} onChange={(e) => changeFilter(setSource, e.target.value)}>
        <option value="">Every franchise</option><option value="uma">Uma Musume</option>
        {FRANCHISES.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
      </select></label>
      <label>Source tier<select value={tier} onChange={(e) => changeFilter(setTier, e.target.value)}>
        <option value="">Every tier</option><option value="unranked">Unranked</option>
        {['SSS', 'SS', 'S', 'A', 'B', 'F'].map((id) => <option key={id}>{id}</option>)}
      </select></label>
      <label>Quest category<select value={category} onChange={(e) => changeFilter(setCategory, e.target.value)}>
        <option value="all">Every category</option><CategoryOptions unassigned="Uncategorized" />
      </select></label>
    </div>
    <div className="quest-filters items-end">
      <Button size="sm" variant="secondary" onClick={() => choose(cards.map(({ id }) => id), true)} disabled={!cards.length}>Select this page</Button>
      <Button size="sm" variant="tertiary" onClick={() => setSelected(new Set())} disabled={!selected.size}>Clear selection</Button>
      <label>Assign {selected.size} selected<select value={bulk} onChange={(e) => setBulk(e.target.value)}><CategoryOptions unassigned="Uncategorized" /></select></label>
      <Button size="sm" disabled={!selected.size} onClick={() => {
        if (setCategories([...selected], isQuestCategory(bulk) ? bulk : null)) setSelected(new Set())
      }}>Apply category</Button>
      <label className="quest-inline"><input type="checkbox" checked={full} onChange={(e) => setFull(e.target.checked)} /> Show source art</label>
    </div>
    {cards.length === 0 && <p className="text-sm text-ink-soft">No candidates match these filters.</p>}
    <div className="quest-candidates">
      {cards.map((candidate) => <article key={candidate.id}>
        <label className="quest-inline"><input type="checkbox" checked={selected.has(candidate.id)} onChange={(e) => choose([candidate.id], e.target.checked)} />
          <strong>{candidate.name}</strong></label>
        <CandidateFace candidate={candidate} name={candidate.name} full={full} />
        <small>{franchise(candidate.franchise)}</small>
        <small>{rankLabel(candidate)}</small>
        <select aria-label={`Quest category for ${candidate.name}`} value={questCategory(cast, candidate.id) ?? ''}
          disabled={used.has(candidate.id)} title={used.has(candidate.id) ? 'Clear or swap her Quest slot before changing her category.' : undefined}
          onChange={(e) => setCategories([candidate.id], isQuestCategory(e.target.value) ? e.target.value : null)}>
          <CategoryOptions unassigned="Uncategorized" />
        </select>
      </article>)}
    </div>
    <PageSize page={current} count={found.length} onPage={setPage} />
  </div>
}

function SlotButton({ name, pick, candidate, antagonist, disabled, open }: {
  name: string; pick: QuestPlanPick | null; candidate?: QuestCandidate; antagonist?: boolean; disabled?: boolean; open: () => void
}) {
  return <button type="button" className="quest-slot" data-role={antagonist ? 'antagonist' : 'ally'} data-open={!pick}
    onClick={open} disabled={disabled} aria-label={`${name}, ${pick?.name ?? 'open'}`}>
    <span>{name}</span>
    {pick && <CandidateFace candidate={candidate} name={pick.name} />}
    {pick && <strong>{pick.name}</strong>}
    {pick?.tierChanged && <small>Tier changed</small>}
    {pick?.outsideKingdom && <small>Outside kingdom</small>}
  </button>
}

function Picker({ row, slot, cast, candidates, close, change, swap }: {
  row: PartyRow; slot: Slot; cast: QuestCast; candidates: readonly QuestCandidate[]; close: () => void
  change: (candidate: QuestCandidate | null) => void; swap: (to: QuestPeopleSlot) => void
}) {
  const [query, setQuery] = useState('')
  const [power, setPower] = useState('kingdom')
  const [page, setPage] = useState(0)
  const kingdom = QUEST_KINGDOMS.find(({ id }) => id === row.kingdom)!
  const party = questParty(cast, row.id)
  const used = questUsed(cast)
  const held = slot.role === 'antagonist' ? party.antagonists[slot.member] : slot.member !== 'uma' ? party.members[slot.member] : null
  const antagonist = slot.role === 'antagonist'
  const choices = candidates.filter((candidate) => {
    const category = questCategory(cast, candidate.id)
    if (!candidate.ranks.length || used.has(candidate.id) || !candidate.name.toLowerCase().includes(query.trim().toLowerCase())) return false
    if (!antagonist) return category === slot.member
    return isQuestPower(category) && (power === 'all' || (power === 'kingdom' ? kingdom.powers.some(({ id }) => id === category) : category === power))
  })
  const label = questCategoryName(slot.member)
  return <dialog ref={(node) => { if (node && !node.open) node.showModal() }}
    className="quest-picker" aria-label={antagonist ? `${label} antagonist` : `Cast ${label}`}
    onCancel={(event) => { event.preventDefault(); close() }}>
    <div className="flex items-start justify-between gap-3">
      <div><h2 className="font-display text-xl font-bold">{label}{antagonist ? ' antagonist' : ''}</h2><p className="text-sm text-ink-soft">{row.name} · {kingdom.name}</p></div>
      <Button size="sm" variant="secondary" onClick={close}>Close</Button>
    </div>
    <div className="quest-filters">
      <label>Search candidates<input type="search" value={query} onChange={(e) => { setQuery(e.target.value); setPage(0) }} /></label>
      {antagonist && <label>Antagonist power<select value={power} onChange={(e) => { setPower(e.target.value); setPage(0) }}>
        <option value="kingdom">{kingdom.powers.map(({ name }) => name).join(' or ')}</option>
        <option value="all">All powers</option>
        {QUEST_POWERS.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
      </select></label>}
    </div>
    {held && <div className="flex flex-wrap items-center gap-2">
      <strong>{candidates.find(({ id }) => id === held.id)?.name ?? held.id}</strong>
      <Button size="sm" variant="secondary" onClick={() => change(null)}>Clear {antagonist ? 'antagonist' : 'member'}</Button>
      {!antagonist && QUEST_PEOPLES.filter(({ id }) => id !== slot.member).map(({ id, name }) =>
        <Button key={id} size="sm" variant="tertiary" onClick={() => swap(id)}>Swap with {name}</Button>)}
      {!antagonist && party.antagonists[slot.member] && <p className="text-sm text-ink-soft">Replacing or clearing this member also clears her antagonist.</p>}
    </div>}
    {choices.length === 0 && <p className="text-sm text-ink-soft">No eligible candidates. Assign a category in Quest categories to add candidates.</p>}
    <div className="quest-candidates quest-pick-grid">
      {choices.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map((candidate) => <button key={candidate.id} type="button" onClick={() => change(candidate)}>
        <CandidateFace candidate={candidate} name={candidate.name} />
        <strong>{candidate.name}</strong>
        <small>{questCategoryName(questCategory(cast, candidate.id))} · {franchise(candidate.franchise)}</small>
      </button>)}
    </div>
    <PageSize page={page} count={choices.length} onPage={setPage} />
  </dialog>
}

type QuestPeopleSlot = Exclude<QuestMember, 'uma'>

function QuestWorkspace({ data, onSave }: { data: RankerData; onSave: (cast: QuestCast) => void }) {
  const input = useMemo(() => questInputs(data), [data])
  const [cast, setCast] = useState(input.initial)
  const [saved, setSaved] = useState(input.initial)
  const [history, setHistory] = useState<QuestCast[]>([])
  const [mode, setMode] = useState<'parties' | 'categories'>('parties')
  const [target, setTarget] = useState<Slot | null>(null)
  const [query, setQuery] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [conflict, setConflict] = useState<QuestCast | null>(null)
  const plan = useMemo(() => questPlan(input.ranked, input.candidates, cast), [input, cast])
  const candidates = useMemo(() => new Map(input.candidates.map((c) => [c.id, c])), [input])
  const outfits = useMemo(() => outfitIndex(data.catalog), [data.catalog])
  const active = useMemo(() => new Set(plan.tiers.flatMap(({ parties }) => parties.map(({ id }) => id))), [plan])
  const parked = cast.parties.filter((party) => !active.has(party.uma) && [...Object.values(party.members), ...Object.values(party.antagonists)].some(Boolean))
  const selected = target && plan.tiers.flatMap(({ parties }) => parties).find(({ id }) => id === target.uma)
  const changed = JSON.stringify(cast) !== JSON.stringify(saved)
  const update = (next: QuestCast) => {
    setHistory((previous) => [...previous.slice(-49), cast])
    setCast(next)
    setMessage('')
  }
  const setCategories = (ids: readonly string[], category: QuestCategory | null): boolean => {
    const used = questUsed(cast)
    if (ids.some((id) => used.has(id) && questCategory(cast, id) !== category)) {
      setMessage('Clear or swap the selected characters’ Quest slots before changing their categories.')
      return false
    }
    const categories = { ...cast.categories }
    for (const id of ids) if (category) categories[id] = category; else delete categories[id]
    update({ ...cast, categories })
    return true
  }
  const setPick = (slot: Slot, candidate: QuestCandidate | null) => {
    const party = questParty(cast, slot.uma)
    const pick: QuestPick | null = candidate && { id: candidate.id, board: candidate.board, tier: candidate.tier }
    if (slot.role === 'antagonist') update(withQuestParty(cast, { ...party, antagonists: { ...party.antagonists, [slot.member]: pick } }))
    else if (slot.member !== 'uma') update(withQuestParty(cast, {
      ...party, members: { ...party.members, [slot.member]: pick }, antagonists: { ...party.antagonists, [slot.member]: null },
    }))
    setTarget(null)
  }
  const save = async () => {
    setBusy(true)
    setMessage('')
    try {
      const next = await request<QuestCast>('/api/ranker/casts/quest', { method: 'PUT', body: JSON.stringify(cast) })
      setCast(next)
      setSaved(next)
      setHistory([])
      onSave(next)
      setMessage('Quest cast saved.')
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setConflict((error.body as { current: QuestCast }).current)
        setMessage('This Quest cast changed in another session. Load its current revision to continue.')
      } else {
        setMessage(error instanceof ApiError ? (error.body as { error?: string })?.error ?? error.message : String(error))
      }
    } finally { setBusy(false) }
  }
  const slot = (row: PartyRow, member: QuestMember, role: Slot['role']) => {
    const label = questCategoryName(member)
    const pair = member === 'uma' ? { pick: row, antagonist: row.antagonist } : row.members[member]
    const pick = role === 'antagonist' ? pair.antagonist : pair.pick
    return <SlotButton key={member} name={role === 'ally' ? label : `${label} rival`} pick={pick}
      candidate={pick ? candidates.get(pick.id) : undefined} antagonist={role === 'antagonist'}
      disabled={role === 'antagonist' && !pair.pick} open={() => setTarget({ uma: row.id, member, role })} />
  }
  return <div className="quest-workspace">
    <Panel>
      <div className="quest-summary">
        {([['Parties', plan.counts.parties], ['Party allies', plan.counts.allies], ['Personal antagonists', plan.counts.antagonists]] as const).map(([label, count]) =>
          <div key={label}><span>{label}</span><strong>{count.filled} / {count.target}</strong><small>{count.open} open</small></div>)}
      </div>
      {!data.quest && <p className="mt-3 text-sm text-ink-soft">The party picks start from Cyberpunk’s boss and three sub-bosses in order. You can swap their Quest roles.</p>}
    </Panel>
    <div className="flex flex-wrap items-center gap-2">
      <Button size="sm" variant={mode === 'parties' ? 'primary' : 'secondary'} aria-pressed={mode === 'parties'} onClick={() => setMode('parties')}>Parties</Button>
      <Button size="sm" variant={mode === 'categories' ? 'primary' : 'secondary'} aria-pressed={mode === 'categories'} onClick={() => setMode('categories')}>Quest categories</Button>
      <Button size="sm" variant="secondary" className="ml-auto" disabled={busy || !history.length} onClick={() => {
        const previous = history.at(-1)
        if (previous) setCast(previous)
        setHistory(history.slice(0, -1))
        setMessage('')
      }}>Undo</Button>
      <Button size="sm" disabled={busy || !!conflict || (!changed && data.quest != null)} onClick={() => void save()}>{busy ? 'Saving…' : 'Save Quest cast'}</Button>
    </div>
    {message && <p role="status" className="text-sm text-ink-soft">{message}</p>}
    {conflict && <Button variant="secondary" onClick={() => {
      setCast(conflict); setSaved(conflict); onSave(conflict); setHistory([]); setConflict(null); setMessage('Loaded the current Quest cast.')
    }}>Load current revision</Button>}
    <fieldset disabled={busy || !!conflict} className="grid min-w-0 gap-4">
      {mode === 'categories' && <Categories candidates={input.candidates} cast={cast} plan={plan} setCategories={setCategories} />}
      {mode === 'parties' && <>
        <label className="quest-search">Find an Uma<input type="search" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
        {plan.tiers.map(({ tier, parties, parked }) => <section key={tier} className="quest-tier" aria-label={tier}>
          <header><TierBadge tier={tier} /><h2>{Number(tier.slice(1)) <= 5 ? `${parties.length} parties` : 'Parked tier'}</h2></header>
          {parties.filter(({ name }) => name.toLowerCase().includes(query.trim().toLowerCase())).map((row) => <article className="quest-party" key={row.id}>
            <header>
              <Face path={outfits.get(row.defaultOutfit ?? 0)?.outfit.face ?? null} kind="release" alt={row.name} />
              <div><h3>{row.name}</h3><p>Wave {row.wave} · {QUEST_KINGDOMS.find(({ id }) => id === row.kingdom)?.name}</p></div>
            </header>
            <div><h4>Party peoples</h4><div className="quest-slots">{QUEST_PEOPLES.map(({ id }) => slot(row, id, 'ally'))}</div></div>
            <div><h4>Personal antagonists</h4><div className="quest-slots">{QUEST_MEMBER_IDS.map((id) => slot(row, id, 'antagonist'))}</div></div>
          </article>)}
          {parked.length > 0 && <details><summary>{parked.length} parked Umas</summary><p>{parked.map(({ name }) => name).join(' · ')}</p></details>}
        </section>)}
        {parked.length > 0 && <Panel>
          <h2 className="font-semibold">Picks held by parked parties</h2>
          {parked.map(({ uma }) => <div key={uma} className="flex flex-wrap items-center gap-2">
            <span>{input.ranked.find(({ id }) => id === uma)?.name ?? uma}</span>
            <Button size="sm" variant="secondary" onClick={() => update({ ...cast, parties: cast.parties.filter((party) => party.uma !== uma) })}>Free Quest slots</Button>
          </div>)}
        </Panel>}
      </>}
    </fieldset>
    {target && selected && <Picker key={`${target.uma}/${target.member}/${target.role}`} row={selected} slot={target} cast={cast}
      candidates={input.candidates} close={() => setTarget(null)} change={(pick) => setPick(target, pick)}
      swap={(to) => {
        if (target.member !== 'uma') update(swapQuestMembers(cast, target.uma, target.member, to))
        setTarget(null)
      }} />}
  </div>
}

export function QuestPage() {
  const { data, error, setQuest } = useRanker()
  const navigate = useNavigate()
  let body: ReactNode = <p role="status">Loading Quest casting…</p>
  if (data) body = <QuestWorkspace data={data} onSave={setQuest} />
  else if (error) body = <p role="alert">{error}</p>
  return <AppFrame top={<PlaceHeader title="Uma Quest casting" onBack={() => void navigate(preview ? '/ranker/preview' : '/ranker')}
    words={{ back: 'Uma Ranker', about: 'About Quest casting' }}
    about={<p>Five parties per wave go to the five kingdoms in order. Each party member has one personal antagonist.</p>} />}>
    <main className="quest-page pb-safe">{body}</main>
  </AppFrame>
}
