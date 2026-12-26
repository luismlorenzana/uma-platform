import { useEffect, useRef } from 'react'
import { calendarOf, dateOf } from '../index.js'
import type { Life } from './life.js'
import { Hull, ROOMS } from './Ship.js'
import { useMoments } from './sound.js'

/** The light strip runs the length of the ship, and the rooms change behind it. */
function Ship({ crew }: { crew: number }) {
  const lit = new Set(crew ? ROOMS.slice(0, 2 + crew).map((r) => r.id) : [])
  return <><span className="ul-turning"><Hull far lit={new Set()} /></span><span className="ul-turning" data-after><Hull far lit={lit} /></span></>
}

/** The day turns over: the lantern dims, the bell goes, and the shutters open on the next (1.5 s, or a tap). */
export function Turn({ it, to, onHalf, onDone }: { it: Life; to: 'day' | 'evening'; onHalf: () => void; onDone: () => void }) {
  const { game, state, settings } = it, moment = useMoments(), half = useRef(false), day = useRef(state!.day + (to === 'day' ? 1 : 0))
  const go = useRef({ onHalf, onDone })
  go.current = { onHalf, onDone }
  const flip = () => { if (!half.current) { half.current = true; go.current.onHalf() } }
  useEffect(() => {
    moment('day-turn')
    const long = settings.still ? 700 : to === 'day' ? 1900 : 1300
    const a = setTimeout(flip, long * 0.45), b = setTimeout(() => { flip(); go.current.onDone() }, long)
    return () => { clearTimeout(a); clearTimeout(b) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- once, as it opens
  const at = dateOf(game, day.current), { seasons, weekdays, parts } = calendarOf(game)
  return (
    <button type="button" className="ul-turn" data-to={to} autoFocus onClick={() => { flip(); onDone() }} aria-label="Go on">
      {game === 'cyberpunk' && <Ship crew={Object.values(state!.bonds).filter((b) => b.aboard).length} />}<i className="ul-dark" /><i className="ul-lantern" /><span><small>{to === 'day' ? weekdays[at.weekday] : seasons[at.season]}</small><b>{to === 'day' ? `${seasons[at.season]} ${at.day}` : parts.evening}</b></span>
    </button>
  )
}
