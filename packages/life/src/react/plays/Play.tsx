import type { HeroineId } from '@luismlorenzana/uma-engine'
import { Picture, useGame } from '@luismlorenzana/uma-engine/react'
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { dateGroup, datePicture, today } from '../../wardrobe.js'
import type { DateKind } from '../../index.js'
import { roll, shuffled } from '../../dice.js'
import { Said } from '../bits.js'
import { say, type Life } from '../life.js'
import { useMoments } from '../sound.js'

interface PlayProps { it: Life; her: HeroineId; kind: DateKind; onDone: () => void }

/** Half a minute in your hands. Seven kinds, and a way to play each; none can be failed, and none decides her move. */
export function Play(props: PlayProps) {
  const { art } = useGame()
  const { it, kind, her, onDone } = props, { words, name } = it
  const state = it.state!, night = state.evening!
  const card = state.cast[her]?.dates?.find(d => d.n === night.date)
  const slot = datePicture(art, her, night.dateLook ?? dateGroup(card, state.cast[her]?.work), today(state, her) ?? 'outing')
  const [on, setOn] = useState(false)
  const Game = kind === 'quiet' ? Quiet : kind === 'dance' ? Dance : kind === 'night-out' ? Stalls : kind === 'walk' ? Walk : kind === 'contest' ? Throw : Pass
  return (
    <section className="ul-visit ul-play" data-kind={kind}>
      {slot.kind === 'splash' ? <Picture slot={slot} className="ul-place" alt={name(her)} /> : <>
        <Picture slot={{ kind: 'place', subject: `date-${kind}`, look: 'night' }} className="ul-place" />
        <Picture slot={slot} className="ul-her" alt={name(her)} />
      </>}
      <div className="ul-warm" data-night aria-hidden />
      {on ? <Game {...props} /> : <button type="button" className="ul-open" autoFocus onClick={() => setOn(true)}><b>{words.kinds[kind].name}</b><p>{words.kinds[kind].line}</p><span className="ul-go">Go on</span></button>}
      <div className="ul-skips"><button type="button" onClick={onDone}>Watch it instead</button></div>
    </section>
  )
}

