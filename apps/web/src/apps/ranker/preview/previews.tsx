
import { useEffect, useId, useRef, useState } from 'react'
import { isCrossoverFranchise } from '@uma-platform/tiers'
import { idToken } from '@luismlorenzana/uma-kit/auth'
import { createContentClient, useArtUrl, type ArtSource } from '@luismlorenzana/uma-kit/content'
import { FIREBASE } from '../../../app/firebase-config'
import { CONTENT } from '../../../content/client'
import { sourceLabel, sourceTag, type Entry } from './model'

interface PublishedPicture {
  characterId: number | null
  outfitId?: number
  path: string
  outfit?: string | null
}
export interface PublishedWorld {
  id: string
  profiles?: { pieces: PublishedPicture[] } | null
  looks: (PublishedPicture & { kind?: string; category?: string; duo?: unknown })[]
}
export interface QuestPortraitIndex {
  schemaVersion: 1
  kind: 'quest-ranker-portraits'
  portraits: { identity: string; path: string }[]
}
export interface BaseArtPortraitIndex {
  schemaVersion: 1
  portraits: { identity: string; world: string; path: string }[]
}
interface PublishedEnemyLook {
  unitId: string | null
  look: string
  kind: string
  path: string
}
export interface PublishedEnemyGame {
  id: string
  factions: { looks: PublishedEnemyLook[] }[]
}
interface Picture {
  url: string
}

const WORLDS = [
  { name: 'Uma Cyberpunk', id: 'cyberpunk', published: 'uma-cyberpunk' },
  { name: 'Uma Quest', id: 'high-fantasy', published: 'uma-quest' },
  { name: 'Uma Farm', id: 'farm-life', published: 'uma-farm' },
] as const
export const PORTRAIT_MODES = [{ name: 'Original source', id: 'original' }, ...WORLDS] as const
export type PortraitMode = typeof PORTRAIT_MODES[number]['id']
export const DEFAULT_PORTRAIT_MODE: PortraitMode = 'farm-life'

