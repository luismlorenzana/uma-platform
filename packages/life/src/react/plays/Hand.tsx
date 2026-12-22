import type { HeroineId } from '@luismlorenzana/uma-engine'
import { Picture } from '@luismlorenzana/uma-engine/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Life } from '../life.js'
import { useMoments } from '../sound.js'

const SAYS = ['“Ready? When it comes round.”', '“And again. You’re quite good at this.”', '“Last one. Don’t look at me, look at *it*.”'.replaceAll('*', ''), '“There! See? I’d still be here at midnight.”']

/** Ten seconds of her actual work: be there when she needs you. Late or early, she waits, and it still gets done. */
export function Hand({ it, her, back, onDone, onLeave }: { it: Life; her: HeroineId; back: ReactNode; onDone: () => void; onLeave: () => void }) {
  const { name, settings } = it, moment = useMoments()
  const [n, setN] = useState(0), [good, setGood] = useState<boolean>(), ring = useRef<HTMLElement>(null)
  const over = n >= 3
  useEffect(() => { if (!over) return; moment('visit-lands'); const timer = setTimeout(onDone, 1100); return () => clearTimeout(timer) }, [over]) // eslint-disable-line react-hooks/exhaustive-deps -- once, at the end
  const press = () => {
    if (over) return
    const { width = 0 } = ring.current?.getBoundingClientRect() ?? {}, goal = ring.current?.parentElement?.getBoundingClientRect().width ?? 1
    const close = settings.still || Math.abs(width / goal - 0.5) < 0.17
    setGood(close); moment(close ? 'play-good' : 'play-tick')
    // Nothing here can be failed: an early hand only makes her laugh.
    setN(n + 1)
  }
  return (
    <section className="ul-visit ul-play">
      {back}<div className="ul-warm" aria-hidden />
      <Picture slot={{ kind: 'portrait', subject: her, mood: over ? 'laughing' : good === false ? 'surprised' : 'determined', look: 'workwear' }} className="ul-her" alt={name(her)} />
      <p className="ul-words">{good === false && !over ? '“Whoops! Near enough. Again.”' : SAYS[n]}</p>
      <button type="button" className="ul-ring" onClick={press} autoFocus disabled={over} aria-label="Now"><i className="ul-goal" />{!over && <i key={n} ref={ring} className="ul-closing" />}<b>{over ? '✓' : 'Now'}</b></button>
      <span className="ul-count">{[0, 1, 2].map((i) => <i key={i} data-on={i < n || undefined} />)}</span>
      <div className="ul-skips"><button type="button" onClick={onDone}>Watch it instead</button><button type="button" onClick={onLeave}>Back</button></div>
    </section>
  )
}
