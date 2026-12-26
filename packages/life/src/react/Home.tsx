import type { HeroineId } from '@luismlorenzana/uma-engine'
import { useEffect, useRef, useState } from 'react'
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
import { Wheel } from './Wheel.js'

/**
 * The game's main screen. It has no steps of its own to lose: it looks at the save and shows what comes next, so an app
 * closed halfway through a date opens on that date.
 */
export default function Home() {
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

  // The first time you meet anyone, her page opens by itself: it's how you learn there is one.
  const last = story?.played.at(-1), firstMet = last?.scene.endsWith('/met') && last.heroine && state && !state.taught.includes('page') ? last.heroine : undefined
  useEffect(() => { if (firstMet && !run && ready) { act({ type: 'life/taught', word: 'page' }); go(`life/her/${firstMet}`) } }, [firstMet, run, ready, act, go])

  if (!state || !save || !ready || run) return <div className="ue-wait" role="status" aria-label="Opening"><i /></div>
  const turn = () => { setTurning(state.part === 'evening' ? 'day' : state.part === 'second' ? 'evening' : undefined); if (state.part === 'first') act({ type: 'life/turn' }) }
  if (turning) return <Turn it={it} to={turning} onHalf={() => act({ type: 'life/turn' })} onDone={() => setTurning(undefined)} />

  const [, page, one] = path.split('/')
  if (path.startsWith('life/') && page === 'calendar') return it.game === 'quest' ? <Wheel it={it} /> : <Calendar it={it} />
  if (path.startsWith('life/') && page === 'messages') return <Messages it={it} />
  if (path.startsWith('life/') && page === 'desk' && (matterOn(it) !== undefined || state.desk?.day === state.day)) return <Desk it={it} />
  if (path.startsWith('life/') && page === 'book') return <Book it={it} />
  if (path.startsWith('life/') && page === 'her' && one && state.cast[one]) return <Her it={it} her={one as HeroineId} />
  if (state.fair) return <Fair it={it} onHome={(her, festival) => { if (her) void play(`heroine/${her}/festival/${festival}`, her) }} />
  // The whole day's the festival's, unless you'd rather it wasn't.
  if (mayFair(state, it.game) && ordinary !== state.day) return <FairAsk it={it} onStay={() => setOrdinary(state.day)} />
  return state.part === 'evening' ? <Evening it={it} onTurn={turn} /> : <Day it={it} onTurn={turn} onFair={mayFair(state, it.game) ? () => setOrdinary(0) : undefined} />
}
export const together = (state: Parameters<typeof bondOf>[0], her: HeroineId) => hasTier(bondOf(state, her).tier, 'dating')
