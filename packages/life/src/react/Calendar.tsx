import type { HeroineId } from '@luismlorenzana/uma-engine'
import { useRef, useState, type PointerEvent } from 'react'
import { birthdayOf, bondOf, calendarOf, calendarYearLabel, dateOf, DAYS_A_SEASON, eveningWith, festivalOn, hasTier, isOff, nextFestival, nextWith, skyOf, TUNINGS, weatherOn } from '../index.js'
import type { Weather } from '../world.js'
import { Face } from './bits.js'
import type { Life } from './life.js'
import { useMoments } from './sound.js'

const SKIES: Record<Weather, string> = { fair: 'M12 7a5 5 0 1 0 0 10a5 5 0 0 0 0-10M12 1v3M12 20v3M1 12h3M20 12h3M4 4l2 2M18 18l2 2M20 4l-2 2M6 18l-2 2', heat: 'M12 5a7 7 0 1 0 0 14a7 7 0 0 0 0-14M12 0v2M12 22v2M0 12h2M22 12h2', rain: 'M6 13a4 4 0 0 1 1-8a6 6 0 0 1 11 2a3 3 0 0 1 0 6zM8 16l-2 5M13 16l-2 5M18 16l-2 5', wind: 'M2 9h13a3 3 0 1 0-3-3M2 14h17a3 3 0 1 1-3 3M2 19h8', snow: 'M12 2v20M3 7l18 10M21 7L3 17' }

