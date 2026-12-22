import type { HeroineId } from '@luismlorenzana/uma-engine'
import { Picture } from '@luismlorenzana/uma-engine/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { areaOf, bondOf, datesWith, festivalOn, freeTonight, herTurn, mayTake, newFace, skyOf, tieOf, TUNINGS, weatherOn, type EveningKind } from '../index.js'
import { Face, Lights, Said } from './bits.js'
import { say, variant, type Life } from './life.js'
import { Play } from './plays/Play.js'
import { useMoments } from './sound.js'
import { Street } from './Street.js'

/** Who gets the evening, and then the evening itself (LF3). */
export function Evening({ it, onTurn }: { it: Life; onTurn: () => void }) {
  const { state } = it, night = state!.evening
  if (!night) return <Ask it={it} onTurn={onTurn} />
  if (night.as === 'date' && night.stage !== 'done') return <Date_ it={it} onTurn={onTurn} />
  return <After it={it} onTurn={onTurn} />
}

function Back({ it }: { it: Life }) {
  const state = it.state!, sky = skyOf(state, it.game)
  return <><Street area={areaOf(it.game, it.game === 'farm' ? 'willowmere' : '') ?? { id: it.game, name: '', spots: [] }} part="evening" weather={weatherOn(sky, state.day)} seed={state.seed} /><div className="ul-dusk" aria-hidden /></>
}

function Ask({ it, onTurn }: { it: Life; onTurn: () => void }) {
  const { game, words, name, act, trouble } = it, state = it.state!, moment = useMoments()
  const free = useMemo(() => freeTonight(state, game), [state, game]), festival = festivalOn(game, state.day), seats = TUNINGS[game].supperSeats
  const planned = state.plans.find((p) => p.day === state.day)
  const [her, setHer] = useState<HeroineId | undefined>(planned?.heroine ?? free.find((id) => mayTake(state, id, 'date')) ?? free.find((id) => mayTake(state, id, 'out')))
  const guest = useMemo(() => { const f = newFace(state, game); return f && free.length <= 2 ? f.heroine : undefined }, []) // eslint-disable-line react-hooks/exhaustive-deps -- whoever is about tonight
  const [table, setTable] = useState<HeroineId[]>(() => [...new Set([...(planned && planned.as === 'supper' ? [planned.heroine] : []), ...free])].slice(0, seats - (guest ? 1 : 0)))
  const [pick, setPick] = useState<'one' | 'many'>(her && planned?.as !== 'supper' && !festival ? 'one' : 'many')
  const one = her && (mayTake(state, her, 'date') ? 'date' : mayTake(state, her, 'out') ? 'out' : undefined)
  const dates = useMemo(() => (her && one === 'date' ? datesWith(state, game, her) : []), [her, one, state, game]), [date, setDate] = useState(0)
  const mine = !!her && herTurn(state, her), offer = dates[mine ? 0 : date]
  useEffect(() => setDate(0), [her])
  const begin = (as: EveningKind, more: object) => { if (act({ type: 'life/evening', as, with: [], ...more })) moment(as === 'date' ? 'hush' : as === 'early' ? 'door-close' : 'supper-sit') }
  const toggle = (id: HeroineId) => { moment('play-tick'); setPick('many'); setTable((t) => (t.includes(id) ? t.filter((x) => x !== id) : t.length < seats ? [...t, id] : t)) }
  const pairs = table.slice(1).map((b, i) => [table[i]!, b] as const)
  return (
    <section className="ul-evening" data-pick={pick}>
      <Back it={it} />
      <h2>{festival ? `${festival.name}, at dusk` : planned ? say(words.evening.planned, { her: name(planned.heroine) }) : words.evening.ask}</h2>
      {her && one && (
        <div className="ul-card" data-on={pick === 'one' || undefined} onClickCapture={() => setPick('one')}>
          <Picture slot={{ kind: 'portrait', subject: her, mood: 'tender', look: 'outing' }} className="ul-card-art" />
          <div><b>{name(her)}</b>
            {one === 'date' ? (mine ? <p>{words.evening.herTurn}</p> : <div className="ul-kinds">{dates.map((d, i) => <button key={d.n} type="button" aria-pressed={i === date} onClick={() => { moment('play-tick'); setDate(i) }}>{words.kinds[d.kind].name}</button>)}</div>) : <p>{say(words.evening.out, { her: name(her) })}</p>}
            <button type="button" className="ul-main" onClick={() => begin(one, { with: [her], ...(offer && { date: offer.n }) })}>{one === 'date' ? 'Go and get her' : 'Knock on her door'}</button></div>
        </div>
      )}
      <div className="ul-card ul-many" data-on={pick === 'many' || undefined}>
        <div className="ul-table" aria-hidden>{table.map((id) => <Face key={id} id={id} size={3.3} label={name(id)} />)}{guest && table.length < seats && <span className="ul-unknown">?</span>}
          {!table.length && <p>Nobody’s free. It happens.</p>}</div>
        <div><b>{festival ? 'Go together' : words.evening.supper}</b>
          {pairs.length > 0 && <p className="ul-ties">{pairs.slice(0, 2).map(([a, b]) => <span key={a + b}>{name(a)} and {name(b)}: {{ strangers: 'never spoken', know: 'say hello', friends: 'friends', close: 'thick as thieves' }[tieOf(state, a, b)]}</span>)}</p>}
          {table.length > 0 && <button type="button" className="ul-main" onClick={() => { setPick('many'); begin(festival ? 'festival' : 'supper', { with: table, ...(guest && table.length < seats && !festival && { guest }) }) }}>{festival ? 'Off you go' : 'Put the kettle on'}</button>}</div>
      </div>
      <div className="ul-free"><small>Free tonight</small>{free.slice(0, 7).map((id) => (
        <button key={id} type="button" onClick={() => { if (mayTake(state, id, 'date') || mayTake(state, id, 'out')) { moment('play-tick'); setHer(id); setPick('one') } else toggle(id) }} onDoubleClick={() => toggle(id)} aria-pressed={table.includes(id) || her === id}><Face id={id} size={2.5} lit={her === id && pick === 'one'} label={name(id)} /></button>
      ))}<button type="button" className="ul-early" onClick={() => { begin('early', {}); }}><b>{words.evening.early}</b></button></div>
      {trouble && <p className="ul-trouble" role="alert">{trouble}</p>}
      <button type="button" className="ue-hear" onClick={onTurn}>Skip the evening</button>
    </section>
  )
}

