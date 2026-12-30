// Uma Design: the owner's place to check the games' big definitions side by side. /design is the four pillars as a matrix,
// /design/mechanics each game's mechanics as charts (?game=quest, or all side by side), /design/screens the games' screens
// beside each route's definition, /design/shelf the reference shelf; a
// cell's details ride in the address (/design?cell=farm.bonds), so a review can link straight to one. The bundle comes from /api/design/bundle (docs/platform-app/README.md, "Uma Design").
import { AppFrame, PlaceHeader } from '@luismlorenzana/uma-kit/shell'
import { resolvedAppearance, Sheet, Tabs, useAppearance } from '@luismlorenzana/uma-kit/ui'
import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import { ApiError } from '../../api/client'
import { cellKey, loadBundle, loadMerges, parseCellKey, type DesignBundle, type Lens } from './data'
import { Freshness, type LiveState } from './Freshness'
import { designVars } from './parts'
import { MechanicsView, type Pick } from './MechanicsView'
import { CellDetail, PillarsView } from './PillarsView'
import { ScreensView } from './ScreensView'
import { ShelfView } from './ShelfView'

export type View = 'pillars' | 'mechanics' | 'screens' | 'shelf'
export const VIEWS: readonly { value: View; label: string; path: string }[] = [
  { value: 'pillars', label: 'The pillars', path: '/design' },
  { value: 'mechanics', label: 'Mechanics', path: '/design/mechanics' },
  { value: 'screens', label: 'Screens', path: '/design/screens' },
  { value: 'shelf', label: 'The shelf', path: '/design/shelf' },
]
/** The page an address shows: /design/mechanics, /design/screens and /design/shelf, and anything else under /design the pillars. */
export const viewOf = (pathname: string): View => VIEWS.find((v) => v.value !== 'pillars' && pathname.replace(/\/+$/, '') === v.path)?.value ?? 'pillars'

/** The game the mechanics page shows, from ?game=: one of the three, or all side by side (the default). */
export const pickOf = (value: string | null): Pick => (value === 'farm' || value === 'quest' || value === 'cyberpunk' ? value : 'all')

/** Light or dark as the page shows now: the choice, or the phone's, following the phone as it changes. */
function useMode(): 'light' | 'dark' {
  const choice = useAppearance()
  const [system, setSystem] = useState(() => resolvedAppearance('system'))
  useEffect(() => {
    const query = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-color-scheme: dark)') : null
    if (!query) return
    const follow = () => setSystem(query.matches ? 'dark' : 'light')
    query.addEventListener('change', follow)
    return () => query.removeEventListener('change', follow)
  }, [])
  return choice === 'system' ? system : choice
}

export default function DesignScreen() {
  const navigate = useNavigate()
  const location = useLocation()
  const [params, setParams] = useSearchParams()
  const mode = useMode()
  const [bundle, setBundle] = useState<DesignBundle | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'empty' | 'error'>('loading')
  const [lens, setLens] = useState<Lens>('depth')
  const [live, setLive] = useState<LiveState>({})
  const view = viewOf(location.pathname)

  useEffect(() => { document.title = 'Uma Design' }, [])
  useEffect(() => {
    let live = true
    loadBundle().then((b) => { if (live) { setBundle(b); setStatus('ready') } },
      (error: unknown) => { if (live) setStatus(error instanceof ApiError && error.status === 404 ? 'empty' : 'error') })
    return () => { live = false }
  }, [])
  // Each game's latest merges, straight from GitHub, so the page says how old it is beside them.
  useEffect(() => {
    if (!bundle) return
    let on = true
    for (const game of bundle.games) {
      loadMerges(game.repo).then((merges) => { if (on) setLive((was) => ({ ...was, [game.id]: merges })) },
        () => { if (on) setLive((was) => ({ ...was, [game.id]: 'error' })) })
    }
    return () => { on = false }
  }, [bundle])

  const open = bundle ? parseCellKey(params.get('cell'), bundle) : null
  const close = () => { const next = new URLSearchParams(params); next.delete('cell'); setParams(next, { replace: true }) }

  return (
    <AppFrame
      top={<PlaceHeader title="Uma Design" onBack={() => void navigate('/')} words={{ back: 'Uma Platform', about: 'About' }}
        about={<p>The three games’ big definitions side by side: each game’s four pillars from its own review, the packets filed under them, and the research on the place you run. Built from the docs and the packets by <code>tools/design/sync.mjs</code>.</p>} />}
      overlays={bundle && open && (
        <Sheet open onClose={close} title={`${open.game.title} · ${bundle.pillars.find((p) => p.id === open.pillar)?.title ?? ''}`}>
          {/* The sheet is portalled out of the page, so it takes the chart colours with it. */}
          <div style={designVars(mode)}><CellDetail game={open.game} pillar={open.pillar} bundle={bundle} /></div>
        </Sheet>
      )}
    >
      <main className="h-full overflow-y-auto bg-page pb-safe" data-testid="design" style={designVars(mode)}>
        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-4">
          <Tabs label="Uma Design pages" className="max-w-2xl" options={VIEWS} value={view} onChange={(v) => void navigate(VIEWS.find((x) => x.value === v)!.path)} />
          {status === 'loading' && <p className="text-ink-soft">Loading the design bundle…</p>}
          {status === 'empty' && <p className="text-ink-soft">Uma Design hasn’t been synced yet: the bundle arrives with the first <code>node tools/design/sync.mjs push</code>.</p>}
          {status === 'error' && <p role="status" className="text-ink-soft">The design bundle couldn’t be loaded. Check you’re signed in and online.</p>}
          {bundle && <Freshness bundle={bundle} live={live} />}
          {bundle && view === 'pillars' && (
            <PillarsView bundle={bundle} lens={lens} onLens={setLens}
              onOpen={(game, pillar) => { const next = new URLSearchParams(params); next.set('cell', cellKey(game.id, pillar)); setParams(next) }} />
          )}
          {bundle && view === 'mechanics' && (
            <MechanicsView bundle={bundle} pick={pickOf(params.get('game'))}
              onPick={(pick) => { const next = new URLSearchParams(params); next.set('game', pick); setParams(next, { replace: true }) }} />
          )}
          {bundle && view === 'screens' && <ScreensView bundle={bundle} />}
          {bundle && view === 'shelf' && <ShelfView bundle={bundle} />}
        </div>
      </main>
    </AppFrame>
  )
}
