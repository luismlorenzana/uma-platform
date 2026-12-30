import { dateLook, datePicture, dateGroup, dateLabels } from '../wardrobe.js'
import { DATE_LOOKS, type HeroineId } from '@luismlorenzana/uma-engine'
import { Picture, useGame } from '@luismlorenzana/uma-engine/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { areaOf, bondOf, choosePiece, datesWith, festivalOn, freeTonight, herTurn, mayMeet, mayTake, newFace, seat, skyOf, tieOf, TUNINGS, weatherOn, type EveningKind } from '../index.js'
import { Face, Lights, Said } from './bits.js'
import { piecesOf, say, type Life } from './life.js'
import { Play } from './plays/Play.js'
import { Tavern } from './Quest.js'
import { Hull, Space, Wave } from './Ship.js'
import { useMoments } from './sound.js'
import { Extras } from './Visit.js'
import { Street } from './Street.js'

/** Who gets the evening, and then the evening itself. */
export function Evening({ it, onTurn }: { it: Life; onTurn: () => void }) {
  const { state } = it, night = state!.evening
  if (!night) return it.words.first && state!.day === 1 && !Object.values(state!.bonds).some((b) => b.tier) && newFace(state!, it.game) ? <FirstCall it={it} her={newFace(state!, it.game)!.heroine} /> : <Ask it={it} onTurn={onTurn} />
  if (night.as === 'date' && night.stage !== 'done') return <Date_ it={it} onTurn={onTurn} />
  return <After it={it} onTurn={onTurn} />
}

function Back({ it }: { it: Life }) {
  const state = it.state!, sky = skyOf(state, it.game)
  if (it.game === 'cyberpunk') return <><Space night /><Hull far lit={new Set([...(Object.values(state.bonds).some((b) => b.aboard) ? ['mess', 'quarters'] : []), ...(state.evening?.as === 'supper' ? ['mess'] : [])])} /><div className="ul-dusk" aria-hidden /></>
  if (it.game === 'quest') return <><Tavern /><div className="ul-dusk" aria-hidden /></>
  return <><Street area={areaOf(it.game, 'willowmere')!} part="evening" weather={weatherOn(sky, state.day)} seed={state.seed} game={it.game} /><div className="ul-dusk" aria-hidden /></>
}

/** Uma Cyberpunk's first night: an old frequency, and somebody using it. */
function FirstCall({ it, her }: { it: Life; her: HeroineId }) {
  const { act, play, words } = it, moment = useMoments(), first = words.first!
  useEffect(() => { moment('call-in') }, []) // eslint-disable-line react-hooks/exhaustive-deps -- once, as it comes in
  return (
    <section className="ul-evening ul-first"><Space night /><Hull far lit={new Set()} />
      <Wave live /><div><h2>{first.time}</h2><p>{first.line}</p><p>{first.ring}</p>
        <button type="button" className="ul-main" autoFocus onClick={() => { moment('call-open'); if (act({ type: 'life/evening', as: 'meet', with: [her] })) void play(`heroine/${her}/met`, her) }}>{first.go}</button></div>
    </section>
  )
}

