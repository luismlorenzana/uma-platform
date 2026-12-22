import type { HeroineId } from '@luismlorenzana/uma-engine'
import { useMemo, useState } from 'react'
import { bondOf, hasTier, knowsHer, MAPS, nextWith, weatherOn, whereIs, whoIsAt, type Area, type Sky, type Thread } from '../index.js'
import { hash } from '../dice.js'
import { Face, Said } from './bits.js'
import { say, type Life } from './life.js'
import { useMoments } from './sound.js'

const roll = (...p: (string | number)[]) => hash(...p) / 4294967296
const ROOF = ['#a5324a', '#8a4a2c', '#6d3a4a', '#94602c'], WALL = ['#f0dfb8', '#e2c998', '#d8b98a']

/** A town as you'd see it from the road: a few roofs, a tower, a flag. */
const Skyline = ({ area }: { area: Area }) => (
  <svg viewBox="0 0 160 46" preserveAspectRatio="xMidYMax slice" aria-hidden>
    <path d="M0 46V34Q40 24 80 31T160 28V46Z" fill="#7d9a68" />
    {Array.from({ length: 7 }, (_, i) => { const x = 12 + i * 20 + roll(area.id, i) * 8, h = 12 + roll(area.id, 'h', i) * 13, tower = i === hash(area.id, 'tower') % 5 + 1; return (
      <g key={i}><rect x={x} y={42 - h - (tower ? 9 : 0)} width={tower ? 11 : 17} height={h + (tower ? 13 : 4)} fill={WALL[hash(area.id, i) % 3]} /><path d={tower ? `M${x - 2} ${33 - h}l7.5-11 7.5 11z` : `M${x - 2} ${42 - h}l10.5-8 10.5 8z`} fill={ROOF[hash(area.id, 'r', i) % 4]} />{tower && <path d={`M${x + 5.5} ${22 - h}v-8l7 3-7 3`} fill="#e7c27a" stroke="#7a5a3a" strokeWidth=".8" />}</g>) })}
  </svg>
)

function Country() {
  const hills = ['#a9b48c', '#8aa074', '#6b8759', '#4d6a47']
  return (
    <svg className="ul-street" viewBox="0 0 844 390" preserveAspectRatio="xMidYMax slice" aria-hidden>
      <defs><linearGradient id="ul-dawn" x2="0" y2="1"><stop stopColor="#f0bd80" /><stop offset=".5" stopColor="#f3d3a2" /><stop offset="1" stopColor="#c9c79a" /></linearGradient></defs>
      <rect width="844" height="390" fill="url(#ul-dawn)" /><circle cx="706" cy="62" r="30" fill="#fff4d6" opacity=".95" />
      {hills.map((c, i) => <path key={c} d={`M0 390V${190 + i * 44}${Array.from({ length: 8 }, (_, n) => `Q${n * 120 + 30} ${150 + i * 46 + roll('hill', i, n) * 40} ${(n + 1) * 120} ${184 + i * 44 + roll('dip', i, n) * 18}`).join('')}V390Z`} fill={c} />)}
      <path d="M330 390C360 350 470 352 460 318C450 286 330 292 372 262C430 226 590 262 640 226" fill="none" stroke="#f0ddb0" strokeWidth="12" strokeLinecap="round" /><path d="M330 390C360 350 470 352 460 318C450 286 330 292 372 262C430 226 590 262 640 226" fill="none" stroke="#b98d52" strokeWidth="2" strokeDasharray="7 8" />
    </svg>
  )
}

