import type { Game } from '@luismlorenzana/uma-engine'
import type { Area, DayPart, Spot } from '../index.js'
import type { Weather } from '../world.js'
import { hash } from '../dice.js'

// A quarter's own street, drawn from its places, so every one of them is somewhere you can picture. Real maps take over
// through the art slots when they land.
const W = 844, H = 390
const WALLS = ['#e6cfa7', '#c99b77', '#efe0c0', '#b7c0b4', '#dfb993', '#cfae94'], ROOFS = ['#a5563c', '#5a6d62', '#7b5a78', '#8e4a3a', '#4f6b76', '#7a4a3f'], AWNINGS = ['#c4553d', '#3f7a63', '#c98b2e', '#5d6fa3']
const SKY: Record<DayPart, [string, string, string]> = { first: ['#9fbcc6', '#dcdcc8', '#f6deb0'], second: ['#7fb0cf', '#bcd8dc', '#f2e6c4'], evening: ['#232c4e', '#6d5474', '#e59a63'] }
const GREY: [string, string, string] = ['#8a9ba4', '#b4bdb8', '#d6d0bc']

const roll = (...p: (string | number)[]) => hash(...p) / 4294967296
/** Where each place stands on the street, as a share of its width. The screen puts its people there. */
export const spotX = (area: Area, id: string): number => { const i = Math.max(0, area.spots.findIndex((s) => s.id === id)); return 0.365 + (i * 0.525) / Math.max(1, area.spots.length - 1) }

// Uma Quest's are timbered, with banners for awnings.
const PLASTER = ['#f0e0bd', '#e6cfa0', '#efd9b4', '#dcc296'], TILES = ['#9c3b45', '#7c4630', '#6b3f55', '#8a5a34']
function House({ spot, x, area, night, old }: { spot: Spot; x: number; area: string; night: boolean; old: boolean }) {
  const h = hash(area, spot.id), w = 92 + (h % 22), tall = 108 + ((h >>> 5) % 56), y = 268 - tall, left = x - w / 2
  if (!spot.indoors) return (
    // Somewhere open: a wall, a tree and a lamp.
    <g>
      <path d={`M${left - 8} 268v-30h${w + 16}v30z`} fill="#8f8672" /><path d={`M${left - 8} 238h${w + 16}v5h${-w - 16}z`} fill="#b5ab92" />
      <path d={`M${x + 22} 268v-74`} stroke="#5d4632" strokeWidth="7" /><g fill={night ? '#33503f' : '#5f8a5b'}><circle cx={x + 22} cy={170} r={34} /><circle cx={x - 2} cy={186} r={24} /><circle cx={x + 48} cy={188} r={23} /></g>
    </g>
  )
  return (
    <g>
      <rect x={left} y={y} width={w} height={tall} fill={old ? PLASTER[h % 4] : WALLS[h % WALLS.length]} />{old && <path d={`M${left + 3} ${y}V268M${left + w - 3} ${y}V268M${left} ${y + 6}H${left + w}M${left} ${y + tall * 0.42}H${left + w}M${left + 4} ${y + 8}L${left + w * 0.33} ${y + tall * 0.42}M${left + w - 4} ${y + 8}L${left + w * 0.67} ${y + tall * 0.42}`} stroke="#5d3a26" strokeWidth="5" fill="none" />}<rect x={left} y={y} width={w * 0.22} height={tall} fill="#000" opacity=".07" />
      <path d={`M${left - 7} ${y}L${x} ${y - w * 0.4}L${left + w + 7} ${y}Z`} fill={old ? TILES[(h >>> 3) % 4] : ROOFS[(h >>> 3) % ROOFS.length]} /><path d={`M${x} ${y - w * 0.4}L${left + w + 7} ${y}H${x + w * 0.12}Z`} fill="#000" opacity=".12" />
      {Array.from({ length: Math.floor((tall - 56) / 27) * 3 }, (_, i) => <rect key={i} x={left + 13 + (i % 3) * ((w - 38) / 2)} y={y + 13 + Math.floor(i / 3) * 27} width="12" height="16" rx="1.5" fill={roll(spot.id, i) < (night ? 0.85 : 0.35) ? '#ffd98a' : '#5d6f7c'} />)}
      <rect x={left + 9} y={246} width={w - 18} height={22} fill={night ? '#ffdf9b' : '#f3d9a2'} opacity=".9" />
      {old && (spot.table || spot.work) && <path d={`M${x - 13} 222h26v26l-13 9l-13-9z`} fill={AWNINGS[(h >>> 7) % 4 === 1 ? 1 : 0]} stroke="#e7c27a" strokeWidth="2" />}
      {!old && (spot.table || spot.work) && <><path d={`M${left + 3} 228h${w - 6}l6 16h${-w - 6}z`} fill={AWNINGS[(h >>> 7) % AWNINGS.length]} />{Array.from({ length: Math.floor(w / 18) }, (_, i) => <path key={i} d={`M${left + 8 + i * 18} 228h8l2 16h-9z`} fill="#fff6e2" opacity=".85" />)}</>}
    </g>
  )
}

