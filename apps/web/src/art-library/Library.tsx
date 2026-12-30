import { useEffect, useState } from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router'
import { ART_LABELS, ART_SECTIONS, type ArtAddress, ART_CATEGORIES, ART_UNIVERSES, type AlbumActor } from '@uma-platform/art-library'
import { authHeaders, request } from '../api/client'
import { assetDownloads } from '../content/asset-downloads'

interface CatalogImage {
  actorId: string
  name: string
  title: string
  url: string
  sha256: string
  bytes: number
  width: number
  height: number
}

const tile = 'rounded-xl border border-line bg-surface p-5 font-semibold text-ink hover:border-primary'
function Picture({ art }: { art: CatalogImage }) {
  const [src, setSrc] = useState('')
  const [error, setError] = useState(false)
  useEffect(() => {
    setError(false)
    setSrc('')
    let canceled = false, objectUrl = ''
    void assetDownloads.run(async () => {
      const response = await fetch(art.url, { headers: await authHeaders() })
      if (!response.ok) throw new Error('Image unavailable.')
      const bytes = await response.arrayBuffer()
      const digest = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), value =>
        value.toString(16).padStart(2, '0')).join('')
      if (bytes.byteLength !== art.bytes || digest !== art.sha256) throw new Error('Image failed verification.')
      return bytes
    }).then(bytes => {
      if (canceled) return
      objectUrl = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: 'image/' + art.url.split('.').pop() }))
      setSrc(objectUrl)
    }).catch(() => { if (!canceled) setError(true) })
    return () => { canceled = true; if (objectUrl) URL.revokeObjectURL(objectUrl) }
  }, [art.bytes, art.sha256, art.url])
  if (error) return <span role="alert">Image unavailable or failed verification.</span>
  return src ? <a href={src} target="_blank" rel="noreferrer"><img src={src} alt={art.title} width={art.width} height={art.height} className="h-72 w-full object-contain" onError={() => setError(true)} /></a>
    : <span className="block min-h-32" aria-hidden="true" />
}

function ArtList({ endpoint }: { endpoint: string }) {
  const [result, setResult] = useState<{ images: CatalogImage[]; failed?: true }>()
  const [search, setSearch] = useState('')
  const [limit, setLimit] = useState(24)
  useEffect(() => {
    let canceled = false
    void request<CatalogImage[]>(endpoint).then(images => {
      if (!canceled) setResult({ images })
    }).catch(() => { if (!canceled) setResult({ images: [], failed: true }) })
    return () => { canceled = true }
  }, [endpoint])
  if (!result) return <p role="status">Loading art…</p>
  if (result.failed) return <p role="alert">This album could not be loaded.</p>
  if (!result.images.length) return <p>No art has been published in this album.</p>
  const query = search.trim().toLowerCase()
  const found = result.images.filter(({ name, title }) => (name + ' ' + title).toLowerCase().includes(query))
  return <section>
    <label className="block mb-4">Find a character or look
      <input className="ml-3 rounded border border-line p-2" type="search" value={search} onChange={e => { setSearch(e.target.value); setLimit(24) }} />
    </label>
    <p className="mb-4">{found.length} {found.length === 1 ? 'result' : 'results'}</p>
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {found.slice(0, limit).map((art, index) => <figure className={tile} key={art.actorId + ':' + art.url + ':' + index}>
        <Picture art={art} /><figcaption className="mt-3"><strong>{art.name}</strong><p>{art.title}</p></figcaption>
      </figure>)}
    </div>
    {limit < found.length && <button className={tile + ' mt-4'} onClick={() => setLimit(limit + 24)}>Show more</button>}
  </section>
}

const canonGroups = Array.from({ length: 5 }, (_, index) => ({ id: 'group-' + (index + 1), label: 'Group ' + (index + 1) }))
type Board = { id: string; label: string }
type World = typeof ART_UNIVERSES[number]