export function DatePicker({ it, her, early, onBegin }: {
  it: Life
  her: HeroineId
  early?: boolean
  onBegin?: (activity: number) => void
}) {
  const { art } = useGame()
  const { state, game, act, name, words } = it, moment = useMoments()
  const [selection, choose] = useState<{ subject: HeroineId; n: number }>()
  const [titles, setTitles] = useState<Record<string, string>>({})
  const { library } = it
  const selectors = state?.cast[her]?.dates?.map(d => d.n).join(',') ?? ''
  useEffect(() => {
    let active = true
    if (!selectors) return
    void Promise.all(selectors.split(',').map(async n => {
      const key = `heroine/${her}/date/${n}`
      const piece = await library.find(key, 'date').catch(() => undefined)
      return [her + ':' + n, piece?.data.title ?? ''] as const
    })).then(rows => { if (active) setTitles(Object.fromEntries(rows)) })
    return () => { active = false }
  }, [library, her, selectors])
  if (!state) return null
  const dates = datesWith(state, game, her, state.cast[her]?.dates?.length ?? 0)
  const mine = herTurn(state, her)
  const work = state.cast[her]?.work
  const choices = DATE_LOOKS.map(group => ({ group, offers: dates.filter(d => dateGroup(d, work) === group) }))
  const visible = choices.flatMap(choice => choice.offers)
  const offer = mine ? dates[0] : selection?.subject === her ? visible.find(d => d.n === selection.n) : visible[0]
  const selected = dateGroup(offer, work)
  const preview = datePicture(art, her, selected, dateLook(offer, work))
  const activities = choices.find(c => c.group === selected)?.offers ?? []
  const pickDate = (n: number) => {
    moment('play-tick')
    choose({ subject: her, n })
  }
  const start = () => {
    if (offer && act({ type: 'life/evening', as: 'date', with: [her], date: offer.n, ...(early && { early: true }) })) {
      moment('hush')
      onBegin?.(offer.n)
    }
  }
  return <>
    <Picture key={her + ':' + offer?.n} slot={preview} className={preview.kind === 'splash' ? 'ul-card-art date-splash' : 'ul-card-art'} alt={name(her)} />
    <div>
      <b>{name(her)}</b>
      {state.owes?.[her] && words.wagers && <p className="ul-owes">{say(words.wagers[state.owes[her]], { her: name(her) })}</p>}
      {(mine && offer ? <p>{words.evening.herTurn} · {words.kinds[offer.kind].name}</p> : <>
              <div className="ul-kinds ul-looks" role="group" aria-label={words.evening.date}>
                {choices.map(({ group, offers }) => {
                  const first = offers[0]
                  return <button key={group} type="button" disabled={!first} aria-pressed={selected === group}
                    onClick={() => first && selected !== group && pickDate(first.n)}>{dateLabels[group]}</button>
                })}
              </div>
              {activities.length === 1 && offer ? <p aria-live="polite">{titles[her + ':' + offer.n] || words.kinds[offer.kind].name}</p> :
                <div className="ul-kinds ul-activities" role="group" aria-label={selected && dateLabels[selected]}>{activities.map(d => <button key={d.n} type="button"
                  aria-pressed={offer?.n === d.n} onClick={() => pickDate(d.n)}>{titles[her + ':' + d.n] || words.kinds[d.kind].name + ' · ' + d.n}</button>)}</div>}
            </>)}
      <button type="button" className="ul-main" disabled={!offer || !!(early && (state.part !== 'second' || state.visitsLeft !== TUNINGS[game].visits))} onClick={start}>{words.evening.date}</button>
    </div>
  </>
}

