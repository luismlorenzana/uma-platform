import type { HeroineId } from '@luismlorenzana/uma-engine'
import { lazy, useEffect, useRef, useState } from 'react'
import { bondOf, hasTier, mayFair } from '../index.js'
import { Book } from './Book.js'
import { Calendar } from './Calendar.js'
import { Day } from './Day.js'
import { Evening } from './Evening.js'
import { Desk, matterOn } from './Desk.js'
import { Fair, FairAsk } from './Fair.js'
import { Her } from './Her.js'
import { Messages } from './Messages.js'
import { useCast, useLife } from './life.js'
import { Turn } from './Turn.js'
import type { DayPlace } from './Walk.js'
import { Wheel } from './Wheel.js'
import type { LifeOptions } from './index.js'

/**
 * The game's main screen. It has no steps of its own to lose: it looks at the save and shows what comes next, so an app
 * closed halfway through a date opens on that date.
 */
export default function Home({ Place, yearChangedOn }: { Place?: DayPlace | undefined; yearChangedOn?: LifeOptions['yearChangedOn'] }) {
  // The tier's screen is the one that mustn't open on a spinner, so it's fetched while there's nothing to wait for.
  useEffect(() => { const idle = setTimeout(() => { void import('./Tier.js').catch(() => undefined) }, 1200); return () => clearTimeout(idle) }, [])
  const it = useLife(), { state, story, view, save, go, path, play, act } = it
  const ready = useCast(it)
  const [turning, setTurning] = useState<'day' | 'evening'>(), [ordinary, setOrdinary] = useState(0)
  useEffect(() => { if (view.ready && !save) go('') }, [view.ready, save, go])
  // A scene that's open is where you are.
  const run = story?.run
  useEffect(() => { if (run) go('scene') }, [run, go])
  // Woke up beside her: her morning comes before anything else today.
  const morning = state?.morning, woke = useRef('')
  useEffect(() => {
    if (!morning || run || !ready || turning) return
    const key = `${state!.day}`, scene = `heroine/${morning.heroine}/date/${morning.date}/morning`
    if (woke.current === key || story?.played.at(-1)?.scene === scene) { act({ type: 'life/morning-done' }); return }
    woke.current = key
    void play(scene, morning.heroine).then((played) => { if (!played) act({ type: 'life/morning-done' }) })
  }, [morning, run, ready, turning, state, story, play, act])

  // Her page opens by itself twice, for the first of them only, and that's how you learn there is one. At the end of her own two
  // chapters, the moment you know anybody (the canon's `pages/bonds.md`, Her opening), it says who she is and where to find her. When
  // you've met, it has something for the two of you to do.
  const last = story?.played.at(-1), scene = last?.scene ?? '', word = /\/opening-[12]$/.test(scene) ? 'opening-page' : /\/met$/.test(scene) ? 'page' : undefined
  const first = !!state && Object.values(state.bonds).filter((b) => b.tier).length <= 1, opens = word && first && !state.taught.includes(word) ? last?.heroine : undefined
  // It's taught once her page is there, not on the way. The way there lands a render or more after the save changes (and can wait
  // for a closed layer's step back), so taught first would show the day in between. Until it's taught, Home waits (below).
  const sent = useRef('')
  useEffect(() => {
    if (!opens || !word || run || !ready) return
    if (path.startsWith(`life/her/${opens}`)) { act({ type: 'life/taught', word }); return }
    if (sent.current !== `${opens}/${word}`) { sent.current = `${opens}/${word}`; go(`life/her/${opens}`) }
  }, [opens, word, run, ready, path, act, go])

  // Nobody calls on anybody at night, or in the middle of a festival.
  const [, page, one, town] = path.split('/'), calling = path.startsWith('life/') && page === 'visit' && one && state?.cast[one] ? one as HeroineId : undefined
  const late = !!calling && !!state && (state.part === 'evening' || !!state.fair)
  useEffect(() => { if (late && ready && !run) go('home') }, [late, ready, run, go])

  if (!state || !save || !ready || run) return <div className="ue-wait" role="status" aria-label="Opening"><i /></div>
  // Her page is about to open by itself, so nothing's there to press on the way: on a slow phone the day would show for a moment,
  // and a tap in that moment walks off to a visit and leaves her page for later.
  if (opens && !path.startsWith('life/her/')) return <div className="ue-wait" role="status" aria-label="Opening"><i /></div>
  const turn = () => { setTurning(state.part === 'evening' ? 'day' : state.part === 'second' ? 'evening' : undefined); if (state.part === 'first') act({ type: 'life/turn' }) }
  if (turning) return <Turn it={it} to={turning} onHalf={() => act({ type: 'life/turn' })} onDone={() => setTurning(undefined)} />

  if (path.startsWith('life/') && page === 'calendar') {
    const changedOn = yearChangedOn?.(save)
    return it.game === 'quest' ? <Wheel it={it} changedOn={changedOn} /> : <Calendar it={it} changedOn={changedOn} />
  }
  if (path.startsWith('life/') && page === 'messages') return <Messages it={it} />
  if (path.startsWith('life/') && page === 'desk' && (matterOn(it) !== undefined || state.desk?.day === state.day)) return <Desk it={it} />
  if (path.startsWith('life/') && page === 'book') return <Book it={it} />
  if (path.startsWith('life/') && page === 'her' && one && state.cast[one]) return <Her it={it} her={one as HeroineId} />
  if (state.fair) return <Fair it={it} onHome={(her, festival) => { if (her) void play(`heroine/${her}/festival/${festival}`, her) }} />
  // The whole day's the festival's, unless you'd rather it wasn't.
  if (mayFair(state, it.game) && ordinary !== state.day && !calling) return <FairAsk it={it} onStay={() => setOrdinary(state.day)} />
  return state.part === 'evening' ? <Evening it={it} onTurn={turn} /> : <Day it={it} onTurn={turn} onFair={mayFair(state, it.game) ? () => setOrdinary(0) : undefined} calling={calling} to={town} Place={Place} />
}
export function homeWith({ place, yearChangedOn }: LifeOptions) {
  const Place = place && lazy(place)
  return function GameHome() { return <Home Place={Place} yearChangedOn={yearChangedOn} /> }
}
export const together = (state: Parameters<typeof bondOf>[0], her: HeroineId) => hasTier(bondOf(state, her).tier, 'dating')
