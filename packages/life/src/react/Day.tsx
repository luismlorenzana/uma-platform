import type { HeroineId } from '@luismlorenzana/uma-engine'
import { useFrame } from '@luismlorenzana/uma-engine/react'
import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { areaOf, bondOf, CHANNEL, calendarOf, dateOf, freeTonight, happenings, knowsHer, mayCallOn, lightsOf, moodOf, newFace, openAreas, PARTS, placeOf, PORT, portOn, readingOf, SHIP, skyOf, today, TUNINGS, weatherOn, whoIsAt, nextWith, type Seen, type Sky, type Thread } from '../index.js'
import { Face, Said } from './bits.js'
import { ROOMS, Hull, Space, Wave } from './Ship.js'
import { say, type Life } from './life.js'
import { useMoments } from './sound.js'
import { spotX, Street } from './Street.js'
import { Crossroads } from './Quest.js'
import { deskNews, matterOn } from './Desk.js'
import { unread } from './Messages.js'
import { Visit } from './Visit.js'
import { useDayPeople, Walk, type DayPlace } from './Walk.js'

const DOT: Record<Thread['kind'], string> = { road: 'way', plan: 'said', festival: 'now', birthday: 'now', 'talk-about': 'now', asks: 'way', off: 'now', mood: 'now', new: 'new' }

