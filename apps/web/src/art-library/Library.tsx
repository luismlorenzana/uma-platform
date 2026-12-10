import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { ART_CATEGORIES, ART_FRANCHISE_BOARDS, ART_ROLES, ART_UNIVERSES, type RankedArtActor } from '@uma-platform/tiers'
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
const farmOptions = [
  { id: 'pajama-outfits', label: 'Pajama Outfits' },
  { id: 'wedding-anniversary-outfits', label: 'Wedding Anniversary Outfits' },
  { id: 'pajama-splash', label: 'Pajama Splash' },
  { id: 'wedding-anniversary-splash', label: 'Wedding Anniversary Splash' },
]

function Picture({ art }: { art: CatalogImage }) {
  const [src, setSrc] = useState('')
  useEffect(() => {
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
      objectUrl = URL.createObjectURL(new Blob([new Uint8Array(bytes)], { type: art.url.endsWith('.webp') ? 'image/webp' : 'image/png' }))
      setSrc(objectUrl)
    }).catch(() => undefined)
    return () => { canceled = true; if (objectUrl) URL.revokeObjectURL(objectUrl) }
  }, [art.bytes, art.sha256, art.url])
  return src ? <a href={src} target="_blank" rel="noreferrer"><img src={src} alt={art.title} width={art.width} height={art.height} className="h-72 w-full object-contain" /></a>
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

type Board = typeof ART_FRANCHISE_BOARDS[number]
type World = typeof ART_UNIVERSES[number]

function BoardLibrary({ world, board, actor, categoryId }: { world: World; board: Board; actor?: string; categoryId?: string }) {
  const toWorld = '/character-art/' + world.id
  const toBoard = toWorld + '/' + board.id
  const api = `/api/character-art/${world.id}/boards/${board.id}`
  const [roster, setRoster] = useState<RankedArtActor[]>()
  const [failed, setFailed] = useState(false)
  const [search, setSearch] = useState('')
  useEffect(() => {
    let canceled = false
    void request<{ actors: RankedArtActor[] }>(api).then(data => {
      if (!canceled) setRoster(data.actors)
    }).catch(() => { if (!canceled) setFailed(true) })
    return () => { canceled = true }
  }, [api])

  const selected = roster?.find(member => member.identity === actor)
  const categories = [
    ...ART_CATEGORIES.filter(category => category.id !== 'duos' || world.id !== 'uma-quest'),
    ...(world.id === 'uma-farm' ? farmOptions : []),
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
    {badRoute ? <p role="alert">Album unavailable.</p> : failed ? <p role="alert">The Ranker board could not be loaded.</p>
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
  const board = enemies ? undefined : ART_FRANCHISE_BOARDS.find(item => item.id === second)
  if (world && board && parts.length <= 4) {
    const wholeBoard = !fourth && ART_CATEGORIES.some(item => item.id === third)
    return <BoardLibrary key={world.id + '/' + board.id} world={world} board={board}
      actor={wholeBoard ? undefined : third} categoryId={wholeBoard ? third : fourth} />
  }
  const role = enemies ? undefined : ART_ROLES.find(role => role.id === second)
  const categoryId = enemies ? second : third
  const categories = [
    ...ART_CATEGORIES.filter(category => category.id !== 'duos' || (!enemies && role?.id === 'uma' && worldId !== 'uma-quest')),
    ...(!enemies && worldId === 'uma-farm' && role?.id === 'uma' ? farmOptions : []),
    ...(worldId === 'uma-cyberpunk' ? [{ id: 'weapons', label: 'Weapons' }] : []),
  ]
  const category = categories.find(category => category.id === categoryId)
  if (parts.length > (enemies ? 2 : 3) || (worldId && !world) || (!enemies && second && !role) || (categoryId && !category)) {
    return <section className="p-6"><h1 className="text-2xl">Album not found</h1><Link to={root}>All albums</Link></section>
  }
  const toWorld = root + '/' + worldId, toRole = enemies ? toWorld : toWorld + '/' + second
  const heading = category?.label ?? role?.label ?? world?.label ?? (enemies ? 'Enemy Art' : 'Character Art')
  const entries = !world ? worlds : !enemies && !role ? ART_FRANCHISE_BOARDS : categories
  const parent = !world ? root : !enemies && !role ? toWorld : toRole
  const endpoint = category && (enemies ? '/api' + toWorld + '/album/' + category.id : '/api' + toRole + '/' + category.id)
  return <main className="mx-auto max-w-screen-xl p-6" key={location.pathname}>
    <nav className="mb-4 flex flex-wrap gap-4" aria-label="Art navigation">
      <Link to={root}>{enemies ? 'Enemy Art' : 'Character Art'}</Link>
      {world && <Link to={toWorld}>{world.label}</Link>}
      {role && <Link to={toRole}>{role.label}</Link>}
    </nav>
    <h1 className="mb-6 text-3xl font-display font-bold">{heading}</h1>
    {endpoint ? <ArtList key={endpoint} endpoint={endpoint} /> : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {entries.map(entry => <Link key={entry.id} className={tile} to={parent + '/' + entry.id}>{entry.label}</Link>)}
    </div>}
  </main>
}
