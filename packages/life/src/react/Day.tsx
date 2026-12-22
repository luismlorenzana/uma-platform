import type { HeroineId } from '@luismlorenzana/uma-engine'
import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { areaOf, bondOf, CHANNEL, CALENDARS, dateOf, freeTonight, happenings, knowsHer, lightsOf, moodOf, newFace, openAreas, PARTS, placeOf, PORT, portOn, readingOf, SHIP, skyOf, today, TUNINGS, weatherOn, whoIsAt, nextWith, type Seen, type Sky, type Thread } from '../index.js'
import { Face, Said } from './bits.js'
import { ROOMS, Hull, Space, Wave } from './Ship.js'
import { say, type Life } from './life.js'
import { useMoments } from './sound.js'
import { spotX, Street } from './Street.js'
import { Crossroads } from './Quest.js'
import { deskNews, matterOn } from './Desk.js'
import { unread } from './Messages.js'
import { Visit } from './Visit.js'

const DOT: Record<Thread['kind'], string> = { road: 'way', plan: 'said', festival: 'now', birthday: 'now', 'talk-about': 'now', asks: 'way', off: 'now', mood: 'now', new: 'new' }

export function Day({ it, onTurn }: { it: Life; onTurn: () => void }) {
  const { game, words, name, act, go, trouble } = it, state = it.state!, moment = useMoments()
  const sky = useMemo(() => skyOf(state, game), [state.seed, state.cast, state.bonds, game]) // eslint-disable-line react-hooks/exhaustive-deps -- only what the world is made of
  // One town a day in Uma Quest, so once you're there the page is about who's in it.
  const list = useMemo(() => today(state, game).filter((t) => game !== 'quest' || !state.at || !('heroine' in t) || t.kind === 'plan' || placeOf(state, game, t.heroine).area === state.at), [state, game, sky])
  const areas = openAreas(state, game)
  const where = (id: HeroineId) => placeOf(state, game, id)
  const [area, setArea] = useState(() => state.at ?? (list.flatMap((t) => ('heroine' in t ? [where(t.heroine).area] : []))[0] ?? areas[0]!.area.id))
  const [calling, setCalling] = useState<HeroineId>(), [to, setTo] = useState<string>()
  useEffect(() => { if (state.at) setArea(state.at) }, [state.at])
  const first = state.day === 1 && !Object.values(state.bonds).some((b) => b.tier)
  useEffect(() => { if (state.part === 'first' && !state.visited.length) moment('morning') }, [state.day]) // eslint-disable-line react-hooks/exhaustive-deps -- once a morning
  if (calling) return <Visit it={it} her={calling} to={to} onDone={() => { setCalling(undefined); setTo(undefined) }} />

  const place = areaOf(game, area) ?? areas[0]!.area, wanted = newFace(state, game)?.heroine
  // A few faces, never a crowd: everyone you know here, and the one you're looking for.
  const here = whoIsAt(state, game, place.id).filter((w) => w.met || w.heroine === wanted).slice(0, 7)
  const others = whoIsAt(state, game, place.id).filter((w) => !w.met && w.heroine !== wanted).length
  const aboard = (id: HeroineId) => game !== 'cyberpunk' || !!bondOf(state, id).aboard
  const at = dateOf(game, state.day), { seasons, weekdays, parts } = CALENDARS[game], news = first ? [] : happenings(sky, state.day, 1, it.news.length).filter((h) => aboard(h.a) && aboard(h.b))
  const after = parts[state.part === PARTS[0] ? 'second' : 'evening'], onward = game === 'quest' ? `On to ${after}` : `On to the ${after.toLowerCase()}`
  const mail = unread(it), matter = matterOn(it), street = deskNews(it), port = portOn(game, state.day)
  // Four long threads fill the page by themselves. The street's news can wait for a quieter day.
  const roomy = list.reduce((n, t) => n + Math.max(24, told(t, it).length), 0) < 150
  const tonight = state.plans.find((p) => p.day === state.day), free = freeTonight(state, game).length
  const visit = (id: HeroineId) => { moment('visit-open'); setCalling(id) }
  const follow = (t: Thread) => {
    if (t.kind === 'festival' || t.kind === 'plan') return
    const w = where(t.heroine)
    if (state.visited.includes(t.heroine) || !state.visitsLeft) return
    if (w.area !== area && game !== 'cyberpunk') { if (areas.find((a) => a.area.id === w.area)?.open) { moment('visit-open'); setArea(w.area) } } else visit(t.heroine)
  }
  // Uma Quest hasn't gone anywhere yet today: the crossroads comes first.
  const setting = !!words.road && !state.at, beside = state.beside
  const stacked = new Map<string, number>(), person = (w: Seen, size: number) => <Person key={w.heroine} it={it} sky={sky} w={w} size={size} calls={list.some((t) => 'heroine' in t && t.heroine === w.heroine && (t.kind === 'road' || t.kind === 'birthday' || t.kind === 'new'))} onVisit={visit} />
  return (
    <section className="ul-day" data-part={state.part} data-setting={setting || undefined}>
      {setting ? <Crossroads it={it} sky={sky} list={list} wanted={wanted} tell={(t) => told(t, it)} onWalk={(her, town) => { setTo(town); setCalling(her) }} onMeet={setCalling} /> : game === 'cyberpunk' ? <Aboard it={it} wanted={wanted} person={person} /> : <Street area={place} part={state.part} weather={weatherOn(sky, state.day)} seed={state.seed} game={game} />}
      <header className="ul-ribbon"><b>{first ? words.firstMorning : `${weekdays[at.weekday]} · ${seasons[at.season]} ${at.day}`}</b>{(first || !setting) && <span>{first ? `${seasons[at.season]} ${at.day}` : words.weather[weatherOn(sky, state.day)]}</span>}</header>

      {!setting && <div className="ul-paper ul-today">
        <h2>{state.part === 'first' ? words.morning : parts[state.part]}</h2>
        <ul>{list.map((t) => {
          const her = 'heroine' in t ? t.heroine : undefined, w = her && where(her), gone = !!her && t.kind !== 'plan' && state.visited.includes(her)
          return (
            <li key={`${t.kind}${her ?? ''}`}><button type="button" onClick={() => follow(t)} disabled={gone || t.kind === 'festival' || t.kind === 'plan'} data-gone={gone || undefined}>
              <i className="ul-dot" data-of={DOT[t.kind]} />
              <span>{told(t, it)}{w && !gone && w.area !== area && game === 'farm' && <small> · {areaOf(game, w.area)?.name}</small>}</span>
            </button></li>
          )
        })}</ul>
        {street && roomy && <p className="ul-news"><Said>{street}</Said></p>}
        {port && words.ashore && Object.values(state.bonds).some((b) => b.aboard) && <p className="ul-news">{say(words.ashore.line, { port })}</p>}
        {!street && roomy && news.map((h) => <p key={h.a} className="ul-news">{it.news[h.story]!.title && <b>{it.news[h.story]!.title}. </b>}<Said>{say(it.news[h.story]!.days[h.stage]!, { a: name(h.a), b: name(h.b) })}</Said></p>)}
      </div>}

      {beside && !setting && <p className="ul-with"><Face id={beside} size={2.1} />{say(words.road!.here, { her: name(beside) })}</p>}
      {game !== 'cyberpunk' && !setting && <><div className="ul-people">{here.map((w) => {
        const n = stacked.get(w.spot) ?? 0
        stacked.set(w.spot, n + 1)
        return <span key={w.heroine} className="ul-stand" data-left={spotX(place, w.spot) < 0.5 || undefined} style={{ left: `${spotX(place, w.spot) * 100 + n * 6.6}%`, top: `${47 - (n % 2) * 8}%` } as CSSProperties}>{person(w, 3.1)}</span>
      })}</div>
      <div className="ul-signs" aria-hidden>{place.spots.map((s) => <span key={s.id} style={{ left: `${spotX(place, s.id) * 100}%` }}>{s.name}</span>)}</div>

      {!words.road && <nav className="ul-tram" aria-label="Where to go">
        <span>{parts[state.part]} in</span><i className="ul-line" />
        {areas.map(({ area: a, open }) => {
          const count = list.filter((t) => 'heroine' in t && !state.visited.includes(t.heroine) && where(t.heroine).area === a.id).length
          return <button key={a.id} type="button" aria-pressed={a.id === area} disabled={!open} onClick={() => { moment('play-tick'); setArea(a.id) }}><i>{count > 0 && open ? count : ''}</i>{a.name}</button>
        })}
      </nav>}</>}
      <div className="ul-corner">
        <span className="ul-visits" role="status" aria-label={`${state.visitsLeft} visits left`}>{Array.from({ length: TUNINGS[game].visits }, (_, i) => <i key={i} data-on={i < state.visitsLeft || undefined} />)}{others > 2 && !first && game === 'farm' ? `and ${others} more about` : ''}</span>
        {!first && <div className="ul-tools"><button type="button" onClick={() => go('life/calendar')}>{{ farm: 'Calendar', quest: 'Crownwheel', cyberpunk: 'Watch bill' }[game]}</button><button type="button" onClick={() => go('life/book')}>Everyone</button><button type="button" onClick={() => { act({ type: 'life/read' }); go('life/messages') }}>{words.mail.title}{mail > 0 && <i>{mail}</i>}</button>
          {matter !== undefined && <button type="button" onClick={() => { moment('play-tick'); go('life/desk') }}>Desk{state.desk?.day !== state.day && <i>1</i>}</button>}</div>}
        {!first && <button type="button" className="ul-quiet" onClick={() => { act({ type: 'life/quiet-day' }) }}>{words.quietDay}</button>}
      </div>
      {!setting && <button type="button" className="ul-ticket" data-ready={!state.visitsLeft || undefined} onClick={onTurn}>
        <span><small>{onward}</small>
          <b>{tonight ? name(tonight.heroine) : words.nobody}</b><small>{tonight ? 'tonight' : free > 1 ? `${free} are free tonight` : 'tonight'}</small></span>
        {tonight && <Face id={tonight.heroine} size={2.5} lit />}
      </button>}
      {trouble && <p className="ul-trouble" role="alert">{trouble}</p>}
    </section>
  )
}

