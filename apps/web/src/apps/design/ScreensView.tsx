// The games' own screens beside the definitions they show: every atlas route with what it's for (docs/atlas/routes.json), and
// the picture each game's phone playthrough took of it, with the minute it got there and whether it did what it's for. The
// pictures show Uma art: they come from the app's bucket through the owner-only API, fetched with the owner's token, and
// stay on this device.
import { Chip, Sheet } from '@luismlorenzana/uma-kit/ui'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { authHeaders } from '../../api/client'
import { cellKey, screenUrl, type DesignBundle, type GameId, type ScreenRoute, type Shot } from './data'
import { GameMark, OriginText } from './parts'

const pictures = new Map<string, Promise<string>>()
/** A screen's picture as an address this page can show: fetched once with the owner's token, kept for the visit. */
export function loadPicture(url: string): Promise<string> {
  let got = pictures.get(url)
  if (!got) {
    got = (async () => {
      const response = await fetch(url, { headers: await authHeaders() })
      if (!response.ok) throw new Error(`Screen ${response.status}`)
      return URL.createObjectURL(await response.blob())
    })()
    got.catch(() => pictures.delete(url))
    pictures.set(url, got)
  }
  return got
}

/** One capture, fetched once it's near the screen. */
function Picture({ url, alt, className }: { url: string; alt: string; className?: string }) {
  const box = useRef<HTMLDivElement>(null)
  const [src, setSrc] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const node = box.current
    if (!node) return
    let live = true
    const load = () => loadPicture(url).then((s) => { if (live) setSrc(s) }, () => { if (live) setFailed(true) })
    if (typeof IntersectionObserver !== 'function') { void load(); return () => { live = false } }
    const seen = new IntersectionObserver((entries) => { if (entries.some((e) => e.isIntersecting)) { seen.disconnect(); void load() } }, { rootMargin: '400px' })
    seen.observe(node)
    return () => { live = false; seen.disconnect() }
  }, [url])
  return (
    <div ref={box} className={`flex items-center justify-center overflow-hidden rounded-md bg-sunken ${className ?? ''}`}>
      {src ? <img src={src} alt={alt} className="h-full w-full object-contain" /> : <span className="p-3 text-center text-xs text-ink-faint">{failed ? 'The picture couldn’t be loaded' : 'Loading'}</span>}
    </div>
  )
}

function Caption({ shot }: { shot: Shot }) {
  return (
    <span className="flex flex-wrap gap-x-2 text-[11px] text-ink-soft">
      {shot.minute !== null && <span>minute {shot.minute.toFixed(1)}</span>}
      <span>{shot.did ? 'did what it’s for' : 'looked at'}</span>
      {shot.kept === true && <span>kept after closing</span>}
      {!!shot.extras?.length && <span>+{shot.extras.length} more</span>}
    </span>
  )
}

export function ScreensView({ bundle }: { bundle: DesignBundle }) {
  const screens = bundle.screens
  const [area, setArea] = useState<string>('all')
  const [open, setOpen] = useState<{ game: GameId; route: ScreenRoute; shot: Shot } | null>(null)
  if (!screens) return <p className="text-ink-soft">No screens in this bundle yet: the next design sync with <code>--screens</code> records each game’s playthrough.</p>
  const titleOf = (game: GameId) => bundle.games.find((g) => g.id === game)?.title ?? game
  const routes = screens.routes.filter((r) => area === 'all' || r.area === area)
  const pillarTitle = (id: string | null) => bundle.pillars.find((p) => p.id === id)?.title
  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-2">
        <h2 className="font-display text-xl font-bold">The games’ screens, beside what each is for</h2>
        <p className="max-w-3xl text-sm text-ink-soft">Each game’s own phone playthrough, from the title with a new save, keeps a picture of every route it reaches. Each route’s definition is the atlas’s, the same for all three games.</p>
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-ink-soft">
          {screens.games.map((g) => <li key={g.id}><GameMark game={g.id} title={titleOf(g.id)} />: {g.at ? <>the run of {new Date(g.at).toLocaleString()}<OriginText from={g.from} />, {Object.keys(g.routes).length} screens</> : 'not recorded yet'}</li>)}
        </ul>
        <div role="group" aria-label="Which routes" className="flex flex-wrap gap-2">
          {[['all', 'Every route'], ...Object.entries(screens.areas)].map(([id, label]) => <Chip key={id} selected={area === id} onClick={() => setArea(id!)}>{label}</Chip>)}
        </div>
      </header>
      <div className="flex flex-col gap-4">
        {routes.map((route) => (
          <section key={route.id} className="grid gap-3 rounded-lg bg-panel p-4 shadow-1 lg:grid-cols-[minmax(12rem,16rem)_1fr]">
            <div className="flex flex-col gap-1">
              <span className="text-[11px] font-bold uppercase tracking-wide text-ink-faint">{screens.areas[route.area] ?? route.area}{pillarTitle(route.pillar) ? ` · ${pillarTitle(route.pillar)}` : ''}</span>
              <h3 className="font-display text-base font-bold">{route.name}</h3>
              <p className="text-sm text-ink">{route.should}</p>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {screens.games.map((g) => {
                const shot = g.routes[route.id]
                return (
                  <div key={g.id} className="flex min-w-0 flex-col gap-1">
                    <span className="text-xs font-semibold"><GameMark game={g.id} title={titleOf(g.id)} /></span>
                    {shot ? (
                      <button type="button" onClick={() => setOpen({ game: g.id, route, shot })} className="flex flex-col gap-1 text-left focus-visible:outline-2 focus-visible:outline-accent" aria-label={`${titleOf(g.id)}: ${route.name}, larger`}>
                        <Picture url={screenUrl(g.id, shot.file)} alt={`${titleOf(g.id)}: ${route.name}`} className="aspect-video w-full" />
                        <Caption shot={shot} />
                      </button>
                    ) : null}
                    {shot && route.pillar && <Link to={`/design?cell=${cellKey(g.id, route.pillar)}`} className="text-[11px] text-ink-soft underline decoration-hairline-strong underline-offset-2 hover:decoration-accent">Its {pillarTitle(route.pillar)?.toLowerCase().replace(/^the /, '')} in the pillars</Link>}
                    {shot ? null : (
                      <div className="flex aspect-video w-full items-center justify-center rounded-md border border-dashed border-hairline-strong p-2 text-center text-xs text-ink-faint">{g.at ? 'Not reached in the run' : 'Not recorded yet'}</div>
                    )}
                  </div>
                )
              })}
            </div>
          </section>
        ))}
      </div>
      {open && (
        <Sheet open onClose={() => setOpen(null)} title={`${titleOf(open.game)} · ${open.route.name}`}>
          <div className="flex flex-col gap-3 pb-4">
            <p className="text-sm">{open.route.should}</p>
            <Caption shot={open.shot} />
            <Picture url={screenUrl(open.game, open.shot.file)} alt={`${titleOf(open.game)}: ${open.route.name}`} className="mx-auto aspect-video w-full max-w-4xl" />
            {!!open.shot.extras?.length && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {open.shot.extras.map((x) => (
                  <figure key={x.file} className="flex flex-col gap-1">
                    <Picture url={screenUrl(open.game, x.file)} alt={`${titleOf(open.game)}: ${open.route.name}, ${x.label}`} className="aspect-video w-full" />
                    <figcaption className="text-center text-xs text-ink-soft">{x.label}</figcaption>
                  </figure>
                ))}
              </div>
            )}
          </div>
        </Sheet>
      )}
    </div>
  )
}