function Ask({ it, onTurn }: { it: Life; onTurn: () => void }) {
  const { game, name, act, play, library, trouble, away, wordsFor } = it, state = it.state!, moment = useMoments()
  const free = useMemo(() => freeTonight(state, game), [state, game]), festival = festivalOn(game, state.day, state.days), seats = TUNINGS[game].supperSeats
  const planned = state.plans.find((p) => p.day === state.day)
  // With nobody aboard yet, the whole evening's on the line.
  const words = free.every(away) ? it.air : it.words
  const [her, setHer] = useState<HeroineId | undefined>(planned?.heroine ?? free.find((id) => mayTake(state, id, 'date')) ?? free.find((id) => mayTake(state, id, 'out')))
  const guest = useMemo(() => { const f = newFace(state, game); return f && free.length <= 2 ? f.heroine : undefined }, []) // eslint-disable-line react-hooks/exhaustive-deps -- whoever is about tonight
  const [table, setTable] = useState<HeroineId[]>(() => seat(state, game, [...(planned && planned.as === 'supper' ? [planned.heroine] : []), ...free], seats - (guest ? 1 : 0)))
  const [pick, setPick] = useState<'one' | 'many'>(her && planned?.as !== 'supper' && !festival ? 'one' : 'many')
  const one = her && (mayTake(state, her, 'date') ? 'date' : mayTake(state, her, 'out') ? 'out' : undefined)
  const begin = (as: EveningKind, more: object) => { if (!act({ type: 'life/evening', as, with: [], ...more })) return false; moment(as === 'date' ? 'hush' : as === 'early' ? 'door-close' : 'supper-sit'); return true }
  /** An evening with someone you're not with yet has scenes of its own, the longest unheard first. */
  const goOut = async (id: HeroineId) => {
    const piece = choosePiece(state, await piecesOf(library, id, 'out', game !== 'cyberpunk' ? undefined : away(id) ? 'air' : 'ship'))
    if (begin('out', { with: [id], ...(piece && { piece }) }) && piece) void play(piece, id)
  }
  const toggle = (id: HeroineId) => { moment('play-tick'); setPick('many'); setTable((t) => (t.includes(id) ? t.filter((x) => x !== id) : t.length < seats && mayMeet(state, game, [...t, id]) ? [...t, id] : t)) }
  const comes = guest && table.length < seats && mayMeet(state, game, [...table, guest]) ? guest : undefined, hers = wordsFor(her)
  // Who sits by whom is yours to say: the ones next to each other end up closest. Tap one, then where she goes.
  const [up, setUp] = useState<HeroineId>()
  const swap = (id: HeroineId) => {
    setPick('many'); moment('play-tick')
    if (!up || up === id || !table.includes(up)) { setUp(up === id ? undefined : id); return }
    setTable(table.map((x) => (x === up ? id : x === id ? up : x))); setUp(undefined)
  }
  const pairs = table.slice(1).map((b, i) => [table[i]!, b] as const)
  return (
    <section className="ul-evening" data-pick={pick}>
      <Back it={it} />
      <h2>{festival ? `${festival.name}, at dusk` : planned ? say(words.evening.planned, { her: name(planned.heroine) }) : words.evening.ask}</h2>
      {her && one && (
        <div className="ul-card" data-on={pick === 'one' || undefined} onClickCapture={() => setPick('one')}>
          {one === 'date' ? <DatePicker it={it} her={her} /> : <>
            <Picture slot={{ kind: 'portrait', subject: her, mood: 'tender', look: 'outing' }} className="ul-card-art" />
            <div><b>{name(her)}</b>
              {state.owes?.[her] && words.wagers && <p className="ul-owes">{say(words.wagers[state.owes[her]], { her: name(her) })}</p>}
              <p>{say(hers.evening.out, { her: name(her) })}</p>
              <button type="button" className="ul-main" onClick={() => void goOut(her)}>{hers.evening.goOut}</button>
            </div>
          </>}
        </div>
      )}
      <div className="ul-card ul-many" data-on={pick === 'many' || undefined}>
        <div className="ul-table">{table.map((id) => <button key={id} type="button" className="ul-seat" aria-pressed={up === id} aria-label={up && up !== id ? `Swap ${name(up)} and ${name(id)}` : `Move ${name(id)}`} onClick={() => swap(id)}><Face id={id} size={3.3} lit={up === id} label={name(id)} /></button>)}{comes && <span className="ul-unknown">?</span>}
          {!table.length && <p>{words.evening.nobody}</p>}</div>
        <div><b>{festival ? words.evening.together : words.evening.supper}</b>
          {table.some((id) => state.owes?.[id]) && words.wagers && <p className="ul-owes">{table.filter((id) => state.owes?.[id]).slice(0, 1).map((id) => say(words.wagers![state.owes![id]!], { her: name(id) }))}</p>}
          {pairs.length > 0 && <p className="ul-ties">{pairs.slice(0, 2).map(([a, b]) => <span key={a + b}>{name(a)} and {name(b)}: {words.ties[tieOf(state, a, b)]}</span>)}</p>}
          {table.length > 0 && <button type="button" className="ul-main" onClick={() => { setPick('many'); if (begin(festival ? 'festival' : 'supper', { with: table, ...(comes && !festival && { guest: comes }) }) && festival) void play(`heroine/${table[0]}/festival/${festival.id}`, table[0]!) }}>{festival ? words.evening.off : words.evening.many}</button>}</div>
      </div>
      <div className="ul-free"><small>Free tonight</small>{free.slice(0, 7).map((id) => (
        <button key={id} type="button" onClick={() => { if (mayTake(state, id, 'date') || mayTake(state, id, 'out')) { moment('play-tick'); setHer(id); setPick('one') } else toggle(id) }} onDoubleClick={() => toggle(id)} aria-pressed={table.includes(id) || her === id}><Face id={id} size={2.5} lit={her === id && pick === 'one'} label={name(id)} /></button>
      ))}<button type="button" className="ul-early" onClick={() => { begin('early', {}); }}><b>{words.evening.early}</b></button></div>
      {trouble && <p className="ul-trouble" role="alert">{trouble}</p>}
      <button type="button" className="ue-hear" onClick={onTurn}>{words.evening.skip}</button>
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
    if (stage === 'invite') void play(`${at}/invite`, her).then((ok) => { if (!ok) act({ type: 'life/no-invite' }) })
    if (stage === 'goodnight') void play(`${at}/not-tonight`, her).then((ok) => { if (!ok) onTurn() })
    // The door is this screen's own. Her night plays behind it only when the pack has one, and never when you've asked it not to.
    if (stage === 'night') {
      // An older checkpoint can have a night marker without a recorded reply.
      if (night.reply !== 'stay') onTurn()
      else void play(`${at}/night`, her).then((ok) => { if (!ok) setShut(true) })
    }
  }, [stage, night.reply, story?.run, play, act, at, her, onTurn])
  useEffect(() => { if (shut) moment('door-close') }, [shut, moment])
  if (stage === 'play') return <Play it={it} her={her} kind={kind} onDone={() => act({ type: 'life/played' })} />
  if (shut) return <button type="button" className="ul-door" autoFocus onClick={onTurn}><i /><p>{words.evening.door}</p><span className="ue-hear">{name(her)}</span></button>
  return <div className="ue-wait" role="status" aria-label="Opening"><i /></div>
}

