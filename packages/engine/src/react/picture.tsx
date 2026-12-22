import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { artKey, type Art, type ArtSlot } from '../art.js'
import { placeholder } from '../resolver.js'
import { useNext } from './context.js'

type Shown = { key: string; url: string; art: Art }

/**
 * The best picture there is for a slot. The last one stays until the next is ready, so nothing flashes or moves, and a
 * file that won't open becomes the drawn card.
 */
export function Picture({ slot, alt = '', className = '', style }: { slot: ArtSlot; alt?: string; className?: string; style?: CSSProperties }) {
  const { art: resolver, files } = useNext()
  const key = artKey(slot)
  const [shown, setShown] = useState<Shown[]>([])
  const live = useRef(true)
  useEffect(() => { live.current = true; return () => { live.current = false } }, [])
  useEffect(() => {
    let now = true
    const put = (art: Art, url: string) => { if (now && live.current) setShown((old) => (old.at(-1)?.url === url ? old : [...old.slice(-1), { key, url, art }])) }
    const card = () => { const art = placeholder(slot); put(art, art.url) }
    const art = resolver.resolve(slot)
    if (!art.signed) put(art, art.url)
    else void files.picture(art.url).then(async (url) => {
      const image = new Image()
      image.src = url
      await image.decode?.().catch(() => undefined)
      put(art, url)
    }).catch(card)
    return () => { now = false }
    // The key is the slot.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, resolver, files])
  const top = shown.at(-1)
  return (
    <span className={`ue-picture ${className}`} style={style} {...(alt ? { role: 'img', 'aria-label': alt } : { 'aria-hidden': true })}>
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
  const { art, files } = useNext()
  const key = slots.map(artKey).join('|')
  useEffect(() => {
    for (const slot of slots) { const a = art.resolve(slot); if (a.signed) void files.picture(a.url).catch(() => undefined) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, art, files])
}
