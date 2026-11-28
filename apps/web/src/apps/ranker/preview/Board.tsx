
import { FRANCHISES, type UmaTier } from '@uma-platform/tiers'
import {
  available, BANDS, bandLabel, laneLabel, placesInBand, SHARED_LANES, sourceLabel,
  type Entry, type Lane, type Placement, type PreviewState, type Roster,
} from './model'
import { CharacterAvatar, type PortraitCatalog } from './previews'

const bySource = ['uma', 'nikke', ...FRANCHISES.filter(({ id }) => id !== 'nikke').map(({ id }) => id)] as const

export const matchesEntry = (entry: Entry, query: string): boolean => !query ||
  `${entry.name} ${entry.subtitle} ${sourceLabel(entry.source)}`.toLowerCase().includes(query.toLowerCase())

export interface Choice { lane: Lane; id: string; target?: Placement }
export type BandSet = 'tiers' | 'dlc'
interface BoardProps {
  roster: Roster
  state: PreviewState
  portraits: PortraitCatalog
  lane: Lane
  query: string
  select: (choice: Choice) => void
}
interface TierRowsProps extends BoardProps {
  bandSet: BandSet
  onVacancy: (lane: Lane, at: Placement) => void
}

export function TierRows({ roster, state, portraits, lane, query, bandSet, select, onVacancy }: TierRowsProps) {
  const bands = bandSet === 'tiers' ? BANDS.slice(0, 5) : BANDS.slice(5)
  const companions = lane === 'enemies' ? [] : SHARED_LANES.filter(({ id }) => id !== lane)
  return <section className="rp-tier-board" aria-label={`${laneLabel(lane)} ${bandSet === 'tiers' ? 'tiers' : 'DLC'}`}>
    {bands.map((band) => {
      const slots = Array.from({ length: placesInBand(state, lane, band.id) }, (_, index) => {
        const spot = index + 1
        const at: Placement = `${band.id}:${spot}`
        const focus = roster.entries.get(state.slots[lane][at] ?? '')
        const other = companions.map((column) => ({ lane: column.id, entry: roster.entries.get(state.slots[column.id][at] ?? '') }))
        return { spot, at, focus, other }
      })
      const shown = slots.filter(({ focus, other }) => !query || [focus, ...other.map(({ entry }) => entry)].some((entry) => entry && matchesEntry(entry, query)))
      return <section key={band.id} className="rp-tier-row" aria-label={band.label}>
        <header className="rp-tier-label" data-dlc={bandSet === 'dlc'}>
          <h2>{band.label}</h2>
          <small>{slots.filter(({ focus }) => focus).length}/{slots.length}</small>
        </header>
        {shown.length === 0
          ? <p className="rp-tier-empty">No matches</p>
          : <ol className="rp-cast-strip" aria-label={`${band.label} slots`}
              style={{ gridTemplateColumns: `repeat(${Math.ceil(slots.length / 2)}, minmax(var(--rp-slot-width), 1fr))` }}>
              {shown.map(({ spot, at, focus, other }) => <li key={at} className="rp-cast-card" aria-label={`${band.label}, spot ${spot}`}>
                <span className="rp-cast-number" aria-hidden="true">{String(spot).padStart(2, '0')}</span>
                <Slot lane={lane} entry={focus} at={at} band={band.id} spot={spot} portraits={portraits} select={select}
                  anchor={Boolean(state.slots.uma[at])} onVacancy={onVacancy} primary />
                {other.length > 0 && <div className="rp-cast-companions" aria-label="Other characters in this slot">
                  {other.map((member) => <Slot key={member.lane} {...member} at={at} band={band.id} spot={spot}
                    portraits={portraits} select={select} anchor={Boolean(state.slots.uma[at])} onVacancy={onVacancy} />)}
                </div>}
              </li>)}
            </ol>}
      </section>
    })}
  </section>
}

interface SlotProps extends Pick<BoardProps, 'portraits' | 'select'> {
  lane: Lane
  entry: Entry | undefined
  at: Placement
  band: UmaTier
  spot: number
  anchor: boolean
  primary?: boolean
  onVacancy: TierRowsProps['onVacancy']
}

