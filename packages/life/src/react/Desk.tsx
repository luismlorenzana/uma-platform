import { useState } from 'react'
import { hash } from '../dice.js'
import type { Life } from './life.js'
import { Said } from './bits.js'
import { useMoments } from './sound.js'

/** Today's small matter. A different one each day, and all of them before any comes round again. */
export const matterOn = ({ words, state }: Life): number | undefined => {
  const list = words.desk?.matters
  return !list || !state || state.day < 2 || state.part === 'evening' ? undefined : (hash(state.seed, 'desk') + state.day) % list.length
}
/** What the street says about yesterday's. */
export const deskNews = ({ words, state }: Life): string | undefined => {
  const last = state?.desk
  return last && last.day === state.day - 1 ? words.desk?.matters[last.matter % words.desk.matters.length]?.does[last.choice].later : undefined
}

/** The Mayor's day job, in one card (LF28). Neither answer is wrong. */
export function Desk({ it }: { it: Life }) {
  const { act, go, trouble } = it, state = it.state!, moment = useMoments(), desk = it.words.desk!
  const [n] = useState(() => (state.desk?.day === state.day ? state.desk.matter : matterOn(it) ?? 0)), matter = desk.matters[n % desk.matters.length]!, done = state.desk?.day === state.day ? state.desk.choice : undefined
  return (
    <section className="ul-desk">
      <button type="button" className="ul-back" onClick={() => go('home')} aria-label="Back to the day">‹</button>
      <div className="ul-paper ul-form"><small>{desk.title}</small><h2>{matter.title}</h2><p>{matter.ask}</p>
        {done === undefined
          ? <nav>{matter.does.map((d, i) => <button key={d.name} type="button" className="ul-main" onClick={() => { if (act({ type: 'life/desk', matter: n, choice: i as 0 | 1 })) moment('plan-pin') }}>{d.name}</button>)}</nav>
          : <><p className="ul-stamped"><Said>{matter.does[done].then}</Said></p><nav><button type="button" className="ul-main" autoFocus onClick={() => go('home')}>Out you go</button></nav></>}</div>
      {trouble && <p className="ul-trouble" role="alert">{trouble}</p>}
    </section>
  )
}
