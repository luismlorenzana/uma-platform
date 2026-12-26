import type { HeroineId } from '@luismlorenzana/uma-engine'
import { Picture } from '@luismlorenzana/uma-engine/react'
import { useEffect, useMemo, useState } from 'react'
import { areaOf, bondOf, festivalOn, fiveOf, hasTier, lightsOf, skyOf, STOPS, weatherOn, type Fairground } from '../index.js'
import { Face, Said } from './bits.js'
import { say, type Life } from './life.js'
import { Tavern } from './Quest.js'
import { Hull, ROOMS, Space } from './Ship.js'
import { useMoments } from './sound.js'
import { Street } from './Street.js'

/** Where it's held: the game's own street, hall or ship, dressed for it. `dark` once everybody's doing the one thing. */
function Ground({ it, dark }: { it: Life; dark?: boolean }) {
  const state = it.state!
  return (
    <div className="ul-ground" data-dark={dark || undefined} aria-hidden>
      {it.game === 'cyberpunk' ? <><Space night /><Hull far lit={new Set(dark ? [] : ROOMS.map((r) => r.id))} /></> : it.game === 'quest' ? <Tavern /> : <Street area={areaOf('farm', 'willowmere')!} part={dark ? 'evening' : 'first'} weather={weatherOn(skyOf(state, it.game), state.day)} seed={state.seed} game={it.game} />}
      <i className="ul-bunting">{Array.from({ length: 17 }, (_, i) => <b key={i} />)}</i>
    </div>
  )
}

/** The morning of a festival. The whole day's yours to give: to her, to her five, or to whoever you run into. */
export function FairAsk({ it, onStay }: { it: Life; onStay: () => void }) {
  const { game, name, words, act, trouble } = it, state = it.state!, moment = useMoments(), festival = festivalOn(game, state.day, state.days)!
  const promised = state.plans.find((p) => p.day === state.day)?.heroine
  // Whoever you've promised tonight comes first, and then whoever you're closest to.
  const known = useMemo(() => Object.keys(state.bonds).filter((id) => bondOf(state, id).tier && state.cast[id]).sort((a, b) => Number(b === promised) - Number(a === promised) || bondOf(state, b).steps - bondOf(state, a).steps || (a < b ? -1 : 1)), [state, promised])
  const [her, setHer] = useState<HeroineId>(known[0]!), five = fiveOf(state, game, her)
  useEffect(() => { moment('morning') }, []) // eslint-disable-line react-hooks/exhaustive-deps -- once, as the day opens
  const go = (who: HeroineId[]) => { if (act({ type: 'life/festival', with: who })) moment('visit-open') }
  return (
    <section className="ul-fair" aria-label={festival.name}>
      <Ground it={it} />
      <header><h2>{festival.name}</h2><p>{words.fair.ask}</p></header>
      <div className="ul-ask ul-paper">
        <Picture slot={{ kind: 'portrait', subject: her, mood: 'happy', look: 'outing' }} className="ul-ask-art" />
        <div>
          <button type="button" className="ul-main" autoFocus onClick={() => go([her])}>{say(words.fair.one, { her: name(her) })}</button>
          {five.length > 1 && <button type="button" className="ul-with-five" onClick={() => go(five)}><span>{words.fair.five}</span><span className="ul-few">{five.slice(1).map((id) => <Face key={id} id={id} size={1.9} />)}</span></button>}
          {!promised && <button type="button" onClick={() => go([])}>{words.fair.alone}</button>}
          {trouble && <p className="ul-trouble" role="alert">{trouble}</p>}
        </div>
      </div>
      <div className="ul-who">
        {(promised ? [promised] : known.slice(0, 12)).map((id) => <button key={id} type="button" aria-pressed={id === her} onClick={() => { moment('play-tick'); setHer(id) }}><Face id={id} size={2.5} lit={id === her} label={name(id)} /></button>)}
        <button type="button" className="ul-stay" onClick={onStay}>{words.fair.stay}</button>
      </div>
    </section>
  )
}