/** Someone about, wherever this game puts her: her face if you know it. */
function Person({ it, sky, w, size, calls, onVisit }: { it: Life; sky: Sky; w: Seen; size: number; /** She's one of today's reasons to come. */ calls: boolean; onVisit: (id: HeroineId) => void }) {
  const { game, name } = it, state = it.state!, knows = knowsHer(state, w.heroine), seen = state.visited.includes(w.heroine)
  return (
    <button type="button" className="ul-person" disabled={seen || !state.visitsLeft} data-new={(!w.met && !knows) || undefined} data-wants={(!w.met && knows) || undefined} data-seen={seen || undefined} data-hail={calls && !seen && state.visitsLeft > 0 ? it.wordsFor(w.heroine).acts[knows ? 'there' : 'new'] : undefined} onClick={() => onVisit(w.heroine)}
      aria-label={knows ? `${name(w.heroine)}, ${areaOf(game, w.area)?.spots.find((s) => s.id === w.spot)?.name}` : 'Someone new'}>
      {knows ? <Face id={w.heroine} mood={w.met && readingOf(state, w.heroine) !== 'tell' ? moodOf(sky, w.heroine, state.day) : undefined} lit={lightsOf(bondOf(state, w.heroine).bar) === 4} size={size} label={name(w.heroine)} /> : <span className="ul-unknown">?</span>}
    </button>
  )
}