/** Hold, and say nothing. The longer you hold, the more you see. */
function Quiet({ it, onDone }: PlayProps) {
  const { hold } = it.words.plays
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

/** You lead for three steps, then she does. There's no wrong foot: she catches you. */
function Dance({ it, her, onDone }: PlayProps) {
  const { dance, last } = it.words.plays, { seed, day } = it.state!, moment = useMoments(), [n, setN] = useState(0), [at, setAt] = useState(1), [off, setOff] = useState(false)
  const hers = useMemo(() => [0, 1, 2, 3].map((i) => Math.floor(roll(seed, day, her, 'step', i) * 3)), [seed, day, her]), leading = n < 3, over = n >= 7, want = leading || over ? undefined : hers[n - 3]
  const step = (i: number) => {
    if (over) return
    const wrong = want !== undefined && i !== want
    setAt(want ?? i); setOff(wrong); setN(n + 1); moment(wrong ? 'play-tick' : (`light-${((n % 4) + 1) as 1 | 2 | 3 | 4}`))
  }
  useEffect(() => { if (over) moment('visit-lands') }, [over]) // eslint-disable-line react-hooks/exhaustive-deps -- once, at the end
  return (
    <>
      <p className="ul-words" aria-live="polite"><Said>{over ? dance.done : off ? 'Wrong foot. She’s got you. She goes the way you went.' : leading ? dance.lead : dance.follow}</Said></p>
      <div className="ul-floor" data-at={at} aria-hidden><i /><i /></div>
      {over ? <button type="button" className="ul-hold" autoFocus onClick={onDone}>{last}</button>
        : <div className="ul-steps">{dance.steps.map((name, i) => <button key={name} type="button" data-want={want === i || undefined} onClick={() => step(i)}>{name}</button>)}</div>}
      {!over && <span className="ul-count">{Array.from({ length: 7 }, (_, i) => <i key={i} data-on={i < n || undefined} />)}</span>}
    </>
  )
}

/** Three coins, six stalls, and one picture to take home. */
function Stalls({ it, her, onDone }: PlayProps) {
  const { stalls, last } = it.words.plays, { seed, day } = it.state!, moment = useMoments(), order = useMemo(() => shuffled(stalls.list.map((_, i) => `${i}`), seed, day, her, 'stalls').map((i) => stalls.list[Number(i)]!), [stalls, seed, day, her])
  const [been, setBeen] = useState<number[]>([]), [shot, setShot] = useState<number>(), names = { her: it.name(her) }, spent = been.length >= 3, [framing, setFraming] = useState(false)
  const line = shot !== undefined ? stalls.shots[shot]![1] : framing ? stalls.picture : been.length ? order[been.at(-1)!]![1] : stalls.ask
  return (
    <>
      <p className="ul-words" aria-live="polite"><Said>{say(line, names)}</Said></p>
      {shot !== undefined ? <button type="button" className="ul-hold" autoFocus onClick={onDone}>{last}</button>
        : framing ? <div className="ul-ways">{stalls.shots.map(([name], i) => <button key={name} type="button" onClick={() => { moment('play-good'); setShot(i) }}>{name}</button>)}</div>
          : spent ? <button type="button" className="ul-hold" autoFocus onClick={() => setFraming(true)}>One more thing</button>
            : <div className="ul-stalls">{order.map(([name], i) => <button key={name} type="button" disabled={been.includes(i)} onClick={() => { moment('play-good'); setBeen([...been, i]) }}>{name}</button>)}</div>}
      {!framing && <span className="ul-count">{[0, 1, 2].map((i) => <i key={i} data-on={i >= been.length || undefined} />)}</span>}
    </>
  )
}

/** At each corner, follow where her eyes go. */
function Walk({ it, onDone }: PlayProps) {
  const { corners, last } = it.words.plays, [n, setN] = useState(0), [went, setWent] = useState<number>(), moment = useMoments(), at = corners[n]!
  const go = (i: number) => { setWent(i); moment(i === at.good ? 'play-good' : 'play-tick') }
  return (
    <>
      <div className="ul-road-map" aria-hidden>{corners.map((_, i) => <i key={i} data-on={i <= n || undefined} />)}</div>
      <p className="ul-words" aria-live="polite">{(went === undefined ? at.sees : went === at.good ? at.yes : at.no).replaceAll('*', '')}</p>
      {went === undefined ? <div className="ul-ways" data-two>{at.to.map((t, i) => <button key={t} type="button" autoFocus={i === 0} onClick={() => go(i)}>{t}</button>)}</div>
        : <button type="button" className="ul-hold" autoFocus onClick={() => { if (n === 2) onDone(); else { setN(n + 1); setWent(undefined) } }}>{n === 2 ? last : 'On you go'}</button>}
    </>
  )
}

/** Three each, at a board that won't keep still. You can lose, and it's the better story. */
function Throw({ it, her, onDone }: PlayProps) {
  const { settings, words, name } = it, { seed, day } = it.state!, moment = useMoments(), marker = useRef<HTMLElement>(null)
  const [mine, setMine] = useState<number[]>([]), over = mine.length >= 3
  const hers = useMemo(() => [0, 1, 2].map((i) => 1 + Math.floor(roll(seed, day, her, 'throw', i) * 3)), [seed, day, her])
  const sum = (list: readonly number[]) => list.reduce((a, b) => a + b, 0), won = sum(mine) > sum(hers)
  useEffect(() => { if (over) moment(won ? 'visit-lands' : 'visit-fine') }, [over]) // eslint-disable-line react-hooks/exhaustive-deps -- once, at the end
  const go = () => {
    if (over) return
    const at = marker.current?.getBoundingClientRect(), bar = marker.current?.parentElement?.getBoundingClientRect()
    const off = settings.still || !at || !bar?.width ? 0.1 : Math.abs((at.left + at.width / 2 - bar.left) / bar.width - 0.5) * 2
    const points = off < 0.16 ? 3 : off < 0.42 ? 2 : off < 0.75 ? 1 : 0
    moment(points > 1 ? 'play-good' : 'play-tick'); setMine([...mine, points])
  }
  const mark = (points: number, i: number, who: string) => { const a = roll(seed, day, who, i) * 6.28, d = [54, 38, 22, 5][points]!; return <circle key={who + i} cx={60 + d * Math.cos(a)} cy={60 + d * Math.sin(a)} r="5" data-of={who} /> }
  return (
    <>
      <p className="ul-words" aria-live="polite"><Said>{over ? (won ? words.plays.wins : words.plays.loses) : mine.length ? `${['Wide. She’s very kind about it.', 'It’s on the board.', 'Good one. She’s stopped smiling.', 'Dead centre. “*Oh*,” she says.'][mine.at(-1)!]!} She throws ${['a one', 'a two', 'a three'][hers[mine.length - 1]! - 1]}.` : 'Three each. You first. She’s cracking her knuckles.'}</Said></p>
      <svg className="ul-board" viewBox="0 0 120 120" aria-hidden>{[58, 44, 28, 11].map((r, i) => <circle key={r} cx="60" cy="60" r={r} data-ring={i} />)}{mine.map((m, i) => mark(m, i, 'you'))}{hers.slice(0, mine.length).map((m, i) => mark(m, i, 'her'))}</svg>
      <p className="ul-score"><span>You <b>{sum(mine)}</b></span><span>{name(her)} <b>{sum(hers.slice(0, mine.length))}</b></span></p>
      {over ? <button type="button" className="ul-hold" autoFocus onClick={onDone}>{it.words.plays.last}</button>
        : <button type="button" className="ul-hold ul-throw" autoFocus onClick={go}><span className="ul-sweep"><i ref={marker} /></span>Throw</button>}
    </>
  )
}

const KITCHEN = ['salt', 'spoon', 'onion', 'butter', 'pan', 'lid'] as const, TOOLS = ['spanner', 'tape', 'torch', 'bolt', 'fuse', 'rag'] as const
type Thing = (typeof KITCHEN)[number] | (typeof TOOLS)[number]
const ART: Record<Thing, ReactSvg> = {
  salt: <><path d="M9 11h14l3 17H6z" fill="#f6efdf" /><path d="M8 5h16v6H8z" fill="#9db0ba" /><path d="M12 8h1M16 8h1M20 8h1" stroke="#4a5a63" strokeWidth="2" /></>,
  spoon: <><ellipse cx="11" cy="9" rx="6" ry="7" fill="#c9a06a" /><path d="M14 14l11 14" stroke="#c9a06a" strokeWidth="4" strokeLinecap="round" /></>,
  onion: <><path d="M16 4c1 5 11 7 11 15a11 9 0 0 1-22 0c0-8 10-10 11-15z" fill="#d98f4e" /><path d="M16 8c-4 6-4 14 0 19M16 8c4 6 4 14 0 19" stroke="#a8622c" fill="none" strokeWidth="1.4" /></>,
  butter: <><path d="M4 14l6-5h18v10l-5 5H4z" fill="#ffd968" /><path d="M4 14h19v10M23 14l5-5" stroke="#d9a62e" fill="none" strokeWidth="1.6" /></>,
  pan: <><circle cx="13" cy="17" r="10" fill="#3f474d" /><circle cx="13" cy="17" r="7" fill="#59646b" /><path d="M22 13l8-5" stroke="#8a5a3a" strokeWidth="4" strokeLinecap="round" /></>,
  lid: <><path d="M3 22a13 11 0 0 1 26 0z" fill="#b9c6cc" /><circle cx="16" cy="9" r="3" fill="#8a5a3a" /><path d="M3 22h26v3H3z" fill="#8fa0a8" /></>,
  spanner: <><path d="M10 12L24 27" stroke="#9fb0ba" strokeWidth="5" strokeLinecap="round" /><path d="M4 9a7 7 0 0 0 12 5a7 7 0 0 0-1-10l-3 5-4 0z" fill="#9fb0ba" /></>,
  tape: <><circle cx="15" cy="16" r="11" fill="#c94f6d" /><circle cx="15" cy="16" r="5" fill="#f2e6d2" /><path d="M15 27h14v-4H22" fill="#c94f6d" /></>,
  torch: <><path d="M4 13h13l5-4v14l-5-4H4z" fill="#4f6b7d" /><path d="M23 10l7-3v18l-7-3z" fill="#ffe08a" opacity=".85" /><path d="M9 11v3" stroke="#ffcf5a" strokeWidth="3" /></>,
  bolt: <><path d="M8 5h16l3 6-3 5H8l-3-5z" fill="#a9b7bf" /><path d="M12 16h8v12h-8z" fill="#8596a0" /><path d="M12 20h8M12 24h8" stroke="#5d6d77" strokeWidth="1.6" /></>,
  fuse: <><rect x="8" y="9" width="16" height="14" rx="3" fill="#bfe4ea" /><path d="M3 12h5v8H3zM24 12h5v8h-5z" fill="#c9a14a" /><path d="M8 16c4-5 5 5 8 0s4 5 8 0" stroke="#d0563c" fill="none" strokeWidth="1.8" /></>,
  rag: <path d="M5 8c6-4 9 3 13 0s8 0 9 3c1 5-3 7-1 13-5 4-8-1-12 1s-8 1-9-3c-1-5 2-8 0-14z" fill="#e0a052" />,
}
type ReactSvg = React.JSX.Element
/** Pass each other what's needed. The wrong thing is a joke, not a mistake. */
function Pass({ it, her, kind, onDone }: PlayProps) {
  const moment = useMoments(), things: readonly Thing[] = kind === 'table' ? KITCHEN : TOOLS, [order] = useState(() => shuffled(things, it.state!.seed, it.state!.day, her).slice(0, 5)), [n, setN] = useState(0), [oops, setOops] = useState(''), done = n >= order.length
  const pile = useRef(shuffled(things, it.state!.day, 'pile')).current
  useEffect(() => { if (!done) return; moment('visit-lands'); const t = setTimeout(onDone, 2600); return () => clearTimeout(t) }, [done]) // eslint-disable-line react-hooks/exhaustive-deps -- once, at the end
  const give = (thing: Thing) => { if (done) return; if (thing === order[n]) { moment('play-good'); setOops(''); setN(n + 1) } else { moment('play-tick'); setOops(thing) } }
  return (
    <>
      <p className="ul-words" aria-live="polite">{done ? it.words.plays.passed.replaceAll('*', '')
        : oops ? `“That’s ${/^[aeiou]/.test(oops) ? 'an' : ['salt', 'butter', 'tape'].includes(oops) ? 'the' : 'a'} ${oops}, love. ${order[n]![0]!.toUpperCase()}${order[n]!.slice(1)}.”` : `“${order[n]![0]!.toUpperCase()}${order[n]!.slice(1)}!”`}</p>
      <div className="ul-things">{pile.map((t) => <button key={t} type="button" onClick={() => give(t)} disabled={done} data-want={!done && t === order[n] && !!oops || undefined} aria-label={t}><svg viewBox="0 0 32 32">{ART[t]}</svg><small>{t}</small></button>)}</div>
      <span className="ul-count">{order.map((_, i) => <i key={i} data-on={i < n || undefined} />)}</span>
    </>
  )
}