/** The fair itself: seven stalls, time for four, and then dusk. Closing the app loses nothing. */
export function Fair({ it, onHome }: { it: Life; onHome: (her: HeroineId | undefined, festival: string) => void }) {
  const { game, name, act, library, trouble } = it, state = it.state!, fair = state.fair!, moment = useMoments(), words = it.words.fair
  const festival = festivalOn(game, state.day, state.days), [own, setOwn] = useState<Fairground>()
  // A festival can bring its own stalls and its own dusk. Until it does, there are the game's.
  useEffect(() => { let here = true; void library.find(`fair/${fair.id}`, 'fair').then((p) => { if (here && p && p.data.stalls.length === words.stalls.length) setOwn(p.data) }, () => undefined); return () => { here = false } }, [library, fair.id, words])
  const { stalls, dusk } = own ?? words, [dark, setDark] = useState(false), [did, setDid] = useState<number>()
  const last = fair.stops.at(-1), left = STOPS - fair.stops.length, together = fair.with.length > 0
  // With her five, each stall is somebody else's.
  const by = (n: number) => fair.with[n % fair.with.length], here = last && (together ? by(fair.stops.length - 1) : last.met)
  const line = !last ? undefined : together ? say(stalls[last.stall]![1], { her: name(here) }) : last.met ? say(stalls[last.stall]![2], { met: name(last.met) }) : words.nobody
  const around = [...(together ? fair.with : fair.stops.flatMap((s) => s.met ?? [])), ...Object.keys(state.bonds).filter((id) => bondOf(state, id).tier && state.cast[id])].filter((id, i, all) => all.indexOf(id) === i)
  const picks = dusk.picks.map((p) => say(p, { a: around[0] && name(around[0]), b: around[1] && name(around[1]) })).map((text, n) => ({ text, n })).filter(({ text }) => !/\{\w+\}/.test(text))
  const stop = (stall: number) => { if (act({ type: 'life/stop', stall })) moment(together || left > 1 ? 'play-good' : 'visit-fine') }
  const home = () => { const [her] = fair.with; if (act({ type: 'life/dusk' })) onHome(her, fair.id) }
  if (dark) return (
    <section className="ul-fair ul-at-dusk" aria-label={festival?.name}>
      <Ground it={it} dark />
      <div className="ul-said"><p><Said>{dusk.line}</Said></p>
        {did === undefined ? <><h2>{dusk.ask}</h2><div className="ul-picks">{picks.map(({ text, n }, i) => <button key={n} type="button" autoFocus={!i} onClick={() => { moment('light-4'); setDid(n) }}>{text}</button>)}</div></>
          : <><p className="ul-then"><Said>{dusk.then}</Said></p><button type="button" className="ul-main" autoFocus onClick={home}>{words.home}</button></>}
        {trouble && <p className="ul-trouble" role="alert">{trouble}</p>}</div>
    </section>
  )
  return (
    <section className="ul-fair ul-at-fair" aria-label={festival?.name}>
      <Ground it={it} />
      <header><h2>{festival?.name}</h2>{together && <span className="ul-few">{fair.with.map((id) => <Face key={id} id={id} size={2.1} lit={lightsOf(bondOf(state, id).bar) === 4 || hasTier(bondOf(state, id).tier, 'dating')} />)}</span>}</header>
      <div className="ul-booths">{stalls.map(([what], n) => { const been = fair.stops.some((s) => s.stall === n); return <button key={n} type="button" data-been={been || undefined} data-here={last?.stall === n || undefined} disabled={been || !left} onClick={() => stop(n)}><i aria-hidden /><span>{what}</span></button> })}</div>
      <div className="ul-paper ul-told-here" role="status">
        {here && <Face id={here} size={3.4} mood="sunny" label={name(here)} />}
        <div>{line && <p><Said>{line}</Said></p>}<small>{left > 1 ? say(words.left[1], { n: String(left) }) : words.left[left ? 0 : 2]}</small></div>
        {fair.stops.length > 0 && <button type="button" className={left ? '' : 'ul-main'} onClick={() => { moment('hush'); setDark(true) }}>{dusk.go}</button>}
      </div>
      {trouble && <p className="ul-trouble" role="alert">{trouble}</p>}
    </section>
  )
}