function BoardLibrary({ world, board, actor, categoryId }: { world: World; board: Board; actor?: string; categoryId?: string }) {
  const toWorld = '/character-art/' + world.id
  const toBoard = toWorld + '/' + board.id
  const api = `/api/character-art/${world.id}/canon/${board.id}`
  const [roster, setRoster] = useState<AlbumActor[]>()
  const [failed, setFailed] = useState(false)
  const [search, setSearch] = useState('')
  useEffect(() => {
    let canceled = false
    void request<{ actors: AlbumActor[] }>(api).then(data => {
      if (!canceled) setRoster(data.actors)
    }).catch(() => { if (!canceled) setFailed(true) })
    return () => { canceled = true }
  }, [api])

  const selected = roster?.find(member => member.identity === actor)
  const categories = [
    ...ART_CATEGORIES.filter(category => category.id !== 'duos' || world.id !== 'uma-quest'),
  ]
  const category = categories.find(item => item.id === (categoryId ?? (actor ? 'base-art' : undefined)))
  const toActor = actor ? toBoard + '/' + actor : toBoard
  const badRoute = Boolean(categoryId && !category || roster && actor && !selected)
  const searchTerm = search.trim().toLowerCase()
  const results = roster?.filter(member => member.name.toLowerCase().includes(searchTerm)) ?? []
  const tiers = new Map(results.map(member => [member.tier, member.tierLabel]))
  return <main className="mx-auto max-w-screen-xl p-6">
    <nav className="mb-4 flex flex-wrap gap-4" aria-label="Art navigation">
      <Link to="/character-art">Character Art</Link>
      <Link to={toWorld}>{world.label}</Link>
      <Link to={toBoard}>{board.label}</Link>
      {selected && <Link to={toActor}>{selected.name}</Link>}
    </nav>
    <h1 className="mb-6 text-3xl font-display font-bold">{selected?.name ?? category?.label ?? board.label}</h1>
    {badRoute ? <p role="alert">Album unavailable.</p> : failed ? <p role="alert">The canon roster could not be loaded.</p>
      : !roster ? <p role="status">Loading characters…</p>
      : category ? <>
        <nav className="mb-6 flex flex-wrap gap-4" aria-label="Album sections">
          {categories.map(item => <Link key={item.id} to={toActor + '/' + item.id}
            aria-current={category.id === item.id ? 'page' : undefined}>{item.label}</Link>)}
        </nav>
        <ArtList key={toActor + '/' + category.id} endpoint={api + '/' + category.id + (actor ? '?actor=' + encodeURIComponent(actor) : '')} />
      </>
      : <section>
        <label className="block mb-4">Find a character
          <input className="ml-3 rounded border border-line p-2" type="search" value={search} onChange={event => setSearch(event.target.value)} />
        </label>
        {tiers.size === 0 && <p>No matching characters.</p>}
        {[...tiers].map(([tier, label]) => <section key={tier} className="mb-6">
          <h2 className="mb-3 text-lg font-semibold">{label}</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {results.filter(member => member.tier === tier).map(member => <Link className={tile}
              to={toBoard + '/' + member.identity} key={member.identity}>{member.name}</Link>)}
          </div>
        </section>)}
      </section>}
  </main>
}

