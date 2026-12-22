import type { HeroineId, Mood } from '@luismlorenzana/uma-engine'
import { Picture } from '@luismlorenzana/uma-engine/react'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { lightsOf, type DayMood } from '../index.js'

/** The faces the art already has, for the six ways a day can go. */
export const FACES: Record<DayMood, Mood> = { sunny: 'happy', 'fired-up': 'determined', 'worn-out': 'sleepy', elsewhere: 'thinking', restless: 'pouting', soft: 'tender' }

export function Face({ id, mood, lit, faint, size = 3, label, className = '' }: { id: HeroineId; mood?: DayMood | undefined; lit?: boolean | undefined; faint?: boolean; size?: number; label?: ReactNode; className?: string }) {
  return (
    <span className={`ul-face ${className}`} data-lit={lit || undefined} data-faint={faint || undefined} style={{ '--s': `${size}em` } as CSSProperties}>
      <Picture slot={{ kind: 'expression', subject: id, ...(mood && { mood: FACES[mood] }) }} />
      {label && <b>{label}</b>}
    </span>
  )
}

/** Her four lights. When the bar grows, each new one catches in turn. */
export function Lights({ bar, from, name, onLight }: { bar: number; from?: number; name: string; onLight?: (n: 1 | 2 | 3 | 4) => void }) {
  const now = lightsOf(bar), start = from === undefined ? now : lightsOf(from)
  const [shown, setShown] = useState(start)
  const heard = useRef(onLight)
  heard.current = onLight
  useEffect(() => {
    if (shown === now) return
    if (now < shown) { setShown(now); return }
    const timer = setTimeout(() => { const n = (shown + 1) as 1 | 2 | 3 | 4; setShown(n); heard.current?.(n) }, shown === start ? 380 : 300)
    return () => clearTimeout(timer)
  }, [shown, now, start])
  return <span className="ul-lights" role="img" aria-label={`${name}: ${now} of 4 lights`}>{[1, 2, 3, 4].map((i) => <i key={i} data-on={i <= shown || undefined} data-new={(i <= shown && i > start) || undefined} />)}</span>
}

/** How long until her next scene: a bead for each time together. */
export const Beads = ({ done, of }: { done: number; of: number }) => (
  <span className="ul-beads" role="img" aria-label={`${done} of ${of}`}>{Array.from({ length: of }, (_, i) => <i key={i} data-on={i < done || undefined} style={{ '--n': i } as CSSProperties} />)}</span>
)

/** `*word*` is stressed, as the writers mark it. */
export const Said = ({ children }: { children: string }) => <>{children.split(/\*([^*]+)\*/).map((part, i) => (i % 2 ? <em key={i}>{part}</em> : part))}</>
