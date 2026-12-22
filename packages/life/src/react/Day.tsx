import type { HeroineId } from '@luismlorenzana/uma-engine'
import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { areaOf, bondOf, CALENDARS, dateOf, freeTonight, happenings, knowsHer, lightsOf, moodOf, newFace, openAreas, PARTS, readingOf, skyOf, today, TUNINGS, weatherOn, whereIs, whoIsAt, type Thread } from '../index.js'
import { Face } from './bits.js'
import { say, type Life } from './life.js'
import { useMoments } from './sound.js'
import { spotX, Street } from './Street.js'
import { Visit } from './Visit.js'

const DOT: Record<Thread['kind'], string> = { road: 'way', plan: 'said', festival: 'now', birthday: 'now', 'talk-about': 'now', asks: 'way', off: 'now', mood: 'now', new: 'new' }

export function Day({ it, onTurn }: { it: Life; onTurn: () => void }) {
  const { game, words, name, act, go, trouble } = it, state = it.state!, moment = useMoments()
  const sky = useMemo(() => skyOf(state, game), [state.seed, state.cast, state.bonds, game]) // eslint-disable-line react-hooks/exhaustive-deps -- only what the world is made of
  const list = useMemo(() => today(state, game), [state, game])
  const areas = openAreas(state, game)
  const where = (id: HeroineId) => whereIs(sky, id, state.day, state.part)
  const [area, setArea] = useState(() => state.at ?? (list.flatMap((t) => ('heroine' in t ? [where(t.heroine).area] : []))[0] ?? areas[0]!.area.id))
  const [calling, setCalling] = useState<HeroineId>()
  useEffect(() => { if (state.at) setArea(state.at) }, [state.at])
  const first = state.day === 1 && !Object.values(state.bonds).some((b) => b.tier)
  useEffect(() => { if (state.part === 'first' && !state.visited.length) moment('morning') }, [state.day]) // eslint-disable-line react-hooks/exhaustive-deps -- once a morning
  if (calling) return <Visit it={it} her={calling} onDone={() => setCalling(undefined)} />

  const place = areaOf(game, area) ?? areas[0]!.area, wanted = newFace(state, game)?.heroine
  // A few faces, never a crowd: everyone you know here, and the one you're looking for.
  const here = whoIsAt(state, game, place.id).filter((w) => w.met || w.heroine === wanted).slice(0, 7)
  const others = whoIsAt(state, game, place.id).filter((w) => !w.met && w.heroine !== wanted).length
  const at = dateOf(game, state.day), { seasons, weekdays, parts } = CALENDARS[game], news = first ? [] : happenings(sky, state.day, 1)
  const tonight = state.plans.find((p) => p.day === state.day), free = freeTonight(state, game).length
  const visit = (id: HeroineId) => { moment('visit-open'); setCalling(id) }
  const follow = (t: Thread) => {
    if (t.kind === 'festival' || t.kind === 'plan') return
    const w = where(t.heroine)
    if (state.visited.includes(t.heroine) || !state.visitsLeft) return
    if (w.area !== area) { if (areas.find((a) => a.area.id === w.area)?.open) { moment('visit-open'); setArea(w.area) } } else visit(t.heroine)
  }
  const stacked = new Map<string, number>()
  return (
    <section className="ul-day" data-part={state.part}>
      <Street area={place} part={state.part} weather={weatherOn(sky, state.day)} seed={state.seed} />
      <header className="ul-ribbon"><b>{first ? words.firstMorning : `${weekdays[at.weekday]} · ${seasons[at.season]} ${at.day}`}</b><span>{first ? `${seasons[at.season]} ${at.day}` : words.weather[weatherOn(sky, state.day)]}</span></header>

      <div className="ul-paper ul-today">
        <h2>{state.part === 'first' ? words.morning : parts[state.part]}</h2>
        <ul>{list.map((t) => {
          const her = 'heroine' in t ? t.heroine : undefined, w = her && where(her), gone = !!her && t.kind !== 'plan' && state.visited.includes(her)
          return (
            <li key={`${t.kind}${her ?? ''}`}><button type="button" onClick={() => follow(t)} disabled={gone || t.kind === 'festival' || t.kind === 'plan'} data-gone={gone || undefined}>
              <i className="ul-dot" data-of={DOT[t.kind]} />
              <span>{told(t, it)}{w && !gone && w.area !== area && <small> · {areaOf(game, w.area)?.name}</small>}</span>
            </button></li>
          )
        })}</ul>
        {news.map((h) => <p key={h.a} className="ul-news">{say(words.news[h.story]![h.stage]!, { a: name(h.a), b: name(h.b) })}</p>)}
      </div>

      <div className="ul-people">{here.map((w) => {
        const n = stacked.get(w.spot) ?? 0
        stacked.set(w.spot, n + 1)
        const seen = state.visited.includes(w.heroine), known = readingOf(state, w.heroine) !== 'tell'
        return (
          <button key={w.heroine} type="button" className="ul-person" disabled={seen || !state.visitsLeft} data-new={(!w.met && !knowsHer(state, w.heroine)) || undefined} data-wants={(!w.met && knowsHer(state, w.heroine)) || undefined} data-seen={seen || undefined}
            style={{ left: `${spotX(place, w.spot) * 100 + n * 5.4}%`, top: `${46 + (n % 2) * 9}%` } as CSSProperties} onClick={() => visit(w.heroine)}
            aria-label={knowsHer(state, w.heroine) ? `${name(w.heroine)}, ${place.spots.find((s) => s.id === w.spot)?.name}` : 'Someone new'}>
            {knowsHer(state, w.heroine) ? <Face id={w.heroine} mood={known ? moodOf(sky, w.heroine, state.day) : undefined} lit={lightsOf(bondOf(state, w.heroine).bar) === 4} size={3.1} label={name(w.heroine)} /> : <span className="ul-unknown">?</span>}
          </button>
        )
      })}</div>
      <div className="ul-signs" aria-hidden>{place.spots.map((s) => <span key={s.id} style={{ left: `${spotX(place, s.id) * 100}%` }}>{s.name}</span>)}</div>

      <nav className="ul-tram" aria-label="Where to go">
        <span>{parts[state.part]} in</span><i className="ul-line" />
        {areas.map(({ area: a, open }) => {
          const count = list.filter((t) => 'heroine' in t && !state.visited.includes(t.heroine) && where(t.heroine).area === a.id).length
          return <button key={a.id} type="button" aria-pressed={a.id === area} disabled={!open} onClick={() => { moment('play-tick'); setArea(a.id) }}><i>{count > 0 && open ? count : ''}</i>{a.name}</button>
        })}
      </nav>
      <div className="ul-corner">
        <span className="ul-visits" role="status" aria-label={`${state.visitsLeft} visits left`}>{Array.from({ length: TUNINGS[game].visits }, (_, i) => <i key={i} data-on={i < state.visitsLeft || undefined} />)}{others > 2 && !first ? `and ${others} more about` : ''}</span>
        {!first && <div className="ul-tools"><button type="button" onClick={() => go('life/calendar')}>Calendar</button><button type="button" onClick={() => go('life/book')}>Everyone</button><button type="button" onClick={() => go('journal')}>Journal</button></div>}
        {!first && <button type="button" className="ul-quiet" onClick={() => { act({ type: 'life/quiet-day' }) }}>{words.quietDay}</button>}
      </div>
      <button type="button" className="ul-ticket" data-ready={!state.visitsLeft || undefined} onClick={onTurn}>
        <span><small>{state.part === PARTS[0] ? `On to the ${parts.second.toLowerCase()}` : `On to the ${parts.evening.toLowerCase()}`}</small>
          <b>{tonight ? name(tonight.heroine) : words.nobody}</b><small>{tonight ? 'tonight' : free > 1 ? `${free} are free tonight` : 'tonight'}</small></span>
        {tonight && <Face id={tonight.heroine} size={2.5} lit />}
      </button>
      {trouble && <p className="ul-trouble" role="alert">{trouble}</p>}
    </section>
  )
}

function told(t: Thread, { words, name }: Life): string {
  const her = 'heroine' in t ? name(t.heroine) : ''
  switch (t.kind) {
    case 'festival': return say(words.threads.festival, { festival: t.festival.name })
    case 'birthday': return say(words.threads[t.late ? 'late-birthday' : 'birthday'], { her })
    case 'mood': return `${her}. ${words.tells[t.mood][0]}`
    case 'new': return t.first ? say(words.threads.first, { her }) : t.asked ? words.threads.asked : t.through ? say(words.threads['new-through'], { through: name(t.through) }) : words.threads.new
    default: return say(words.threads[t.kind], { her })
  }
}
