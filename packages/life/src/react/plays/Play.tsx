import type { HeroineId } from '@luismlorenzana/uma-engine'
import { Picture } from '@luismlorenzana/uma-engine/react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import type { DateKind } from '../../index.js'
import { shuffled } from '../../dice.js'
import type { Life } from '../life.js'
import { useMoments } from '../sound.js'

interface PlayProps { it: Life; her: HeroineId; kind: DateKind; onDone: () => void }

/** Half a minute in your hands (LF13). Seven kinds, three ways to play so far; none can be failed, and none decides her move. */
export function Play(props: PlayProps) {
  const { it, kind, her, onDone } = props, { words, name } = it
  const [on, setOn] = useState(false)
  const Game = kind === 'quiet' || kind === 'dance' ? Quiet : kind === 'walk' || kind === 'night-out' ? Walk : Pass
  return (
    <section className="ul-visit ul-play" data-kind={kind}>
      <Picture slot={{ kind: 'place', subject: `date-${kind}`, look: 'night' }} className="ul-place" /><div className="ul-warm" data-night aria-hidden />
      <Picture slot={{ kind: 'portrait', subject: her, mood: 'happy', look: 'outing' }} className="ul-her" alt={name(her)} />
      {on ? <Game {...props} /> : <button type="button" className="ul-open" autoFocus onClick={() => setOn(true)}><b>{words.kinds[kind].name}</b><p>{words.kinds[kind].line}</p><span className="ul-go">Go on</span></button>}
      <div className="ul-skips"><button type="button" onClick={onDone}>Watch it instead</button></div>
    </section>
  )
}

const hold = ['She’s looking at something. You could ask.', 'You don’t.', '“That one’s mine,” she says, after a while. “The little one, over the gasworks.”', 'Her shoulder finds yours. Neither of you mentions it.']
/** Hold, and say nothing. The longer you hold, the more you see. */
function Quiet({ onDone }: PlayProps) {
  const [held, setHeld] = useState(false), [n, setN] = useState(0), moment = useMoments()
  useEffect(() => { if (!held || n >= 3) return; const t = setTimeout(() => { setN(n + 1); moment(`light-${(n + 1) as 1 | 2 | 3}`) }, 1500); return () => clearTimeout(t) }, [held, n, moment])
  useEffect(() => { if (n < 3) return; const t = setTimeout(onDone, 3400); return () => clearTimeout(t) }, [n, onDone])
  return (
    <>
      <div className="ul-stars" data-n={n} data-held={held || undefined} aria-hidden>{Array.from({ length: 70 }, (_, i) => <i key={i} style={{ left: `${(i * 37.7) % 100}%`, top: `${(i * 23.3) % 72}%`, '--n': i % 9 } as CSSProperties} />)}</div>
      <p className="ul-words" aria-live="polite">{hold[n]}</p>
      <button type="button" className="ul-hold" data-held={held || undefined} autoFocus onPointerDown={() => setHeld(true)} onPointerUp={() => setHeld(false)} onPointerLeave={() => setHeld(false)} onPointerCancel={() => setHeld(false)}
        onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') setHeld(true) }} onKeyUp={() => setHeld(false)}>{n >= 3 ? '…' : 'Hold, and say nothing'}</button>
    </>
  )
}

const CORNERS = [
  { sees: 'She’s slowed down. She’s looking left, where somebody’s hung lanterns in a plum tree.', to: ['Left, under the plum tree', 'Right, by the water'], good: 0, yes: '“I was hoping you’d turn here,” she says. She’s got petals in her hair by the end of it.', no: 'It’s cold by the water. She takes your arm. “My fault, I didn’t *say*,” she says, and keeps it.' },
  { sees: 'There’s music somewhere. Her head’s come up. It’s on the right, down some steps.', to: ['Straight on, it’s late', 'Right, down the steps'], good: 1, yes: 'Four women and an accordion, in a yard no bigger than a tablecloth. Somebody passes you both a chair.', no: 'You get as far as the corner. “Wait,” she says, “wait, listen,” and you both stand there till the song’s done.' },
  { sees: 'Her street’s up on the left. She’s looking very hard at the other way.', to: ['Left, towards her door', 'The other way, once round the block'], good: 1, yes: '“Once round the block,” she agrees, very seriously. You go round it four times.', no: 'She walks slower and slower. It’s a hundred yards, and it takes the two of you a quarter of an hour.' },
]
/** At each corner, follow where her eyes go. */
function Walk({ onDone }: PlayProps) {
  const [n, setN] = useState(0), [went, setWent] = useState<number>(), moment = useMoments(), at = CORNERS[n]!
  const go = (i: number) => { setWent(i); moment(i === at.good ? 'play-good' : 'play-tick') }
  return (
    <>
      <div className="ul-road-map" aria-hidden>{CORNERS.map((_, i) => <i key={i} data-on={i <= n || undefined} />)}</div>
      <p className="ul-words" aria-live="polite">{(went === undefined ? at.sees : went === at.good ? at.yes : at.no).replaceAll('*', '')}</p>
      {went === undefined ? <div className="ul-ways" data-two>{at.to.map((t, i) => <button key={t} type="button" autoFocus={i === 0} onClick={() => go(i)}>{t}</button>)}</div>
        : <button type="button" className="ul-hold" autoFocus onClick={() => { if (n === 2) onDone(); else { setN(n + 1); setWent(undefined) } }}>{n === 2 ? 'Here’s her door' : 'On you go'}</button>}
    </>
  )
}

