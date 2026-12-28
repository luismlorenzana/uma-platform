import type { HeroineId } from '@luismlorenzana/uma-engine'
import { useMemo, useState, type CSSProperties } from 'react'
import { birthdayOf, bondOf, calendarOf, calendarYearLabel, dateOf, DAYS_A_SEASON, eveningWith, festivalOn, hasTier, isOff, nextWith, skyOf, TUNINGS, weatherOn } from '../index.js'
import { Face } from './bits.js'
import { say, type Life } from './life.js'
import { useMoments } from './sound.js'

const at = (r: number, a: number): string => `${(100 + r * Math.sin((a * Math.PI) / 180)).toFixed(2)} ${(100 - r * Math.cos((a * Math.PI) / 180)).toFixed(2)}`
const RIM = Array.from({ length: DAYS_A_SEASON }, (_, i) => { const a = i * 12 - 5.7, b = a + 11.4; return `M${at(64, a)}L${at(94, a)}A94 94 0 0 1 ${at(94, b)}L${at(64, b)}A64 64 0 0 0 ${at(64, a)}Z` })

/** The Crownwheel: turn it to a day, and promise that day to somebody. */
export function Wheel({ it, changedOn }: { it: Life; changedOn?: number | undefined }) {
  const { game, name, act, go, words, trouble } = it, state = it.state!, moment = useMoments(), sky = useMemo(() => skyOf(state, game), [state, game])
  const { seasons, weekdays, rest } = calendarOf(game), [day, setDay] = useState(state.day), d = dateOf(game, day), start = day - d.day + 1, away = day - state.day
  const turn = (by: number) => { const next = Math.max(state.day, day + by); if (next !== day) { moment('play-tick'); setDay(next) } }
  const people = Object.keys(state.bonds).filter((id) => bondOf(state, id).tier && state.cast[id]).sort((a, b) => bondOf(state, b).steps - bondOf(state, a).steps || (a < b ? -1 : 1))
  const birthday = (n: number) => people.find((id) => { const on = dateOf(game, n), b = birthdayOf(game, id); return hasTier(bondOf(state, id).tier, 'friend') && b.season === on.season && b.day === on.day })
  const booked = (n: number) => state.plans.find((p) => p.day === n), plan = booked(day), party = festivalOn(game, day, state.days), cake = birthday(day), may = away >= 0 && away <= TUNINGS[game].bookAhead && !(away === 0 && state.evening)
  // Somebody whose scene is about ready: likely, not promised.
  const likely = people.find((id) => { const next = nextWith(state, game, id); return next && !next.waits && next.of - next.done === away && away > 0 })
  const free = people.filter((id) => isOff(sky, id, day)).slice(0, 3), spin = -(d.day - 1) * 12
  const marks = Array.from({ length: DAYS_A_SEASON }, (_, i) => ({ i, who: booked(start + i)?.heroine ?? birthday(start + i), party: festivalOn(game, start + i, state.days) })).filter((m) => m.who || m.party)
  const promise = (id: HeroineId) => { if (act({ type: 'life/plan', plan: { day, heroine: id, as: eveningWith(state, id) } })) moment('plan-pin') }
  const rows: [string, string, HeroineId | undefined][] = [
    ...(party ? [[party.name, away ? 'Everybody’s going' : 'It’s today', undefined] as [string, string, undefined]] : []),
    ...(plan ? [[`${name(plan.heroine)}, that night`, { date: 'An evening, just the two of you', out: 'An evening out', supper: 'Supper' }[plan.as], plan.heroine] as [string, string, HeroineId]] : []),
    ...(cake ? [[`${name(cake)}’s birthday`, 'She won’t let anybody forget it', cake] as [string, string, HeroineId]] : []),
    ...(likely && !plan ? [[`Probably ${name(likely)}`, say('She’s nearly got {what}', { what: words.steps[nextWith(state, game, likely)!.step] }), likely] as [string, string, HeroineId]] : []),
  ]
  return (
    <section className="ul-week ul-wheel">
      <button type="button" className="ul-back" onClick={() => go('home')} aria-label="Back to the day">‹</button>
      <div className="ul-crownwheel" aria-hidden>
        <div style={{ transform: `rotate(${spin}deg)` }}>
          <svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="98" fill="#37101c" stroke="#e7c27a" strokeWidth="3" />{RIM.map((p, i) => <path key={i} d={p} data-rest={i % weekdays.length === (((rest ?? -1) - (dateOf(game, start).weekday) + weekdays.length) % weekdays.length) || undefined} data-past={start + i < state.day || undefined} data-odd={Math.floor(i / 6) % 2 || undefined} />)}
            {RIM.map((_, i) => { const [x, y] = at(87, i * 12).split(' '); return <text key={i} x={x} y={y} transform={`rotate(${i * 12} ${x} ${y})`}>{i + 1}</text> })}</svg>
          {marks.map((m) => <span key={m.i} className="ul-mark" style={{ '--a': `${m.i * 12}deg`, '--b': `${-(m.i * 12 + spin)}deg` } as CSSProperties}>{m.who ? <Face id={m.who} size={1.45} /> : <i className="ul-crown" />}</span>)}
        </div>
        <i className="ul-pointer" />
      </div>
      <div className="ul-hub"><small>{seasons[d.season]}</small><b>{d.day}</b><span>{weekdays[d.weekday]}{d.weekday === rest ? ' day' : ' day of the week'}</span></div>
      <button type="button" className="ul-turner" data-back onClick={() => turn(-1)} disabled={day === state.day} aria-label="A day back">‹</button><button type="button" className="ul-turner" onClick={() => turn(1)} aria-label="A day on">›</button>

      <div className="ul-leaf">
        <h2>{away === 0 ? 'Today' : away === 1 ? 'Tomorrow' : `In ${away} days`}<small>{seasons[d.season]} {d.day} · {calendarYearLabel(game, day, changedOn)}{away < 3 && ` · ${words.weather[weatherOn(sky, day)]}`}</small></h2>
        <ul>{rows.map(([title, line, who]) => <li key={title}>{who ? <Face id={who} size={2.5} /> : <i className="ul-crown" />}<span><b>{title}</b>{line}</span></li>)}{!rows.length && <li><span>{d.weekday === rest ? 'Nobody works. Everybody’s somewhere.' : 'An ordinary day, which is to say that somebody’s got a plan.'}</span></li>}</ul>
        {free.length > 0 && <p>{free.map(name).join(', ')}: nothing to do all day</p>}
      </div>
      <footer className="ul-tray"><p>{!may ? 'That’s too far off to promise' : plan ? 'Changed your mind?' : people.length ? 'Promise it to' : 'You don’t know anybody yet'}</p>
        <div>{may && people.slice(0, 7).map((id) => <button key={id} type="button" aria-pressed={plan?.heroine === id} onClick={() => { if (plan?.heroine === id) { moment('play-tick'); act({ type: 'life/unplan', day }) } else promise(id) }}><Face id={id} size={2.6} label={name(id)} lit={plan?.heroine === id} /></button>)}</div></footer>
      {trouble && <p className="ul-trouble" role="alert">{trouble}</p>}
    </section>
  )
}
