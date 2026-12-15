import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { CROSSOVER_FRANCHISES, FRANCHISE_RANKINGS, compareSourceRarity, franchiseSlots, type CrossoverFranchise, type FranchiseRanking } from '@uma-platform/tiers'
import { matchesEntry } from './Board'
import { FranchiseCharacter } from './FranchiseBoard'
import { sourceLabel, type Entry, type FranchiseEdit, type PreviewState, type Roster } from './model'
import { CharacterAvatar, type PortraitCatalog } from './previews'

const statuses = ['Unranked', 'Ranked', 'Not Using'] as const
const boards = FRANCHISE_RANKINGS.map(({ id }) => id)
type Status = typeof statuses[number]

interface Props {
  source?: CrossoverFranchise
  roster: Roster
  state: PreviewState
  portraits: PortraitCatalog
  edit: (change: FranchiseEdit) => boolean
}

export function CrossoverSources({ source, roster, state, portraits, edit }: Props) {
  const [status, setStatus] = useState<Status>('Unranked')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<'rarity' | 'name'>('rarity')
  const [selection, setSelection] = useState<Entry>()
  const [destination, setDestination] = useState<FranchiseRanking>('uma')
  const groups = useMemo(() => {
    const placements = new Map<string, { board: FranchiseRanking; slot: string }>()
    for (const board of boards) for (const [slot, id] of Object.entries(franchiseSlots(state, board))) {
      if (id && !placements.has(id)) placements.set(id, { board, slot })
    }
    const excluded = new Set(state.franchiseExcluded?.crossovers)
    const result = CROSSOVER_FRANCHISES.map((id) => ({
      id,
      cards: { Unranked: [], Ranked: [], 'Not Using': [] } as Record<Status, Entry[]>,
    }))
    for (const entry of roster.entries.values()) {
      const group = result.find(({ id }) => id === entry.source)
      if (!group) continue
      const category = excluded.has(entry.id) ? 'Not Using' : placements.has(entry.id) ? 'Ranked' : 'Unranked'
      group.cards[category].push(entry)
    }
    return { result, placements, excluded }
  }, [roster, state])
  const current = groups.result.find((group) => group.id === source)

  if (!current) return <section className="rp-board" aria-label="Crossover franchises">
    <header className="rp-board-head"><h2>Crossover franchises</h2></header>
    <div className="rp-source-group rp-candidates">
      {groups.result.map(({ id, cards }) => <Link className="rp-candidate" key={id} to={'?source=' + id}>
        <span><strong>{sourceLabel(id)}</strong><small>{cards.Unranked.length} unranked · {cards.Ranked.length} ranked · {cards['Not Using'].length} not using</small></span>
      </Link>)}
    </div>
  </section>

  const visible = current.cards[status].filter((entry) => matchesEntry(entry, query.trim())).sort((a, b) =>
    (sort === 'rarity' ? compareSourceRarity(a.rarity, b.rarity) : 0) ||
    a.name.localeCompare(b.name) || a.id.localeCompare(b.id))
  const placement = selection && groups.placements.get(selection.id)
  const excluded = selection ? groups.excluded.has(selection.id) : false
  const board = placement?.board ?? destination
  return <section className="rp-board" aria-label={sourceLabel(current.id)}>
    <header className="rp-board-head">
      <div><Link className="rp-shortlist-link" to="?source=all">All franchises</Link><h2>{sourceLabel(current.id)}</h2></div>
    </header>
    <div className="rp-source-group">
      <div className="rp-toolbar">
        <div className="rp-band-switch" role="group" aria-label="Character status">
          {statuses.map((item) => <button key={item} type="button" aria-pressed={status === item} onClick={() => setStatus(item)}>
            {item} ({current.cards[item].length})
          </button>)}
        </div>
        <label className="rp-search">
          <input type="search" value={query} placeholder="Find a character" aria-label="Find a character" onChange={(event) => setQuery(event.target.value)} />
        </label>
        <label className="rp-source-sort">Sort by<select value={sort} onChange={(event) => setSort(event.target.value === 'name' ? 'name' : 'rarity')}>
          <option value="rarity">Original rarity</option>
          <option value="name">Name</option>
        </select></label>
      </div>
      {visible.length ? <div className="rp-candidates">
        {visible.map((entry) => {
          const ranked = groups.placements.get(entry.id)
          return <button className="rp-candidate" key={entry.id} type="button" onClick={() => setSelection(entry)}>
            <CharacterAvatar entry={entry} portraits={portraits} />
            <span>
              <strong>{entry.name}</strong>
              <small>{[entry.rarity, ranked ? ranked.board.toUpperCase() + ' · ' + ranked.slot.replace(':', ' · Spot ') : entry.subtitle].filter(Boolean).join(' · ')}</small>
            </span>
          </button>
        })}
      </div> : <p className="rp-empty">{query ? 'No matches.' : 'No characters in this list.'}</p>}
    </div>
    {selection && <FranchiseCharacter key={selection.id} board={board} entry={selection} excluded={excluded}
      slots={franchiseSlots(state, board)} entries={roster.entries} portraits={portraits} edit={edit}
      destination={placement || excluded ? undefined : { boards, select: setDestination }} close={() => setSelection(undefined)} />}
  </section>
}
