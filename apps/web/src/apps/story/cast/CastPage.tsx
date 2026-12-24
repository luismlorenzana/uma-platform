// The Cast book's first page (US1, AP63): the 200 Heroines of the canon roster, by group and tier, read fresh on every
// visit. Each opens her Character Art album. The book's own content comes with US2.
import { Panel } from '@luismlorenzana/uma-kit/ui'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { loadCast, tiersOf, words, type CastView } from '../shell/api'
import { StoryFrame, Waiting } from '../shell/Frame'

export default function CastPage() {
  const [cast, setCast] = useState<CastView | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    let live = true
    loadCast().then((c) => { if (live) setCast(c) }, (e: unknown) => { if (live) setError(words(e)) })
    return () => { live = false }
  }, [])
  if (!cast) return <Waiting book="cast" error={error} what="The cast" />

  return (
    <StoryFrame book="cast">
      <Panel>
        <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
          <span><b className="text-ink">{cast.groups.reduce((n, g) => n + g.souls.length, 0)}</b> <span className="text-ink-soft">Heroines</span></span>
          <span className="text-ink-faint">Roster {cast.rosterRevision} · placement {cast.placementRevision}</span>
          <Link to="/story/cast/files" className="font-semibold text-accent-strong">The book’s files ›</Link>
        </div>
      </Panel>
      {cast.groups.map((group) => (
        <section key={group.id} className="flex flex-col gap-2 py-1">
          <h2 className="font-display text-lg font-bold text-ink">{group.label} <span className="text-sm font-normal text-ink-faint">{group.souls.length}</span></h2>
          {tiersOf(group.souls).map(({ tier, souls }) => (
            <div key={tier} className="flex flex-col gap-1">
              <h3 className="text-sm font-semibold text-ink-soft">Tier {tier}</h3>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                {souls.map((soul) => (
                  <Link key={soul.id} to={`/character-art/uma-farm/${group.id}/${soul.id}`} className="flex min-h-11 items-center rounded-md bg-panel p-2 text-sm font-semibold text-ink shadow-1 hover:shadow-2 focus-visible:outline-2 focus-visible:outline-accent">{soul.name}</Link>
                ))}
              </div>
            </div>
          ))}
        </section>
      ))}
    </StoryFrame>
  )
}