interface DayProps {
  it: Life
  onTurn: () => void
  /** The day can still go to the festival. */
  onFair?: (() => void) | undefined
  /** Whoever the address says you're calling on, and in Uma Quest the town the two of you are setting out for. */
  calling?: HeroineId | undefined
  to?: string | undefined
  /** The game's own place to walk, in place of the street, its people and its tram. */
  Place?: DayPlace | undefined
}
export function Day({ it, onTurn, onFair, calling, to, Place }: DayProps) {
  const { game, words, name, act, go, trouble } = it, state = it.state!, moment = useMoments()
  const sky = useMemo(() => skyOf(state, game), [state.seed, state.cast, state.bonds, game]) // eslint-disable-line react-hooks/exhaustive-deps -- only what the world is made of
  // One town a day in Uma Quest, so once you're there the page is about who's in it.
  const list = useMemo(() => today(state, game).filter((t) => game !== 'quest' || !state.at || !('heroine' in t) || t.kind === 'plan' || placeOf(state, game, t.heroine).area === state.at), [state, game, sky])
  const areas = openAreas(state, game)
  const where = (id: HeroineId) => placeOf(state, game, id)
  const [area, setArea] = useState(() => state.at ?? (list.flatMap((t) => ('heroine' in t ? [where(t.heroine).area] : []))[0] ?? areas[0]!.area.id))
  useEffect(() => { if (state.at) setArea(state.at) }, [state.at])
  const first = state.day === 1 && !Object.values(state.bonds).some((b) => b.tier)
  useEffect(() => { if (state.part === 'first' && !state.visited.length) moment('morning') }, [state.day]) // eslint-disable-line react-hooks/exhaustive-deps -- once a morning
  // Uma Quest hasn't gone anywhere yet today: the crossroads comes first.
  const setting = !!words.road && !state.at, call = calling && <Call key={calling} it={it} her={calling} to={to} />
  // On the ship, it's the ship you walk. Whoever's on the channel is only ever a voice.
  const walked = area === CHANNEL ? SHIP : area, people = useDayPeople(state, game, Place && walked)
  // The day's page is there on a fresh morning. A place needs the room, so it folds away as soon as you set off.
  const [page, setPage] = useState(() => state.part === 'first' && !state.visited.length)
  if (call && !Place) return call

  const place = areaOf(game, area) ?? areas[0]!.area, wanted = newFace(state, game)?.heroine
  // A few faces, never a crowd: the one you're looking for, and everyone you know here, two to a spot.
  const here = whoIsAt(state, game, place.id).filter((w) => w.met || w.heroine === wanted).sort((a, b) => Number(b.heroine === wanted) - Number(a.heroine === wanted))
    .filter((w, i, all) => all.slice(0, i).filter((x) => x.spot === w.spot).length < 2).slice(0, 7)
  const others = whoIsAt(state, game, place.id).filter((w) => !w.met && w.heroine !== wanted).length
  const aboard = (id: HeroineId) => game !== 'cyberpunk' || !!bondOf(state, id).aboard
  const at = dateOf(game, state.day), { seasons, weekdays, parts } = calendarOf(game), news = first ? [] : happenings(sky, state.day, 1, it.news.length).filter((h) => aboard(h.a) && aboard(h.b))
  const after = parts[state.part === PARTS[0] ? 'second' : 'evening'], onward = game === 'quest' ? `On to ${after}` : `On to the ${after.toLowerCase()}`
  const mail = unread(it), matter = matterOn(it), street = deskNews(it), port = portOn(game, state.day)
  // Four long threads fill the page by themselves. The street's news can wait for a quieter day.
  const roomy = list.reduce((n, t) => n + Math.max(24, told(t, it).length), 0) < 150
  const tonight = state.plans.find((p) => p.day === state.day), free = freeTonight(state, game).length
  const visit = (id: HeroineId, town?: string) => { moment('visit-open'); go(['life/visit', id, ...(town ? [town] : [])].join('/')) }
  const follow = (t: Thread) => {
    if (t.kind === 'festival') { onFair?.(); return }
    if (t.kind === 'plan') return
    const w = where(t.heroine)
    if (state.visited.includes(t.heroine) || !state.visitsLeft) return
    setPage(false)
    if (w.area !== area && game !== 'cyberpunk') { if (areas.find((a) => a.area.id === w.area)?.open) { moment('visit-open'); setArea(w.area) } } else visit(t.heroine)
  }
  const beside = state.beside
  const stacked = new Map<string, number>(), person = (w: Seen, size: number) => <Person key={w.heroine} it={it} sky={sky} w={w} size={size} onVisit={visit} />
  const inPlace = !!Place && !setting, date = <><b>{first ? words.firstMorning : `${weekdays[at.weekday]} · ${seasons[at.season]} ${at.day}`}</b>{(first || !setting) && <span>{first ? `${seasons[at.season]} ${at.day}` : words.weather[weatherOn(sky, state.day)]}</span>}</>
  /** What the day draws by itself: the street, who's on it, and the tram. */
  const own = game === 'cyberpunk' ? <Aboard it={it} wanted={wanted} person={person} /> : <>
    <Street area={place} part={state.part} weather={weatherOn(sky, state.day)} seed={state.seed} game={game} />
    <div className="ul-people">{here.map((w) => {
      const n = stacked.get(w.spot) ?? 0
      stacked.set(w.spot, n + 1)
      return <span key={w.heroine} className="ul-stand" style={{ left: `calc(${spotX(place, w.spot) * 100}% + ${n} * max(5.4cqw, 44px))`, top: `${46 + (n % 2) * 9}%` } as CSSProperties}>{person(w, 3.1)}</span>
    })}</div>
    <div className="ul-signs" aria-hidden>{place.spots.map((s) => <span key={s.id} style={{ left: `${spotX(place, s.id) * 100}%` }}>{it.placeName(s.id)}</span>)}</div>
    {!words.road && <nav className="ul-tram" aria-label="Where to go">
      <span>{parts[state.part]} in</span><i className="ul-line" />
      {areas.map(({ area: a, open }) => {
        const count = list.filter((t) => 'heroine' in t && !state.visited.includes(t.heroine) && where(t.heroine).area === a.id).length
        return <button key={a.id} type="button" aria-pressed={a.id === area} disabled={!open} onClick={() => { moment('play-tick'); setArea(a.id) }}><i>{count > 0 && open ? count : ''}</i>{it.placeName(a.id)}</button>
      })}
    </nav>}
  </>
  return (
    <section className="ul-day" data-part={state.part} data-setting={setting || undefined} data-walked={inPlace || undefined}>
      {setting ? !call && <Crossroads it={it} sky={sky} list={list} wanted={wanted} tell={(t) => told(t, it)} onWalk={visit} /> : !Place ? own : <Walk own={own}>
        <div className="ul-walk" onPointerDownCapture={() => { if (page) setPage(false) }}>
          <Place area={walked} people={people} busy={!!call} onVisit={visit} onArea={(id) => { if (areas.some((a) => a.open && a.area.id === id)) setArea(id) }} />
        </div>
        {game === 'cyberpunk' && !call && <Calls it={it} wanted={wanted} person={person} />}
      </Walk>}
      {/* Arrival swaps the picker for the place while the same visit stays open. */}
      {call}
      {!call && <>
      <header className="ul-ribbon">{inPlace ? <button type="button" aria-expanded={page} aria-label={`${weekdays[at.weekday]}, ${seasons[at.season]} ${at.day}. What’s on today`} onClick={() => { moment('play-tick'); setPage(!page) }}>{date}</button> : date}</header>

      {!setting && (page || !inPlace) && <div className="ul-paper ul-today">
        <h2>{state.part === 'first' ? words.morning : parts[state.part]}</h2>
        <ul>{list.map((t) => {
          const her = 'heroine' in t ? t.heroine : undefined, w = her && where(her), gone = !!her && t.kind !== 'plan' && state.visited.includes(her)
          return (
            <li key={`${t.kind}${her ?? ''}`}><button type="button" onClick={() => follow(t)} disabled={gone || (t.kind === 'festival' && !onFair) || t.kind === 'plan'} data-gone={gone || undefined}>
              <i className="ul-dot" data-of={DOT[t.kind]} />
              <span>{told(t, it)}{w && !gone && w.area !== area && game === 'farm' && <small> · {it.placeName(w.area)}</small>}</span>
            </button></li>
          )
        })}</ul>
        {street && roomy && <p className="ul-news"><Said>{street}</Said></p>}
        {port && words.ashore && Object.values(state.bonds).some((b) => b.aboard) && <p className="ul-news">{say(words.ashore.line, { port })}</p>}
        {!street && roomy && news.map((h) => <p key={h.a} className="ul-news">{it.news[h.story]!.title && <b>{it.news[h.story]!.title}. </b>}<Said>{say(it.news[h.story]!.days[h.stage]!, { a: name(h.a), b: name(h.b) })}</Said></p>)}
      </div>}

      {beside && !setting && <p className="ul-with"><Face id={beside} size={2.1} />{say(words.road!.here, { her: name(beside) })}</p>}
      <div className="ul-corner">
        <span className="ul-visits" role="status" aria-label={`${state.visitsLeft} visits left`}>{Array.from({ length: TUNINGS[game].visits }, (_, i) => <i key={i} data-on={i < state.visitsLeft || undefined} />)}{others > 2 && !first && game === 'farm' ? `and ${others} more about` : ''}</span>
        {!first && <div className="ul-tools"><button type="button" onClick={() => { act({ type: 'life/read' }); go('life/messages') }}>{words.mail.title}{mail > 0 && <i>{mail}</i>}</button>
          {matter !== undefined && <button type="button" onClick={() => { moment('play-tick'); go('life/desk') }}>Desk{state.desk?.day !== state.day && <i>1</i>}</button>}</div>}
        {!first && <button type="button" className="ul-quiet" onClick={() => { act({ type: 'life/quiet-day' }) }}>{words.quietDay}</button>}
      </div>
      {!setting && <button type="button" className="ul-ticket" data-ready={!state.visitsLeft || undefined} onClick={onTurn}>
        <span><small>{onward}</small>
          <b>{tonight ? name(tonight.heroine) : words.nobody}</b><small>{tonight ? 'tonight' : free > 1 ? `${free} are free tonight` : 'tonight'}</small></span>
        {tonight && <Face id={tonight.heroine} size={2.5} lit />}
      </button>}
      {trouble && <p className="ul-trouble" role="alert">{trouble}</p>}
      </>}
    </section>
  )
}