const THINGS = ['salt', 'spoon', 'onion', 'butter', 'pan', 'lid'] as const
const ART: Record<(typeof THINGS)[number], ReactSvg> = {
  salt: <><path d="M9 11h14l3 17H6z" fill="#f6efdf" /><path d="M8 5h16v6H8z" fill="#9db0ba" /><path d="M12 8h1M16 8h1M20 8h1" stroke="#4a5a63" strokeWidth="2" /></>,
  spoon: <><ellipse cx="11" cy="9" rx="6" ry="7" fill="#c9a06a" /><path d="M14 14l11 14" stroke="#c9a06a" strokeWidth="4" strokeLinecap="round" /></>,
  onion: <><path d="M16 4c1 5 11 7 11 15a11 9 0 0 1-22 0c0-8 10-10 11-15z" fill="#d98f4e" /><path d="M16 8c-4 6-4 14 0 19M16 8c4 6 4 14 0 19" stroke="#a8622c" fill="none" strokeWidth="1.4" /></>,
  butter: <><path d="M4 14l6-5h18v10l-5 5H4z" fill="#ffd968" /><path d="M4 14h19v10M23 14l5-5" stroke="#d9a62e" fill="none" strokeWidth="1.6" /></>,
  pan: <><circle cx="13" cy="17" r="10" fill="#3f474d" /><circle cx="13" cy="17" r="7" fill="#59646b" /><path d="M22 13l8-5" stroke="#8a5a3a" strokeWidth="4" strokeLinecap="round" /></>,
  lid: <><path d="M3 22a13 11 0 0 1 26 0z" fill="#b9c6cc" /><circle cx="16" cy="9" r="3" fill="#8a5a3a" /><path d="M3 22h26v3H3z" fill="#8fa0a8" /></>,
}
type ReactSvg = React.JSX.Element
/** Pass each other what's needed. The wrong thing is a joke, not a mistake. */
function Pass({ it, her, onDone }: PlayProps) {
  const moment = useMoments(), [order] = useState(() => shuffled(THINGS, it.state!.seed, it.state!.day, her).slice(0, 5)), [n, setN] = useState(0), [oops, setOops] = useState(''), done = n >= order.length
  const pile = useRef(shuffled(THINGS, it.state!.day, 'pile')).current
  useEffect(() => { if (!done) return; moment('visit-lands'); const t = setTimeout(onDone, 2600); return () => clearTimeout(t) }, [done]) // eslint-disable-line react-hooks/exhaustive-deps -- once, at the end
  const give = (thing: (typeof THINGS)[number]) => { if (done) return; if (thing === order[n]) { moment('play-good'); setOops(''); setN(n + 1) } else { moment('play-tick'); setOops(thing) } }
  return (
    <>
      <p className="ul-words" aria-live="polite">{done ? '“And *that*,” she says, “is what I call a pair of hands.” There’s butter on her nose. You decide not to mention it yet.'.replaceAll('*', '')
        : oops ? `“That’s ${/^[aeiou]/.test(oops) ? 'an' : oops === 'salt' || oops === 'butter' ? 'the' : 'a'} ${oops}, love. ${order[n]![0]!.toUpperCase()}${order[n]!.slice(1)}.”` : `“${order[n]![0]!.toUpperCase()}${order[n]!.slice(1)}!”`}</p>
      <div className="ul-things">{pile.map((t) => <button key={t} type="button" onClick={() => give(t)} disabled={done} data-want={!done && t === order[n] && !!oops || undefined} aria-label={t}><svg viewBox="0 0 32 32">{ART[t]}</svg><small>{t}</small></button>)}</div>
      <span className="ul-count">{order.map((_, i) => <i key={i} data-on={i < n || undefined} />)}</span>
    </>
  )
}