/** Uma Quest's morning: a town for the day, and one place beside you on the way (LF4). */
export function Crossroads({ it, sky, list, wanted, tell, onWalk, onMeet }: { it: Life; sky: Sky; list: readonly Thread[]; wanted: HeroineId | undefined; tell: (t: Thread) => string; onWalk: (her: HeroineId, to: string) => void; /** Who you came for. */ onMeet: (her: HeroineId) => void }) {
  const { game, name, act, words } = it, state = it.state!, road = words.road!, moment = useMoments(), { areas } = MAPS[game]
  const near = (id: HeroineId) => whereIs(sky, id, state.day, state.part).area
  // Whoever has something for you walks first, then whoever you know best.
  const walkers = useMemo(() => Object.keys(state.bonds).filter((id) => bondOf(state, id).tier && state.cast[id] && !state.visited.includes(id))
    .sort((a, b) => Number(!!nextWith(state, game, b)?.ready) - Number(!!nextWith(state, game, a)?.ready) || bondOf(state, b).steps - bondOf(state, a).steps || (a < b ? -1 : 1)), [state, game])
  const [mate, setMate] = useState<HeroineId | undefined>(walkers[0])
  const [town, setTown] = useState(() => { const t = list.find((x) => 'heroine' in x && x.heroine !== walkers[0]); return t && 'heroine' in t ? near(t.heroine) : areas[0]!.id })
  const general = list.filter((t) => t.kind === 'festival' || t.kind === 'plan'), others = walkers.filter((id) => id !== mate).slice(0, 4)
  const hers = list.find((t) => 'heroine' in t && t.heroine === mate && (t.kind === 'road' || t.kind === 'birthday' || t.kind === 'talk-about'))
  const go = () => { moment('visit-open'); if (mate) { onWalk(mate, town); return }
    // She's why you chose the place, so meeting her is what happens when you get there.
    const why = list.find((t) => 'heroine' in t && t.kind !== 'plan' && near(t.heroine) === town)
    if (act({ type: 'life/go', to: town }) && why && 'heroine' in why) onMeet(why.heroine)
  }
  return (
    <>
      <Country />
      <h2 className="ul-where">{road.ask}{general.length ? general.map((t) => <small key={t.kind}>{tell(t)}</small>) : <small>{words.weather[weatherOn(sky, state.day)]}</small>}</h2>
      <div className="ul-towns">{areas.map((a) => {
        const here = whoIsAt(state, game, a.id).filter((w) => (w.met || w.heroine === wanted) && w.heroine !== mate).slice(0, 4), news = list.find((t) => 'heroine' in t && t.kind !== 'plan' && t.heroine !== mate && near(t.heroine) === a.id)
        return (
          <button key={a.id} type="button" className="ul-town" aria-pressed={town === a.id} onClick={() => { moment('play-tick'); setTown(a.id) }}>
            <Skyline area={a} /><b>{a.name}</b>
            <p data-news={!!news || undefined}>{news ? tell(news) : road.towns[a.id]?.[hash(state.seed, state.day, a.id) % 2]}</p>
            <span>{here.map((w) => knowsHer(state, w.heroine) ? <Face key={w.heroine} id={w.heroine} size={1.75} label={undefined} /> : <span key={w.heroine} className="ul-unknown">?</span>)}</span>
          </button>
        )
      })}</div>
      <div className="ul-beside">
        <small>{road.beside}</small>
        {mate ? <div><Face id={mate} size={3.1} lit={hasTier(bondOf(state, mate).tier, 'dating')} /><p><Said>{hers ? tell(hers) : state.owes?.[mate] ? say(words.wagers![state.owes[mate]], { her: name(mate) }) : say(road.lines[hash(state.seed, state.day, mate) % road.lines.length]!, { her: name(mate) })}</Said></p></div> : <p>{road.nobody}</p>}
        {(others.length > 0 || mate) && <nav>{others.map((id) => <button key={id} type="button" aria-label={name(id)} onClick={() => { moment('play-tick'); setMate(id) }}><Face id={id} size={2.1} /></button>)}{mate && <button type="button" className="ul-alone-go" onClick={() => { moment('play-tick'); setMate(undefined) }}>{road.alone}</button>}</nav>}
      </div>
      <button type="button" className="ul-main ul-set-out" onClick={go}>{road.go}</button>
    </>
  )
}

/** Every evening in Uma Quest ends up in a tavern. */
export const Tavern = () => (
  <svg className="ul-street" viewBox="0 0 844 390" preserveAspectRatio="xMidYMax slice" aria-hidden>
    <defs><linearGradient id="ul-wood" x2="0" y2="1"><stop stopColor="#2c1512" /><stop offset="1" stopColor="#553022" /></linearGradient><radialGradient id="ul-hearth"><stop stopColor="#ffb45a" stopOpacity=".62" /><stop offset="1" stopColor="#ffb45a" stopOpacity="0" /></radialGradient></defs>
    <rect width="844" height="390" fill="url(#ul-wood)" />{Array.from({ length: 15 }, (_, i) => <path key={i} d={`M${i * 60 + roll('pl', i) * 12} 0V300`} stroke="#1c0c0a" strokeOpacity=".5" strokeWidth="2" />)}
    <path d="M0 58H844V70H0z" fill="#1f0f0c" />{[96, 402, 722].map((x) => <g key={x}><path d={`M${x} 70v24`} stroke="#120807" strokeWidth="3" /><path d={`M${x - 11} 94h22l-4 24h-14z`} fill="#ffcf7a" /><circle cx={x} cy="108" r="120" fill="url(#ul-hearth)" /></g>)}
    <rect y="300" width="844" height="90" fill="#26120e" /><circle cx="430" cy="300" r="330" fill="url(#ul-hearth)" />
  </svg>
)