const umaKey = (characterId: number, outfitId?: number): string => `uma:${characterId}:${outfitId ?? ''}`
const local = import.meta.env.DEV && import.meta.env.VITE_RANKER_PREVIEW === '1'
function portraitUrl(source: string, closeUp: boolean): string {
  const kind = closeUp ? 'face' : 'square'
  if (local) return `/api/ranker/preview/portrait/v1/${kind}${source}`
  const path = source.replace(/^\/api\/(master)\/files\//, '$1/').replace(/^\/api\/([^/]+)\/content\//, '$1/')
  return `/api/ranker/content/portraits/v1/${kind}/${path.replace(/\.png$/, '.webp')}`
}
const packs = ['ranker', 'art', 'enemy-art'].map((name) => ({
  prefix: `/api/${name}/content/`,
  client: createContentClient({ base: `/api/${name}`, token: () => idToken(FIREBASE), cacheName: `platform-${name}` }),
}))

function artRequest(url: string) {
  const prefix = '/api/master/files/'
  if (url.startsWith(prefix)) return { client: CONTENT, path: url.slice(prefix.length), pack: false }
  const match = packs.find(({ prefix }) => url.startsWith(prefix))
  return match ? { client: match.client, path: url.slice(match.prefix.length), pack: true } : null
}

const protectedArt: ArtSource = {
  artUrl(url) {
    const request = artRequest(url)
    if (!request) return Promise.reject(new Error('Unknown Ranker art source'))
    return request.pack ? request.client.packUrl(request.path) : request.client.artUrl(request.path)
  },
  hold(url) {
    const request = artRequest(url)
    return request ? request.client.hold(request.pack ? `pack:${request.path}` : request.path) : () => {}
  },
}

export function portraitCatalog(worlds: PublishedWorld[], games: PublishedEnemyGame[], quest: QuestPortraitIndex | null = null,
  mode: PortraitMode = DEFAULT_PORTRAIT_MODE, baseArt: BaseArtPortraitIndex | null = null) {
  const albums = new Map<string, Map<string, { face?: Picture; square?: Picture }>>()
  for (const world of worlds) {
    if (world.id !== 'cyberpunk' && world.id !== 'farm-life') continue
    const album = new Map<string, { face?: Picture; square?: Picture }>()
    albums.set(world.id, album)
    const add = (picture: PublishedPicture, kind: 'face' | 'square') => {
      if (picture.characterId === null) return
      const identity = umaKey(picture.characterId, picture.outfitId)
      const images = album.get(identity) ?? {}
      if (images[kind]) return
      images[kind] = { url: portraitUrl(`/api/art/content/${picture.path}`, kind === 'face') }
      album.set(identity, images)
    }
    const outfit = world.id === 'cyberpunk' ? 'pilot' : 'farm-work'
    const eligible = (picture: PublishedPicture) => world.id !== 'cyberpunk' || picture.outfit === outfit
    const priority = (a: PublishedPicture, b: PublishedPicture) => Number(b.outfit === outfit) - Number(a.outfit === outfit)
    world.looks.filter((look) => look.kind !== 'splash' && !look.category && !look.duo && eligible(look))
      .sort(priority).forEach((look) => add(look, 'face'))
    world.profiles?.pieces.filter(eligible).sort(priority).forEach((picture) => add(picture, 'square'))
  }

  const enemies = new Map<string, Picture>()
  const looks = games.find((game) => game.id === 'cyberpunk')?.factions.flatMap((faction) => faction.looks) ?? []
  for (const look of looks.filter((look) => look.kind === 'base' || /pilot|combat-station/.test(look.look))) {
    if (look.unitId && !enemies.has(look.unitId)) {
      enemies.set(look.unitId, { url: portraitUrl(`/api/enemy-art/content/${look.path}`, true) })
    }
  }
  const questPortraits = new Map(quest?.kind === 'quest-ranker-portraits' && quest.schemaVersion === 1
    ? quest.portraits.filter(({ path }) => /^quest-portraits\/images\/neutral\.[a-f0-9]{64}\.webp$/.test(path))
      .map(({ identity, path }) => [identity, { url: `/api/ranker/content/${path}` }] as const)
    : [])
  const approvedBases = new Map(baseArt?.schemaVersion === 1 ? baseArt.portraits.flatMap(({ world, identity, path }) => {
    if (world === 'uma-farm' && /^farm-spring-portraits\/images\/spring\.[a-f0-9]{64}\.webp$/.test(path)) {
      return [[world + '/' + identity, { url: '/api/ranker/content/' + path }] as const]
    }
    if (!path.startsWith(world + '/') ||
        !/^uma-(?:cyberpunk|farm|quest)\/(?:uma|human|elf|devil|angel)\/base-art\/images\/[a-z0-9-]+\.[a-f0-9]{16}\.(?:png|webp)$/.test(path)) return []
    const crop = path.replace(/\.([a-f0-9]{16})\.(png|webp)$/, '-$2.$1.webp')
    return [[world + '/' + identity, { url: '/api/ranker/content/portraits/v1/face/character-art/' + crop }] as const]
  }) : [])

  return (entry: Entry, world: PortraitMode = mode): Picture[] => {
    const published = WORLDS.find(({ id }) => id === world)?.published
    const base = approvedBases.get(`${published}/${entry.identity}`)
    const approved = base ? [base] : []
    if (world === 'high-fantasy') {
      const portrait = questPortraits.get(entry.identity)
      return portrait ? [...approved, portrait] : approved
    }
    if (entry.source !== 'uma') {
      const enemy = world === 'cyberpunk' ? enemies.get(entry.id) : undefined
      return enemy ? [...approved, enemy] : approved
    }
    const album = albums.get(world)
    if (!album || entry.characterId === undefined) return approved
    const images = album.get(umaKey(entry.characterId, entry.sisterOutfit))
    return [...approved, images?.face, images?.square].filter((image) => image !== undefined)
  }
}

export type PortraitCatalog = ReturnType<typeof portraitCatalog>

export function sortFranchiseCandidates(entries: Entry[], portraits: PortraitCatalog): Entry[] {
  const farmProfiles = new Set(entries.filter((entry) => isCrossoverFranchise(entry.source) && portraits(entry, 'farm-life').length > 0)
    .map(({ id }) => id))
  return [...entries].sort((a, b) => Number(farmProfiles.has(b.id)) - Number(farmProfiles.has(a.id)) ||
    a.name.localeCompare(b.name) || a.subtitle.localeCompare(b.subtitle))
}

function sourcePictures(entry: Entry, size: 'portrait' | 'card' | 'full'): Picture[] {
  const prefix = entry.source === 'uma' ? '/api/master/files/' : '/api/ranker/content/'
  const preferRender = size === 'full' || (size === 'card' && entry.source === 'arknights')
  const paths = [...new Set(size === 'portrait' ? [entry.face, entry.art] : [preferRender ? entry.render : null, entry.art, entry.face])]
  return paths.flatMap((path) => path ? [{
    url: size === 'portrait' ? portraitUrl(prefix + path, !/(?:^|\/)(?:outfit|character)-faces\/|-face\.[a-f0-9]+\.webp$/.test(path)) : prefix + path,
  }] : [])
}

export function Avatar({ pictures, alt = '', className = '', tag }: {
  pictures: Picture[]; alt?: string; className?: string; tag?: { text: string; title: string }
}) {
  const [failed, setFailed] = useState<string[]>([])
  const [near, setNear] = useState(() => local || typeof IntersectionObserver === 'undefined')
  const box = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (near || !box.current) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) { setNear(true); observer.disconnect() }
    }, { rootMargin: '240px' })
    observer.observe(box.current)
    return () => observer.disconnect()
  }, [near])
  const paths = pictures.filter(({ url }) => !failed.includes(url)).map(({ url }) => url)
  const protectedUrl = useArtUrl(!local && near && paths.length ? paths : null, protectedArt)
  const image = pictures.find(({ url }) => !failed.includes(url))
  const url = local ? image?.url : protectedUrl
  return <span ref={box} className={`rp-avatar ${className}`}>
    {image && url
      ? <img key={url} src={url} alt={alt} loading="lazy" decoding="async"
          onError={() => setFailed((paths) => [...paths, image.url])} />
      : <span aria-hidden="true">?</span>}
    {tag && <span className="rp-origin-tag" title={tag.title}>{tag.text}</span>}
  </span>
}