/** The week on the kitchen wall. Drop a face on a day to plan it: never a form. */
export function Calendar({ it, changedOn }: { it: Life; changedOn?: number | undefined }) {
  const { game, name, act, go, trouble, words } = it, state = it.state!, moment = useMoments(), sky = skyOf(state, game)
  const { weekdays, seasons } = calendarOf(game), ahead = TUNINGS[game].bookAhead
  const [held, setHeld] = useState<HeroineId>(), [over, setOver] = useState<number>(), [ghost, setGhost] = useState<{ x: number; y: number }>(), [whole, setWhole] = useState(false)
  const box = useRef<HTMLDivElement>(null), moved = useRef(false)
  const people = Object.keys(state.bonds).filter((id) => bondOf(state, id).tier && state.cast[id]).sort((a, b) => bondOf(state, b).steps - bondOf(state, a).steps || (a < b ? -1 : 1))
  const plan = (day: number, id = held) => { if (id && act({ type: 'life/plan', plan: { day, heroine: id, as: eveningWith(state, id) } })) { moment('plan-pin'); setHeld(undefined) } }
  const dayAt = (x: number, y: number) => { const el = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-day]'); return el ? Number(el.dataset.day) : undefined }
  const drag = {
    onPointerMove: (e: PointerEvent) => { if (!held || !e.buttons) return; moved.current = true; const r = box.current!.getBoundingClientRect(); setGhost({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 }); setOver(dayAt(e.clientX, e.clientY)) },
    onPointerUp: (e: PointerEvent) => { if (held && moved.current) { const day = dayAt(e.clientX, e.clientY); if (day) plan(day); else setHeld(undefined) } moved.current = false; setGhost(undefined); setOver(undefined) },
  }
  // The watch bill also shows who's off duty.
  const crew = game === 'cyberpunk' && people.some((id) => bondOf(state, id).aboard)
  const { festival, inDays } = nextFestival(game, state.day, state.days), at = dateOf(game, state.day)
  const first = whole ? state.day - at.day + 1 : state.day, days = Array.from({ length: whole ? DAYS_A_SEASON : ahead }, (_, i) => first + i)
  return (
    <section className="ul-week" ref={box} data-whole={whole || undefined} {...drag}>
      <header><button type="button" className="ul-back" onClick={() => go('home')} aria-label="Back to the day">‹</button><h2>{game === 'cyberpunk' && 'Watch bill · '}{seasons[at.season]}{!whole && `, week ${Math.ceil(at.day / weekdays.length)}`}</h2>
        <p><span>{calendarYearLabel(game, state.day, changedOn)}</span><span>{inDays === 0 ? `${festival.name} is today` : `${festival.name} is ${inDays} day${inDays > 1 ? 's' : ''} off`}</span></p>
        <button type="button" className="ul-small" onClick={() => { moment('play-tick'); setWhole(!whole) }}>{whole ? 'This week' : 'The whole season'}</button></header>
      <div className="ul-notes">{days.map((day) => {
        const d = dateOf(game, day), booked = state.plans.find((p) => p.day === day), party = festivalOn(game, day, state.days), near = day - state.day, past = near < 0, may = near >= 0 && near <= ahead && !(near === 0 && state.evening)
        const cake = people.find((id) => hasTier(bondOf(state, id).tier, 'friend') && birthdayOf(game, id).season === d.season && birthdayOf(game, id).day === d.day)
        // Somebody whose scene is about ready, drawn faint: likely, not promised.
        const likely = near > 0 && near < 4 ? people.find((id, i) => i === near - 1 && (nextWith(state, game, id)?.of ?? 9) - (nextWith(state, game, id)?.done ?? 0) <= near) : undefined
        const free = held && !past && isOff(sky, held, day)
        return (
          <button key={day} type="button" data-day={may ? day : undefined} className="ul-note" data-now={near === 0 || undefined} data-past={past || undefined} data-over={over === day || undefined} data-free={free || undefined} data-party={party && true}
            onClick={() => { if (held && may) plan(day); else if (booked && !past) { moment('play-tick'); act({ type: 'life/unplan', day }) } }}
            aria-label={`${weekdays[d.weekday]} ${d.day}${booked ? `, ${name(booked.heroine)}` : ''}${party ? `, ${party.name}` : ''}`}>
            <span className="ul-date">{!whole && weekdays[d.weekday]!.slice(0, 3)}<b>{d.day}</b>{!whole && near < 3 && <svg viewBox="0 0 24 24" data-of={weatherOn(sky, day)}><path d={SKIES[weatherOn(sky, day)]} /></svg>}</span>
            <span className="ul-slot" data-pinned={(booked && true) || undefined}>{booked ? <Face id={booked.heroine} size={whole ? 1.7 : 2.9} lit={booked.as === 'date'} /> : cake ? <span className="ul-cake"><Face id={cake} size={whole ? 1.5 : 2.7} faint /></span> : likely && !whole ? <Face id={likely} size={2.7} faint /> : null}</span>
            {crew && !whole && <span className="ul-off" aria-hidden>{people.filter((id) => bondOf(state, id).aboard && isOff(sky, id, day)).slice(0, 3).map((id) => <Face key={id} id={id} size={1.35} />)}</span>}
            {!whole && <small>{party ? party.name : booked ? { date: words.evening.herTurn && 'A date', out: 'An evening out', supper: 'Supper' }[booked.as] : cake ? `${name(cake)}’s birthday` : likely ? `${name(likely)}, probably` : d.weekday === calendarOf(game).rest ? 'Nobody works' : ''}</small>}
            {whole && party && <i className="ul-flag" title={party.name} />}
          </button>
        )
      })}</div>
      <footer className="ul-tray"><p>{held ? `${name(held)}. Which day?` : people.length ? 'Drop a face on a day' : 'You don’t know anybody yet'}</p>
        <div>{people.slice(0, 9).map((id) => <button key={id} type="button" aria-pressed={held === id} onPointerDown={() => { setHeld(id); moved.current = false }} onClick={() => setHeld(id)}><Face id={id} size={2.9} label={name(id)} lit={held === id} /></button>)}</div></footer>
      {held && ghost && <span className="ul-ghost" style={{ left: `${ghost.x}%`, top: `${ghost.y}%` }}><Face id={held} size={3.4} lit /></span>}
      {trouble && <p className="ul-trouble" role="alert">{trouble}</p>}
    </section>
  )
}