function Slot({ lane, entry, at, band, spot, anchor, portraits, select, primary, onVacancy }: SlotProps) {
  const label = laneLabel(lane)
  return entry
    ? <button type="button" className={primary ? 'rp-cast-focus' : 'rp-cast-member'} onClick={() => select({ lane, id: entry.id })}
        aria-label={`${label} · ${entry.name}`} title={`${label} · ${entry.name} · ${entry.subtitle}`}>
        <CharacterAvatar entry={entry} portraits={portraits} />
        {primary && <strong>{entry.name}</strong>}
      </button>
    : <button type="button" className={primary ? 'rp-cast-focus rp-cast-open' : 'rp-cast-member rp-cast-open'}
        disabled={!anchor && lane !== 'uma' && lane !== 'enemies'} onClick={() => onVacancy(lane, at)}
        aria-label={`Choose ${label} for ${bandLabel(band)}, spot ${spot}`} title={`${label} · Open`}>
        <span className="rp-open-mark" aria-hidden="true">+</span>{primary && <strong>Open</strong>}
      </button>
}

export function CandidatePools({ roster, state, portraits, lane, query, target, select, clearTarget }: BoardProps & {
  target?: Placement
  clearTarget: () => void
}) {
  const ranked = new Set(Object.values(state.slots[lane]))
  const excluded = new Set(state.excluded[lane])
  const candidates = roster.candidates[lane].flatMap((id) => {
    const entry = roster.entries.get(id)
    return entry && !ranked.has(id) && available(roster, state, lane, id) && matchesEntry(entry, query) ? [entry] : []
  })
  const shortlist = candidates.filter(({ id }) => !excluded.has(id))
  const notUsing = candidates.filter(({ id }) => excluded.has(id))
  const band = target?.split(':')[0] as UmaTier | undefined
  return <>
    <section className="rp-board rp-shortlist" id="rp-shortlist" aria-label="Shortlist">
      <header className="rp-board-head">
        <div><h2>Shortlist</h2><p>{shortlist.length} unranked</p></div>
        {band && <button type="button" className="rp-target" onClick={clearTarget}>
          Filling {bandLabel(band)} · spot {target?.split(':')[1]} <span aria-label="Clear destination">×</span>
        </button>}
      </header>
      <PoolCards entries={shortlist} lane={lane} target={target} roster={roster} portraits={portraits} select={select} />
    </section>
    <details className="rp-board rp-out">
      <summary>Not using <span>{notUsing.length}</span></summary>
      <PoolCards entries={notUsing} lane={lane} roster={roster} portraits={portraits} select={select} />
    </details>
  </>
}

function PoolCards({ entries, lane, target, roster, portraits, select }: Pick<BoardProps, 'lane' | 'roster' | 'portraits' | 'select'> & {
  entries: Entry[]
  target?: Placement
}) {
  if (!entries.length) return <p className="rp-empty">No candidates match.</p>
  return <>{bySource.map((source) => {
    const group = entries.filter((entry) => entry.source === source)
      .sort((a, b) => (roster.legacyOrder.get(a.id) ?? Infinity) - (roster.legacyOrder.get(b.id) ?? Infinity) || a.name.localeCompare(b.name))
    if (!group.length) return null
    return <section key={source} className="rp-source-group">
      <h3>{sourceLabel(source)} <span>{group.length}</span></h3>
      <div className="rp-candidates">
        {group.map((entry) => <button type="button" key={entry.id} className="rp-candidate" onClick={() => select({ lane, id: entry.id, target })}>
          <CharacterAvatar entry={entry} portraits={portraits} />
          <span><strong>{entry.name}</strong><small>{roster.legacyRank.get(entry.id) ?? entry.subtitle}</small></span>
        </button>)}
      </div>
    </section>
  })}</>
}

export function ArtBatches({ roster, portraits }: Pick<BoardProps, 'roster' | 'portraits'>) {
  return <section className="rp-board rp-batches" aria-label="Art batches">
    <header className="rp-board-head"><div><h2>Art batches</h2><p>Imported outfits in their original batch order</p></div></header>
    {roster.batches.map((batch) => <details key={batch.batch} open={batch.batch === 1}>
      <summary>Batch {batch.batch} <span>{bandLabel(batch.tier)} · {batch.outfits.length} outfits</span></summary>
      <ol className="rp-candidates">
        {batch.outfits.map((id) => {
          const entry = roster.entries.get(String(id))
          return entry && <li key={id} className="rp-candidate"><CharacterAvatar entry={entry} portraits={portraits} /><span><strong>{entry.name}</strong><small>{entry.subtitle}</small></span></li>
        })}
      </ol>
    </details>)}
  </section>
}