/** A date goes from beat to beat by itself. Closing the app loses nothing: it opens on the same one. */
function Date_({ it, onTurn }: { it: Life; onTurn: () => void }) {
  const { act, play, story, words, name } = it, state = it.state!, night = state.evening!, her = night.with[0]!, at = `heroine/${her}/date/${night.date}`, moment = useMoments()
  const kind = state.cast[her]!.dates!.find((d) => d.n === night.date)!.kind
  const [shut, setShut] = useState(false), started = useRef('')
  const { stage } = night
  useEffect(() => {
    if (story?.run || started.current === stage) return
    started.current = stage
    if (stage === 'date') void play(`${at}/together`, her).then((ok) => { if (!ok) act({ type: 'life/played' }) })
    if (stage === 'invite') void play(`${at}/invite`, her).then((ok) => { if (!ok) act({ type: 'life/answer', answer: 'not-tonight' }) })
    if (stage === 'goodnight') void play(`${at}/not-tonight`, her).then((ok) => { if (!ok) onTurn() })
    // The door is this screen's own. Her night plays behind it only when the pack has one, and never when you've asked it not to.
    if (stage === 'night') void play(`${at}/night`, her).then((ok) => { if (!ok) setShut(true) })
  }, [stage, story?.run, play, act, at, her, onTurn])
  useEffect(() => { if (shut) moment('door-close') }, [shut, moment])
  if (stage === 'play') return <Play it={it} her={her} kind={kind} onDone={() => act({ type: 'life/played' })} />
  if (shut) return <button type="button" className="ul-door" autoFocus onClick={onTurn}><i /><p>{words.evening.door}</p><span className="ue-hear">{name(her)}</span></button>
  return <div className="ue-wait" role="status" aria-label="Opening"><i /></div>
}

function After({ it, onTurn }: { it: Life; onTurn: () => void }) {
  const { words, name, game, act } = it, state = it.state!, night = state.evening!, last = state.last, moment = useMoments()
  // The first light is where its name is said, whichever way it came on.
  const teach = !state.taught.includes('bar') && last ? Object.keys(last.lit).find((id) => last.lit[id]![0] === 0 && last.lit[id]![1] > 0) : undefined
  const who = night.with, seats = night.guest ? [...who, night.guest] : who
  const lines = useMemo(() => {
    if (night.as === 'date') return []
    const pairs = seats.slice(1).map((b, i) => [seats[i]!, b] as const).filter(([, b]) => b !== night.guest)
    return pairs.slice(0, 2).map(([a, b]) => say(variant(words.table[tieOf(state, a, b)], a, b, state.day), { a: name(a), b: name(b) }))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- as the evening went
  useEffect(() => { if (lines.length) moment('bond-grows') }, []) // eslint-disable-line react-hooks/exhaustive-deps -- once
  const closing = say({ date: words.evening.door, out: words.evening.outDone, supper: words.evening.supperDone, festival: words.evening.festivalDone, early: words.evening.earlyDone }[night.as], { her: name(who[0]) })
  return (
    <button type="button" className="ul-done" autoFocus onClick={() => { if (teach) act({ type: 'life/taught', word: 'bar' }); onTurn() }} data-as={night.as}>
      <Back it={it} />
      <span className="ul-guests">{seats.map((id, i) => (
        <span key={id} className="ul-guest">{id === night.guest ? <span className="ul-unknown">?</span> : <Face id={id} size={who.length === 1 ? 6 : 4.4} mood="sunny" lit label={name(id)} />}
          {id !== night.guest && last?.lit[id] && <Lights name={words.bar} from={last.lit[id][0]} bar={last.lit[id][1]} onLight={(n) => { if (i === 0) moment(`light-${n}`) }} />}</span>
      ))}</span>
      <span className="ul-told">{lines.map((l) => <p key={l}><Said>{l}</Said></p>)}<p>{closing}</p>
        {night.guest && <p>{name(who[0])} brought somebody. She’s asked where to find you tomorrow.</p>}{teach && <p className="ul-teach"><b>{words.bar}</b><Said>{say(words.spark, { her: name(teach) })}</Said></p>}{last?.tradition && <p className="ul-yours">That’s three times now. It’s yours, the two of you.</p>}</span>
      <span className="ul-go">{state.plans.some((p) => p.day === state.day + 1) ? 'Till tomorrow' : 'Goodnight'}</span>
      <span hidden data-game={game} />
    </button>
  )
}
export { bondOf }