/** A visit has an address, `life/visit/<her>`, so a map or a message can open one too. One that can't be made goes back to the day. */
function Call({ it, her, to }: { it: Life; her: HeroineId; to?: string | undefined }) {
  const { state, game, go, back } = it
  // Asked as it opens: by the time it's over, she's been seen today.
  const [may] = useState(() => mayCallOn(state!, game, her, to))
  useEffect(() => { if (!may) go('home') }, []) // eslint-disable-line react-hooks/exhaustive-deps -- once, as it opens
  return may ? <Visit it={it} her={her} to={to} onLeave={back} onDone={to ? () => go('home') : back} /> : null
}

/** Someone about, wherever this game puts her: her face if you know it. */
function Person({ it, sky, w, size, onVisit }: { it: Life; sky: Sky; w: Seen; size: number; onVisit: (id: HeroineId) => void }) {
  const { game, name } = it, state = it.state!, knows = knowsHer(state, w.heroine), seen = state.visited.includes(w.heroine)
  return (
    <button type="button" className="ul-person" disabled={seen || !state.visitsLeft} data-new={(!w.met && !knows) || undefined} data-wants={(!w.met && knows) || undefined} data-seen={seen || undefined} onClick={() => onVisit(w.heroine)}
      aria-label={knows ? `${name(w.heroine)}, ${it.placeName(w.spot)}` : 'Someone new'}>
      {knows ? <Face id={w.heroine} mood={w.met && readingOf(state, w.heroine) !== 'tell' ? moodOf(sky, w.heroine, state.day) : undefined} lit={lightsOf(bondOf(state, w.heroine).bar) === 4} size={size} label={name(w.heroine)} /> : <span className="ul-unknown">?</span>}
    </button>
  )
}

