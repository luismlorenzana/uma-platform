import { useEffect, useRef, useState } from 'react'
import type { Settings } from './context.js'

const PER_SECOND: Record<Settings['text'], number> = { slow: 28, normal: 52, fast: 110, whole: Infinity }
/** A line in runs: `*word*` leans on a word. A star on its own is a star. */
export function emphasis(line: string): { text: string; lean: boolean }[] {
  return line.split(/(\*[^\s*](?:[^*]*[^\s*])?\*)/).filter(Boolean).map((run) => (/^\*[^*]+\*$/.test(run) ? { text: run.slice(1, -1), lean: true } : { text: run, lean: false }))
}
export const unstarred = (line: string): string => emphasis(line).map((run) => run.text).join('')

/** Characters worth of pause after a mark, so a line breathes. */
const REST: Record<string, number> = { ',': 5, ';': 6, ':': 6, '.': 11, '!': 11, '?': 11, '…': 14, '—': 7 }

/** When each character shows, in characters of time. Pure, so the rhythm is tested. */
export function beatsOf(text: string): number[] {
  let at = 0
  const chars = [...text]
  return chars.map((c, i) => { const mine = at; at += 1 + (chars[i + 1] === ' ' ? REST[c] ?? 0 : 0); return mine })
}

/** Reveals a line at the player's speed. `finish` shows the rest at once. */
export function useTyping(line: string, id: string, speed: Settings['text'], still: boolean) {
  const whole = [...line].length
  const rate = still ? Infinity : PER_SECOND[speed]
  const [shown, setShown] = useState({ id, count: rate === Infinity ? whole : 0 })
  const count = shown.id === id ? Math.min(shown.count, whole) : rate === Infinity ? whole : 0
  const raf = useRef(0)
  useEffect(() => {
    if (rate === Infinity) { setShown({ id, count: whole }); return }
    const beats = beatsOf(line)
    const from = performance.now()
    const tick = (now: number) => {
      const passed = ((now - from) / 1000) * rate
      let n = beats.findIndex((b) => b > passed)
      if (n < 0) n = whole
      setShown((old) => (old.id === id && old.count === n ? old : { id, count: n }))
      if (n < whole) raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf.current)
  }, [id, line, rate, whole])
  return { count, done: count >= whole, finish: () => { cancelAnimationFrame(raf.current); setShown({ id, count: whole }) } }
}

/** How long Auto leaves a finished line up, in ms. */
export const autoWait = (line: string) => 800 + Math.min(4200, [...line].length * 34)