export function ArtLibrary({ enemies = false }: { enemies?: boolean }) {
  const { '*': tail } = useParams()
  const location = useLocation()
  const parts = (tail ?? '').split('/').filter(Boolean)
  const [worldId, second, third, fourth] = parts
  const root = enemies ? '/enemy-art' : '/character-art'
  const worlds = ART_UNIVERSES.filter(world => !enemies || world.enemyBoard)
  const world = worlds.find(world => world.id === worldId)
  const board = enemies ? undefined : canonGroups.find(item => item.id === second)
  if (!enemies && world && second === 'objects' && parts.length === 2) return <ObjectBrowser key={world.id} world={world} />
  if (world && board && parts.length <= 4) {
    const wholeBoard = !fourth && ART_CATEGORIES.some(item => item.id === third)
    const actor = wholeBoard ? undefined : third
    const category = wholeBoard ? third : fourth
    return <BoardLibrary key={world.id + '/' + board.id} world={world} board={board} {...(actor && { actor })} {...(category && { categoryId: category })} />
  }
  const categories = [
    ...ART_CATEGORIES.filter(category => category.id !== 'duos'),
    ...(worldId === 'uma-cyberpunk' ? [{ id: 'weapons', label: 'Weapons' }] : []),
  ]
  const category = enemies ? categories.find(category => category.id === second) : undefined
  if (parts.length > 2 || (worldId && !world) || (second && !category)) {
    return <section className="p-6"><h1 className="text-2xl">Album not found</h1><Link to={root}>All albums</Link></section>
  }
  const toWorld = root + '/' + worldId
  const heading = category?.label ?? world?.label ?? (enemies ? 'Enemy Art' : 'Character Art')
  const entries = !world ? worlds : enemies ? categories : canonGroups
  const parent = world ? toWorld : root
  const endpoint = category && '/api' + toWorld + '/album/' + category.id
  return <main className="mx-auto max-w-screen-xl p-6" key={location.pathname}>
    <nav className="mb-4 flex flex-wrap gap-4" aria-label="Art navigation">
      <Link to={root}>{enemies ? 'Enemy Art' : 'Character Art'}</Link>
      {world && <Link to={toWorld}>{world.label}</Link>}
    </nav>
    <h1 className="mb-6 text-3xl font-display font-bold">{heading}</h1>
    {world && !enemies && <Link className="mb-5 block rounded-xl border border-line bg-surface p-5 text-ink hover:border-primary" to={toWorld + '/objects'}>
      <b className="block text-xl">Browse published looks</b>Compare pairs, expressions and sprites with storage →</Link>}
    {endpoint ? <ArtList key={endpoint} endpoint={endpoint} /> : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {entries.map(entry => <Link key={entry.id} className={tile} to={parent + '/' + entry.id}>{entry.label}</Link>)}
    </div>}
  </main>
}

interface StoredPicture {
  address: ArtAddress
  objectKey: string
  id: string
  url: string
  bytes: number
  sha256: string
  width: number
  height: number
  available: boolean
}

interface Audit { images: StoredPicture[]; extra: string[]; invalid: number }