export function CharacterAvatar({ entry, portraits }: { entry: Entry; portraits: PortraitCatalog }) {
  return <Avatar pictures={[...portraits(entry), ...sourcePictures(entry, 'portrait')]}
    tag={{ text: sourceTag[entry.source], title: sourceLabel(entry.source) }} />
}

export function SourceArt({ entry }: { entry: Entry }) {
  const [expanded, setExpanded] = useState(false)
  const originals = sourcePictures(entry, 'full')
  const alt = `Source art for ${entry.name}`
  if (!originals.length) return <p className="rp-empty">No source art available.</p>
  return <>
    <button type="button" className="rp-source-preview" aria-label={`Expand source art for ${entry.name}`} onClick={() => setExpanded(true)}>
      <Avatar pictures={[...sourcePictures(entry, 'card'), ...sourcePictures(entry, 'portrait')]} />
      <span>Expand source art</span>
    </button>
    {expanded && <SourceArtViewer pictures={originals} title={alt} close={() => setExpanded(false)} />}
  </>
}

function SourceArtViewer({ pictures, title, close }: { pictures: Picture[]; title: string; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const viewport = useRef<HTMLDivElement>(null)
  const id = useId()
  const [zoomed, setZoomed] = useState(false)
  useEffect(() => { dialog.current?.showModal() }, [])
  const changeZoom = () => {
    setZoomed(!zoomed)
    if (zoomed) viewport.current?.scrollTo(0, 0)
  }
  return <dialog className="rp-dialog rp-art-viewer" ref={dialog} aria-labelledby={id} onClose={close}
    onCancel={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}
    onClick={(event) => { if (event.target === dialog.current) dialog.current?.close() }}>
    <header>
      <h2 id={id}>{title}</h2>
      <button type="button" className="rp-art-zoom" aria-pressed={zoomed} onClick={changeZoom}>2× zoom</button>
      <button type="button" className="rp-icon-button" aria-label="Close expanded source art" onClick={() => dialog.current?.close()}>×</button>
    </header>
    <div ref={viewport} className="rp-art-viewport" data-zoomed={zoomed} tabIndex={0} aria-label="Source image">
      <Avatar pictures={pictures} alt={title} />
    </div>
  </dialog>
}

export function ApprovedProfiles({ entry, portraits }: { entry: Entry; portraits: PortraitCatalog }) {
  const displayed = entry.source === 'uma' ? WORLDS : WORLDS.filter(({ id }) => portraits(entry, id).length)
  if (!displayed.length) return null
  return <div className="rp-profiles">
    {displayed.map(({ id, name }) => {
      const pictures = portraits(entry, id)
      return <div key={id}>
        <Avatar pictures={pictures} alt={pictures.length ? `${entry.name}, ${name}` : ''} />
        <span>{name}</span>
        {pictures.length === 0 && <span className="sr-only">No approved profile</span>}
      </div>
    })}
  </div>
}
