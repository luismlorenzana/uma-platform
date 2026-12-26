import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { artKey, type Art, type ArtSlot } from '../art.js'
import { placeholder } from '../resolver.js'
import { useGame } from './context.js'

type Shown = { key: string; url: string; art: Art }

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
export function Picture({ slot, alt = '', className = '', style }: { slot: ArtSlot; alt?: string; className?: string; style?: CSSProperties }) {
  const { art: resolver, files } = useGame()
  const key = artKey(slot)
  const [shown, setShown] = useState<Shown[]>([])
  const live = useRef(true), frame = useRef<HTMLSpanElement>(null)
  useEffect(() => { live.current = true; return () => { live.current = false } }, [])
  useEffect(() => {
    let now = true
    const put = (art: Art, url: string) => { if (now && live.current) setShown((old) => (old.at(-1)?.url === url ? old : [...old.slice(-1), { key, url, art }])) }
    const card = () => { const art = placeholder(slot); put(art, art.url) }
    const art = resolver.resolve(slot)
    if (art.hold) { setShown([]); return }
    // Only an empty frame needs something to wait with.
    const slow = art.signed ? setTimeout(() => setShown((old) => { const wait = placeholder(slot); return now && !old.length ? [{ key, url: wait.url, art: wait }] : old }), PATIENCE) : undefined
    if (!art.signed) put(art, art.url)
    else void files.picture(sizeFor(art, frame.current)).then(async (url) => {
      const image = new Image()
      image.src = url
      await image.decode?.().catch(() => undefined)
      put(art, url)
    }).catch(card)
    return () => { now = false; clearTimeout(slow) }
    // The key is the slot.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, resolver, files])
  const top = shown.at(-1)
  return (
    <span ref={frame} className={`ue-picture ${className}`} style={style} {...(alt ? { role: 'img', 'aria-label': alt } : { 'aria-hidden': true })}>
      {shown.map((s) => (
        <img key={s.url} src={s.url} alt="" draggable={false} data-cutout={s.art.cutout} data-old={s === top ? undefined : true}
          style={s.art.focus && { objectPosition: `${s.art.focus[0] * 100}% ${s.art.focus[1] * 100}%` }}
          onAnimationEnd={() => { if (s === top) setShown((old) => (old.length > 1 && old.at(-1) === s ? [s] : old)) }}
          onError={() => { const art = placeholder(slot); setShown([{ key, url: art.url, art }]) }} />
      ))}
    </span>
  )
}

/** Has the next lines' pictures ready before they're needed. */
export function usePreload(slots: readonly ArtSlot[]) {
  const { art, files } = useGame()
  const key = slots.map(artKey).join('|')
  useEffect(() => {
    for (const slot of slots) { const a = art.resolve(slot); if (a.signed) void files.picture(a.url).catch(() => undefined) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, art, files])
}
