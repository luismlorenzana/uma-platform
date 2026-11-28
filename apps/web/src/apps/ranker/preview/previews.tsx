
import { useEffect, useRef, useState } from 'react'
import { idToken } from '@luismlorenzana/uma-kit/auth'
import { createContentClient, useArtUrl, type ArtSource } from '@luismlorenzana/uma-kit/content'
import { FIREBASE } from '../../../app/firebase-config'
import { CONTENT } from '../../../content/client'
import type { Entry } from './model'

interface PublishedPicture {
  characterId: number | null
  outfitId?: number
  path: string
  previewName?: string
}
export interface PublishedWorld {
  id: string
  profiles?: { pieces: PublishedPicture[] } | null
  looks: (PublishedPicture & { kind?: string; category?: string; duo?: unknown })[]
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
  crop?: boolean
}

const WORLDS = [
  { name: 'Uma Cyberpunk', id: 'cyberpunk' },
  { name: 'Uma Quest', id: 'high-fantasy' },
  { name: 'Uma Farm', id: 'farm-life' },
] as const

const nameKey = (name: string): string => `name:${name.trim().toLowerCase()}`
const umaKey = (characterId: number, outfitId?: number): string => `uma:${characterId}:${outfitId ?? ''}`
const local = import.meta.env.DEV && import.meta.env.VITE_RANKER_PREVIEW === '1'
const portraitUrl = (source: string, closeUp: boolean): string => local ? `/api/ranker/preview/portrait/v1/${closeUp ? 'face' : 'square'}${source}` : source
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

export function portraitCatalog(worlds: PublishedWorld[], games: PublishedEnemyGame[]) {
  const albums = new Map<string, Map<string, Picture[]>>()
  for (const world of worlds) {
    const album = new Map<string, Picture[]>()
    albums.set(world.id, album)
    const key = (picture: PublishedPicture) => picture.previewName ? nameKey(picture.previewName)
      : picture.characterId === null ? null : umaKey(picture.characterId, picture.outfitId)
    const add = (picture: PublishedPicture, crop: boolean) => {
      const identity = key(picture)
      if (!identity) return
      const list = album.get(identity) ?? []
      if (list.some((image) => Boolean(image.crop) === crop)) return
      album.set(identity, [...list, { url: portraitUrl(`/api/art/content/${picture.path}`, crop), crop }])
    }
    world.profiles?.pieces.forEach((picture) => add(picture, false))
    world.looks.filter((look) => look.kind !== 'splash' && !look.category && !look.duo).forEach((look) => add(look, true))
  }

  const enemies = new Map<string, Picture>()
  const looks = games.find((game) => game.id === 'cyberpunk')?.factions.flatMap((faction) => faction.looks) ?? []
  // The front-facing quarters look shows the face consistently across the cast.
  const preference = (look: PublishedEnemyLook) => look.look === 'quarters-front' ? 0 : look.kind === 'base' ? 1 : 2
  for (const look of [...looks].sort((a, b) => preference(a) - preference(b))) {
    if (look.unitId && !enemies.has(look.unitId)) {
      enemies.set(look.unitId, { url: portraitUrl(`/api/enemy-art/content/${look.path}`, true), crop: true })
    }
  }

  return (entry: Entry, world = 'cyberpunk'): Picture[] => {
    if (entry.source !== 'uma') {
      const enemy = world === 'cyberpunk' ? enemies.get(entry.id) : undefined
      return enemy ? [enemy] : []
    }
    const album = albums.get(world)
    if (!album || entry.characterId === undefined) return []
    return album.get(umaKey(entry.characterId, entry.sisterOutfit)) ?? album.get(nameKey(entry.name)) ?? []
  }
}

export type PortraitCatalog = ReturnType<typeof portraitCatalog>

function sourcePicture(entry: Entry, large: boolean): Picture[] {
  const path = large ? entry.art : entry.face
  if (!path) return []
  const source = (entry.source === 'uma' ? '/api/master/files/' : '/api/ranker/content/') + path
  return [{ url: large ? source : portraitUrl(source, false) }]
}

export function Avatar({ pictures, alt = '', className = '' }: { pictures: Picture[]; alt?: string; className?: string }) {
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
      ? <img key={url} src={url} alt={alt} loading="lazy" decoding="async" className={!local && image.crop ? 'rp-authored-crop' : undefined}
          onError={() => setFailed((paths) => [...paths, image.url])} />
      : <span aria-hidden="true">?</span>}
  </span>
}

export function CharacterAvatar({ entry, portraits }: { entry: Entry; portraits: PortraitCatalog }) {
  return <Avatar pictures={[...portraits(entry), ...sourcePicture(entry, false)]} />
}

export function SourceArt({ entry }: { entry: Entry }) {
  return <Avatar pictures={[...sourcePicture(entry, true), ...sourcePicture(entry, false)]} alt={`Source art for ${entry.name}`} />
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
