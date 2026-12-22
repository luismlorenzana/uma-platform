import { useMemo, useState } from 'react'
import { messages, moodOf, skyOf, type Message } from '../index.js'
import { Face, Said } from './bits.js'
import { say, variant, type Life } from './life.js'
import { useMoments } from './sound.js'

/** Whether anything's come that you haven't seen. */
export const unread = ({ state, game }: Life): number => (state && state.mail !== state.day && state.part !== 'evening' ? messages(state, game).length : 0)

/** A phone, a note under the door, a line on the channel. Free, three at most, and nobody minds if you don't answer. */
export function Messages({ it }: { it: Life }) {
  const { game, words, name, act, go, trouble } = it, state = it.state!, moment = useMoments(), { mail } = words
  // As they came in this morning: answering one doesn't make the rest jump about.
  const [list] = useState(() => messages(state, game)), [answered, setAnswered] = useState<Record<string, boolean>>({})
  const sky = useMemo(() => skyOf(state, game), [state, game]), what = (gift: string) => words.gifts[gift]
  const text = (m: Message): string[] => {
    const n = [m.from, state.day] as const
    switch (m.kind) {
      case 'asks-out': return [variant(mail.asks, ...n)]
      case 'eve': return [variant(mail.eve, ...n)]
      case 'wish': return [say(variant(mail.wish, ...n), { what: what(m.gift) })]
      case 'how': return [it.tell(m.from, moodOf(sky, m.from, state.day)).told.replace(/^“|”$/g, '')]
      case 'chat': return [...mail.chat[(state.day + m.from.length) % mail.chat.length]!]
    }
  }
  return (
    <section className="ul-mail">
      <header><button type="button" className="ul-back" onClick={() => go('home')} aria-label="Back to the day">‹</button><h2>{mail.title}</h2></header>
      <ol>{list.map((m) => {
        const said = text(m), key = m.kind + m.from, yes = answered[key]
        return (
          <li key={key} data-kind={m.kind}>
            <div><Face id={m.from} size={2.9} /><p><b>{name(m.from)}</b><Said>{said[0]!}</Said></p></div>
            {m.kind === 'chat' && <div data-back><p><b>{name(m.and)}</b><Said>{said[1]!}</Said></p><Face id={m.and} size={2.9} /></div>}
            {m.kind === 'asks-out' && (yes === undefined
              ? <nav><button type="button" onClick={() => { if (act({ type: 'life/plan', plan: { day: state.day, heroine: m.from, as: 'date' } })) { moment('plan-pin'); setAnswered({ ...answered, [key]: true }) } }}>{mail.yes}</button><button type="button" onClick={() => { moment('play-tick'); setAnswered({ ...answered, [key]: false }) }}>{mail.no}</button></nav>
              : <nav><span>{yes ? words.evening.two : mail.no}</span></nav>)}
          </li>
        )
      })}{!list.length && <li className="ul-quiet-line"><p>{mail.none}</p></li>}</ol>
      {trouble && <p className="ul-trouble" role="alert">{trouble}</p>}
    </section>
  )
}