function After({ it, onTurn }: { it: Life; onTurn: () => void }) {
  const { name, game, act, away, air } = it, state = it.state!, words = state.evening!.with.length && state.evening!.with.every(away) ? air : it.words, night = state.evening!, last = state.last, moment = useMoments()
  // The first light is where its name is said, whichever way it came on.
  const teach = !state.taught.includes('bar') && last ? Object.keys(last.lit).find((id) => last.lit[id]![0] === 0 && last.lit[id]![1] > 0) : undefined
  const who = night.with, seats = night.guest ? [...who, night.guest] : who
  const lines = useMemo(() => {
    if (night.as === 'date') return []
    const pairs = seats.slice(1).map((b, i) => [seats[i]!, b] as const).filter(([, b]) => b !== night.guest)
    return pairs.slice(0, 2).map(([a, b], i) => say(words.table[tieOf(state, a, b)][(state.day + i) % 2]!, { a: name(a), b: name(b) }))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- as the evening went
  useEffect(() => { if (lines.length) moment('bond-grows') }, []) // eslint-disable-line react-hooks/exhaustive-deps -- once
  const closing = say({ meet: words.first?.done ?? '', date: bondOf(state, who[0]!).night === state.day ? words.evening.door : words.evening.waved, out: words.evening[state.day % 2 ? 'outAgain' : 'outDone'], supper: words.evening[state.day % 2 ? 'supperDone' : 'supperAgain'], festival: words.evening.festivalDone, early: words.evening.earlyDone }[night.as], { her: name(who[0]) })
  return (
    <button type="button" className="ul-done" autoFocus onClick={() => { if (teach) act({ type: 'life/taught', word: 'bar' }); onTurn() }} data-as={night.as}>
      <Back it={it} />
      <span className="ul-guests">{seats.map((id, i) => (
        <span key={id} className="ul-guest">{id === night.guest ? <span className="ul-unknown">?</span> : <Face id={id} size={who.length === 1 ? 6 : 4.4} mood="sunny" lit label={name(id)} />}
          {id !== night.guest && last?.lit[id] && <Lights name={words.bar} from={last.lit[id][0]} bar={last.lit[id][1]} onLight={(n) => { if (i === 0) moment(`light-${n}`) }} />}</span>
      ))}</span>
      <span className="ul-told">{lines.map((l) => <p key={l}><Said>{l}</Said></p>)}<p><Said>{closing}</Said></p><Extras it={it} />
        {night.guest && <p>{say(words.evening.guest, { her: name(who[0]) })}</p>}{teach && <p className="ul-teach"><b>{words.bar}</b><Said>{say(words.spark, { her: name(teach) })}</Said></p>}{last?.tradition && <p className="ul-yours">{it.wordsFor(who[0]).evening.yours}</p>}</span>
      <span className="ul-go">{state.plans.some((p) => p.day === state.day + 1) ? words.evening.till : words.evening.goodnight}</span>
      <span hidden data-game={game} />
    </button>
  )
}
export { bondOf }