/** Uma Cyberpunk's day: your ship cut open, and the channel under it. Every woman who boards lights a room (LF29). */
function Aboard({ it, wanted, person }: { it: Life; wanted: HeroineId | undefined; person: (w: Seen, size: number) => ReactNode }) {
  const { game, air } = it, state = it.state!, crew = whoIsAt(state, game, SHIP), line = whoIsAt(state, game, CHANNEL), all = line.filter((w) => w.met), calls = [...all.slice(0, 4), ...line.filter((w) => !w.met && w.heroine === wanted)]
  // On a port day the hangar's open, and whoever's off watch is out of it.
  const port = state.part === PARTS[1] && crew.length + Object.values(state.bonds).filter((b) => b.aboard).length > 0 ? portOn(game, state.day) : undefined, out = port ? whoIsAt(state, game, PORT) : []
  const known = (w: Seen) => w.met || w.heroine === wanted, lit = new Set(crew.map((w) => w.spot))
  return (
    <>
      <Space night={state.part === 'evening'} />
      <Hull lit={lit}>{ROOMS.map((room) => {
        const shore = room.id === 'hangar' && !!port, inside = shore ? out : crew.filter((w) => w.spot === room.id), faces = inside.filter(known).slice(0, room.w > 24 ? 3 : 2), more = inside.length - faces.length
        return room.name && <div key={room.id} className="ul-room" data-shore={shore || undefined} data-lit={shore || lit.has(room.id) || room.id === 'bridge' || undefined} style={{ left: `${room.x}%`, top: `${room.y}%`, width: `${room.w}%`, height: `${room.h}%` }}><small>{shore ? port : room.name}{more > 0 && ` +${more}`}</small>{faces.map((w) => person(w, 2.15))}</div>
      })}{!crew.length && <p className="ul-alone">{air.you?.[0]}</p>}</Hull>
      {calls.length > 0 && <div className="ul-calls"><Wave live={!!wanted && calls.some((w) => w.heroine === wanted)} /><small>{areaOf(game, CHANNEL)!.name}</small>{calls.map((w) => person(w, 2.6))}{all.length > 4 && <small>+{all.length - 4}</small>}</div>}
    </>
  )
}

function told(t: Thread, it: Life): string {
  const { tell, name, state, game } = it, words = 'heroine' in t && t.kind !== 'new' ? it.wordsFor(t.heroine) : it.words
  const her = 'heroine' in t ? name(t.heroine) : ''
  switch (t.kind) {
    case 'festival': return say(words.threads.festival, { festival: t.festival.name })
    case 'birthday': return say(words.threads[t.late ? 'late-birthday' : 'birthday'], { her })
    case 'mood': return `${her}. ${tell(t.heroine, t.mood).see[0].replaceAll('*', '')}`
    case 'new': return t.first ? say(words.threads.first, { her }) : t.asked ? words.threads.asked : t.through ? say(words.threads['new-through'], { through: name(t.through) }) : (bondOf(state!, t.heroine).aboard && words.threads['new-aboard']) || words.threads.new
    case 'road': return say((nextWith(state!, game, t.heroine)?.step === 'friend-2' && words.threads.aboard) || words.threads.road, { her })
    default: return say(words.threads[t.kind], { her })
  }
}