export function ObjectBrowser({ world, initial }: { world: World; initial?: Audit }) {
  const location = useLocation()
  const params = new URLSearchParams(location.search)
  const [result, setResult] = useState<Audit | undefined>(initial)
  const [failed, setFailed] = useState(false)
  const [revision, refresh] = useState(0)
  const [limit, setLimit] = useState(12)
  const [notice, setNotice] = useState('')
  const [search, setSearch] = useSearchParams()
  const section = params.get('section') ?? ''
  const slot = params.get('slot') ?? ''
  const query = (params.get('q') ?? '').trim().toLowerCase()
  const gaps = params.has('missing')
  useEffect(() => {
    let active = true
    setFailed(false)
    setResult(undefined)
    void request<Audit>('/api/character-art/v2-index/' + world.id).then(data => {
      if (active) setResult(data)
    }).catch(() => { if (active) setFailed(true) })
    return () => { active = false }
  }, [world.id, revision])
  const filter = (key: string, value: string) => {
    const next = new URLSearchParams(search)
    if (key === 'section') next.delete('slot')
    if (value) next.set(key, value)
    else next.delete(key)
    setSearch(next, { replace: true })
    setLimit(12)
  }
  const groups = new Map<string, StoredPicture[]>()
  const slots = new Set<string>()
  let missing = 0
  for (const image of result?.images ?? []) {
    if (!image.available) missing++
    const a = image.address
    if (section && section !== a.section) continue
    slots.add(a.slot)
    if (slot && a.slot !== slot) continue
    const key = [a.section, a.slot, a.subject].join('/')
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key)!.push(image)
  }
  const label = (part: string) => part.replace(/(^|-)([a-z])/g, (_, space, letter) => (space ? ' ' : '') + letter.toUpperCase())
  const order = Object.keys(ART_LABELS.date)
  const sorted = [...groups.entries()].sort(([a, x], [b, y]) => {
    const left = x[0]!.address, right = y[0]!.address
    return ART_SECTIONS.indexOf(left.section) - ART_SECTIONS.indexOf(right.section) ||
      order.indexOf(left.slot) - order.indexOf(right.slot) || a.localeCompare(b)
  })
  const incomplete = (rows: StoredPicture[]) => rows.some(img => !img.available) ||
    rows.some(img => img.address.form === 'base') && !rows.some(img => img.address.form === 'splash')
  const visible = sorted.filter(([, rows]) => (!gaps || incomplete(rows)) &&
    (!query || rows.some(row => row.objectKey.includes(query))))
  return <main className="mx-auto max-w-screen-xl p-4 sm:p-7">
    <nav aria-label="Art navigation" className="flex flex-wrap gap-4"><Link to="/character-art">Character Art</Link>
      <Link to={'/character-art/' + world.id}>{world.label}</Link></nav>
    <div className="my-5 flex items-center justify-between gap-3">
      <h1 className="font-display text-3xl font-bold">Published looks</h1>
      <button type="button" className="rounded-lg border border-line px-4 py-2" onClick={() => refresh(n => n + 1)}>Refresh</button>
    </div>
    <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Section">
      {['', ...ART_SECTIONS].map(k => <button key={k} type="button" aria-pressed={section === k}
        className={'rounded-lg border px-3 py-2 ' + (section === k ? 'border-primary bg-primary text-white' : 'border-line bg-surface')}
        onClick={() => filter('section', k)}>{k ? label(k) : 'All'}</button>)}
    </div>
    <div className="mb-5 flex flex-wrap items-center gap-3">
      <input className="min-w-0 flex-1 rounded-lg border border-line bg-surface p-3" type="search" aria-label="Find an album or key"
        placeholder="Search album, look or object key" value={params.get('q') ?? ''} onChange={e => filter('q', e.target.value)} />
      <select className="rounded-lg border border-line bg-surface p-3" aria-label="Look" value={slot} onChange={e => filter('slot', e.target.value)}>
        <option value="">All looks</option>{[...slots].sort((a,b) => order.indexOf(a) - order.indexOf(b) || a.localeCompare(b)).map(k => <option key={k} value={k}>{label(k)}</option>)}
      </select>
      <label><input type="checkbox" checked={gaps} onChange={e => filter('missing', e.target.checked ? '1' : '')} /> Gaps only</label>
    </div>
    {failed ? <p role="alert">Storage could not be verified. Try Refresh.</p> : !result ? <p role="status">Checking storage…</p> : <>
      <p className="mb-4" role="status">{visible.length} groups · {result.images.length - missing} published files · {missing} missing files · {result.extra.length} unselected · {result.invalid} unrecognized</p>
      {result.extra.length > 0 && <details className="mb-5"><summary>Unselected objects</summary>{result.extra.map(key => <code key={key} className="block break-all">{key}</code>)}</details>}
      <p aria-live="polite">{notice}</p>
      {!visible.length && <p>{result.images.length ? 'No matches for these filters.' : 'No approved selection has been published for this game yet.'}</p>}
      <div className="grid gap-5 xl:grid-cols-2">
        {visible.slice(0, limit).map(([id, rows]) => <section key={id} className="min-w-0 rounded-xl border border-line bg-surface p-4">
          <h2 className="mb-3 break-words font-display text-xl font-bold">{label(rows[0]!.address.slot)} · {rows[0]!.address.subject}</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {rows.sort((a,b) => a.address.form.localeCompare(b.address.form)).map(img => <article key={img.objectKey} className="min-w-0">
              <h3 className="font-semibold">{label(img.address.form)}</h3>
              {img.available ? <Picture art={{ ...img, title: img.id, actorId: img.address.subject, name: img.address.subject }} /> : <p role="alert">Missing from storage</p>}
              <p className="text-sm">{img.width} × {img.height} · {img.bytes.toLocaleString()} bytes</p>
              <details className="mt-2 text-sm"><summary>Object details</summary><code className="block break-all">{img.objectKey}</code>
                <p className="break-all">SHA-256 {img.sha256}</p>
                <button type="button" className="mt-2 underline" onClick={async () => {
                  try { await navigator.clipboard.writeText(img.objectKey); setNotice('Object key copied.') }
                  catch { setNotice('Select the object key to copy it manually.') }
                }}>Copy key</button></details>
            </article>)}
            {rows.some(img => img.address.form === 'base') && !rows.some(img => img.address.form === 'splash') && <p>Awaiting splash</p>}
          </div>
        </section>)}
      </div>
      {visible.length > limit && <button type="button" className="my-6 rounded-lg border border-line p-3" onClick={() => setLimit(limit + 12)}>Load more</button>}
    </>}
  </main>
}