export function Street({ area, part, weather, seed, game }: { area: Area; part: DayPart; weather: Weather; seed: number; game: Game }) {
  const old = game === 'quest'
  const night = part === 'evening', dull = !night && (weather === 'rain' || weather === 'snow'), [a, b, c] = dull ? GREY : SKY[part]
  return (
    <svg className="ul-street" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" aria-hidden>
      <defs><linearGradient id="ul-sky" x2="0" y2="1"><stop stopColor={a} /><stop offset=".55" stopColor={b} /><stop offset="1" stopColor={c} /></linearGradient>
        <radialGradient id="ul-lamp"><stop stopColor="#ffd98a" stopOpacity={night ? 0.55 : 0.22} /><stop offset="1" stopColor="#ffd98a" stopOpacity="0" /></radialGradient></defs>
      <rect width={W} height={H} fill="url(#ul-sky)" />
      {night && Array.from({ length: 46 }, (_, i) => <circle key={i} cx={roll('s', i) * W} cy={roll('t', i) * 140} r={0.5 + roll('r', i)} fill="#fff" opacity={0.3 + roll('o', i) * 0.6} />)}
      {!night && !dull && <circle cx={part === 'first' ? 250 : 690} cy="70" r="24" fill="#fff4d2" opacity=".9" />}
      <g fill={night ? '#3a3f5c' : '#93a5a3'}>{Array.from({ length: 27 }, (_, i) => { const x = i * 33 - 10, h = 46 + roll(area.id, 'far', i) * 76; return <path key={i} d={`M${x} ${236 - h}l17-13l17 13v${h + 10}h-34z`} opacity={0.5 + roll('fo', i) * 0.32} /> })}</g>
      {area.spots.map((s) => <House key={s.id} spot={s} x={spotX(area, s.id) * W} area={area.id} night={night} old={old} />)}
      <path d={`M0 268H${W}V${H}H0Z`} fill={night ? '#4b4452' : weather === 'snow' ? '#d9dcd8' : old ? '#b89b6c' : '#a79a84'} /><path d={`M0 268H${W}v8H0z`} opacity=".14" /><path d={old ? `M0 326Q210 318 422 327T844 324M0 346Q210 338 422 347T844 344` : `M0 330H${W}M0 342H${W}`} stroke={old ? '#7a5c36' : '#3b3a38'} strokeOpacity=".45" strokeWidth={old ? 4 : 2} fill="none" />
      {[0.275, 0.4525, 0.6275, 0.8025, 0.965].map((x) => <g key={x}><path d={`M${x * W} 300V222`} stroke="#2f3431" strokeWidth="3" /><circle cx={x * W} cy="218" r="30" fill="url(#ul-lamp)" /><circle cx={x * W} cy="218" r="6" fill="#ffd98a" /></g>)}
      {(weather === 'rain' || weather === 'snow') && <g className="ul-falls" data-snow={weather === 'snow' || undefined}>{Array.from({ length: 80 }, (_, i) => weather === 'snow'
        ? <circle key={i} cx={roll(seed, 'x', i) * W} cy={roll(seed, 'y', i) * H} r={1 + roll(seed, 'z', i) * 1.6} fill="#fff" opacity=".85" />
        : <path key={i} d={`M${roll(seed, 'x', i) * W} ${roll(seed, 'y', i) * H}l-5 15`} stroke="#dbe8ee" strokeOpacity=".42" strokeWidth="1.2" />)}</g>}
    </svg>
  )
}
