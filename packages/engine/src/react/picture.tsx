import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { artKey, type Art, type ArtSlot } from '../art.js'
import { placeholder } from '../resolver.js'
import { baseFor, dress, ready, validTile } from './portrait.js'
import { useGame } from './context.js'

type Shown = { key: string; url: string; art: Art; mini?: boolean }

/** How long a picture may take before its frame shows a quiet shape instead of nothing. A kept one is quicker than this. */
const PATIENCE = 140
/** The small copy, when it fills this frame on this screen. */
function sizeFor(art: Art, frame: HTMLElement | null): string {
  const box = frame?.getBoundingClientRect(), { small } = art
  if (!small || !box?.width || !box.height) return art.url
  const across = Math.max(box.width, box.height * (small.width / small.height)) * (window.devicePixelRatio || 1)
  return small.width >= across * 0.9 ? small.url : art.url
}

/**
 * The best picture there is for a slot. The last one stays until the next is ready, so nothing flashes or moves. A slow first
 * one has a still shape in its place, and a file that won't open becomes the drawn card.
 */
export function Picture({ slot: ask, alt = '', className = '', style, profile }: { slot: ArtSlot; alt?: string; className?: string; style?: CSSProperties; profile?: boolean }) {
  const game = useGame()
  const { art: resolver, files } = game
  const slot = wearing(game, ask)
  const key = artKey(slot)
  const frame = useRef<HTMLSpanElement>(null)
  const [shown, setShown] = useState<Shown[]>([])
  const answer = baseFor(resolver, slot)
  const { emote, ...art } = answer
  // Do not restart the outfit request or its cross-fade when just the face changes.
  const url = art.url, layer = art.key
  useEffect(() => {
    let active = true
    const put = (picture: Art, source: string, mini: boolean) => {
      if (!active) return
      setShown((old) => {
        const top = old.at(-1)
        if (top?.url === source && top.art.key === picture.key) return old
        const next = { key, url: source, art: picture, mini }
        return top && top.art.url !== picture.url ? [top, next] : [next]
      })
    }
    if (art.hold) { setShown([]); return }
    const card = () => { const wait = placeholder(slot); put(wait, wait.url, false) }
    const slow = art.signed ? setTimeout(() => setShown(old => {
      if (!active || old.length) return old
      const wait = placeholder(slot)
      return [{ key, url: wait.url, art: wait }]
    }), PATIENCE) : undefined
    const chosen = art.tile && art.small ? art.small.url : sizeFor(art, frame.current)
    if (!art.signed) put(art, url, false)
    else void ready(files, art, chosen).then(src => put(art, src, chosen !== art.url)).catch(() => {
      if (!active) return
      if (chosen === art.url) card()
      else void ready(files, art).then(src => put(art, src, false)).catch(card)
    })
    return () => { active = false; clearTimeout(slow) }
    // A change of cell on this page is a style-only update below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, resolver, files, layer])
  const top = shown.at(-1)
  // Layers of a previous actor, outfit or request never overlap the new one.
  const live = top && top.art.url === url && !art.hold
  const current = live ? art : undefined
  if (profile && art.source !== 'authored') return null
  return (
    <span ref={frame} className={`ue-picture ${className}`} style={style} {...(alt ? { role: 'img', 'aria-label': alt } : { 'aria-hidden': true })}>
      {shown.map((s) => {
        const base = s === top && current ? current : s.art
        if (base.tile && !s.mini) return <FaceCell key={s.url} art={base} src={s.url} />
        const crop = profile && base.profile
        return <img key={s.url} src={s.url} alt="" draggable={false} data-cutout={base.cutout} data-old={s === top ? undefined : true}
          style={crop ? profileStyle(crop) : base.focus && { objectPosition: `${base.focus[0] * 100}% ${base.focus[1] * 100}%` }}
          onAnimationEnd={() => { if (s === top) setShown(old => old.at(-1) === s && old.length > 1 ? [s] : old) }}
          onError={() => { if (s === top && s.art.url === url) { const fallback = placeholder(slot); setShown([{ key, url: fallback.url, art: fallback }]) } }} />
      })}
      {emote && live && profile && <Emote key={slot.subject} art={emote} />}
    </span>
  )
}

function profileStyle(crop: NonNullable<Art['profile']>): CSSProperties | undefined {
  if (![crop.x, crop.y, crop.size].every(Number.isFinite) || crop.x < 0 || crop.y < 0 || crop.size <= 0 ||
      crop.x + crop.size > 1 || crop.y + crop.size * 0.75 > 1) return
  return { width: 100 / crop.size + '%', height: 400 / (3 * crop.size) + '%',
    left: -100 * crop.x / crop.size + '%', top: -400 * crop.y / (3 * crop.size) + '%', objectFit: 'fill' }
}

function FaceCell({ art, src }: { art: Art; src: string }) {
  if (!validTile(art)) return null
  const { x, y, size } = art.tile!
  return <span className="ue-face-cell"><img src={src} alt="" draggable={false} style={{
    width: 100 * art.width / size + '%', height: 100 * art.height / size + '%',
    left: -100 * x / size + '%', top: -100 * y / size + '%', objectFit: 'fill', animation: 'none',
  }} /></span>
}

function Emote({ art }: { art: Art }) {
  const { files } = useGame()
  const [decoded, setDecoded] = useState<{ page: string; url: string }>()
  const page = art.url
  useEffect(() => {
    let active = true
    void ready(files, art).then(url => { if (active) setDecoded({ page, url }) }, () => undefined)
    return () => { active = false }
    // All expressions on a page share its one decoded image.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, files])
  return decoded?.page === page ? <span className="ue-emote"><FaceCell art={art} src={decoded.url} /></span> : null
}

function wearing(game: ReturnType<typeof useGame>, slot: ArtSlot) {
  if (slot.look || slot.kind !== 'portrait' && slot.kind !== 'expression') return slot
  for (const track of game.config?.extensions ?? []) {
    if (!track.wardrobe) continue
    const look = track.wardrobe(game.save?.state[track.id], slot.subject)
    if (look) return dress(slot, look)
  }
  return slot
}

/** Warm shared files, never a separate image per line or a spring copy of a summer dress. */
export function usePreload(slots: readonly ArtSlot[]) {
  const game = useGame(), { art, files } = game
  const next = slots.map(s => wearing(game, s))
  const key = next.map(artKey).join('|')
  useEffect(() => {
    for (const slot of next) {
      const picture = baseFor(art, slot)
      if (picture.signed && !picture.hold) void ready(files, picture, picture.tile && picture.small ? picture.small.url : picture.url).catch(() => undefined)
      if (picture.emote?.signed && slot.mood !== 'neutral') void ready(files, picture.emote).catch(() => undefined)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, art, files])
}