interface Deck { it: Life; wanted: HeroineId | undefined; person: (w: Seen, size: number) => ReactNode }
/** Whoever's on the channel: a voice, and a light on the board. */
function Calls({ it, wanted, person }: Deck) {
  const line = whoIsAt(it.state!, it.game, CHANNEL), all = line.filter((w) => w.met), calls = [...all.slice(0, 4), ...line.filter((w) => !w.met && w.heroine === wanted)]
  return calls.length > 0 && <div className="ul-calls"><Wave live={!!wanted && calls.some((w) => w.heroine === wanted)} /><small>{it.placeName(CHANNEL)}</small>{calls.map((w) => person(w, 2.6))}{all.length > 4 && <small>+{all.length - 4}</small>}</div>
}
/** Uma Cyberpunk's day: your ship cut open, and the channel under it. Every woman who boards lights a room. */
function Aboard({ it, wanted, person }: Deck) {
  const { game, air } = it, state = it.state!, crew = whoIsAt(state, game, SHIP)
  // A room on the smallest phones has room for one fewer. Whoever isn't drawn is still counted, and still on the list.
  const small = useFrame().width < 760
  // On a port day the hangar's open, and whoever's off watch is out of it.
  const port = state.part === PARTS[1] && crew.length + Object.values(state.bonds).filter((b) => b.aboard).length > 0 ? portOn(game, state.day) : undefined, out = port ? whoIsAt(state, game, PORT) : []
  const known = (w: Seen) => w.met || w.heroine === wanted, lit = new Set(crew.map((w) => w.spot))
  return (
    <>
      <Space night={state.part === 'evening'} />
      <Hull lit={lit}>{ROOMS.map((room) => {
        const shore = room.id === 'hangar' && !!port, inside = shore ? out : crew.filter((w) => w.spot === room.id), faces = inside.filter(known).slice(0, (room.w > 24 ? 3 : 2) - (small ? 1 : 0)), more = inside.length - faces.length
        return room.open && <div key={room.id} className="ul-room" data-shore={shore || undefined} data-lit={shore || lit.has(room.id) || room.id === 'bridge' || undefined} style={{ left: `${room.x}%`, top: `${room.y}%`, width: `${room.w}%`, height: `${room.h}%` }}><small><span>{shore ? port : it.placeName(room.id)}</span>{more > 0 && <b>+{more}</b>}</small>{faces.map((w) => person(w, 2.15))}</div>
      })}{!crew.length && <p className="ul-alone">{air.you?.[0]}</p>}</Hull>
      <Calls it={it} wanted={wanted} person={person} />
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
