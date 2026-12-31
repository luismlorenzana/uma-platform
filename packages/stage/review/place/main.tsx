// The sample place, to walk: three doors, five people, four looks, and what it costs. `pnpm --filter @luismlorenzana/uma-stage
// place`, then http://127.0.0.1:4412/?kit=city&part=day. Add `&biome=shore`, `&season=winter`, `&weather=snow`, `&tier=high`, `&still=1`,
// `&turned=1` or `&flat=1`. The people are stand-ins.
import { StrictMode, useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { standIn } from '@stand-in-art'
import { drawnKit, KIT_BIOMES, PLACE_SEASONS, PLACE_WEATHERS, PlaceView, SAMPLE_PEOPLE, samplePlaces, sheetFigure, type KitTheme, type PlaceStage, type PlaceWeather, type Season } from '../../src/place/index.js'

const ask = new URLSearchParams(location.search), KITS = ['city', 'kingdom', 'ship', 'planet'] as const, PARTS = ['morning', 'day', 'dusk', 'night'] as const
const GAME = { city: 'farm', kingdom: 'quest', ship: 'cyberpunk', planet: 'cyberpunk' } as const
const NAMES: Record<string, string> = { a: 'Ada', b: 'Bea', c: 'Cleo', d: 'Dot', e: 'Etta' }
const figureOf = (kit: KitTheme) => async (id: string) => {
  const art = standIn({ kind: 'sprite', subject: `sample-${id}`, game: GAME[kit] }), img = new Image()
  img.src = art.url
  await img.decode()
  return sheetFigure(img, art.sheet!)
}
if (ask.get('flat')) HTMLCanvasElement.prototype.getContext = (() => null) as never

function App() {
  const [kit, setKit] = useState((ask.get('kit') ?? 'city') as KitTheme), [part, setPart] = useState(ask.get('part') ?? 'day'), [biome, setBiome] = useState(ask.get('biome') ?? ''), [season, setSeason] = useState((ask.get('season') ?? undefined) as Season | undefined), [weather, setWeather] = useState((ask.get('weather') ?? 'clear') as PlaceWeather), [at, setAt] = useState<{ id: string; through?: string }>({ id: ask.get('at') ?? 'corner' }), [said, setSaid] = useState(''), [cost, setCost] = useState('')
  const stage = useRef<PlaceStage | null>(null), places = useMemo(() => samplePlaces(kit), [kit]), place = places.find((p) => p.id === at.id)!, here = at.id === 'corner' ? SAMPLE_PEOPLE : SAMPLE_PEOPLE.slice(0, at.id === 'cafe' ? 3 : 2)
  const people = useMemo(() => here.map((id) => ({ id, name: NAMES[id]!, ...(id === 'c' && { mark: '!' }) })), [at.id]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const t = setInterval(() => { const c = stage.current?.cost(); if (c) setCost(`${c.fps} fps · ${c.calls} draws · ${Math.round(c.triangles / 1000)}k triangles · ${Math.round(c.gpuMB)} MB · ${c.tier}${c.over.length ? ` · OVER: ${c.over.join(', ')}` : ''}`) }, 1000); return () => clearInterval(t) }, [])
  useEffect(() => { Object.assign(window, { stage, places, go: (id: string, through?: string) => setAt({ id, ...(through && { through }) }), light: setPart, dress: setKit, season: setSeason, weather: setWeather }) })
  const biomes = Object.keys(KIT_BIOMES[kit])
  return <>
    <PlaceView key={`${kit}/${biome}`} stage={stage} place={place} title={at.id} part={part} walker="you" people={people} kits={(name, world) => drawnKit(name as KitTheme, { ...world, ...(biome && { biome }) })} figures={figureOf(kit)} {...(season && { season })} weather={weather} tier={(ask.get('tier') ?? 'medium') as 'medium'} still={!!ask.get('still')} busy={!!said}
      {...(at.through && { through: at.through })} doorName={(d) => (d.to.place === 'corner' ? 'the corner' : `the ${d.to.place}`)} onDoor={(d) => setAt({ id: d.to.place, through: d.to.door })} onTalk={(id) => setSaid(`“Hello.” That's ${NAMES[id]}.`)} />
    {said && <button className="said" onClick={() => setSaid('')}>{said}</button>}
    <div className="bar">{KITS.map((k) => <button key={k} aria-pressed={k === kit} onClick={() => { setKit(k); setBiome('') }}>{k}</button>)}{PARTS.map((p) => <button key={p} aria-pressed={p === part} onClick={() => setPart(p)}>{p}</button>)}<output>{cost}</output></div>
    <div className="bar top">{biomes.map((b) => <button key={b} aria-pressed={b === biome} onClick={() => setBiome(b === biome ? '' : b)}>{b}</button>)}{PLACE_SEASONS.map((s) => <button key={s} aria-pressed={s === season} onClick={() => setSeason(s === season ? undefined : s)}>{s}</button>)}{PLACE_WEATHERS.map((w) => <button key={w} aria-pressed={w === weather} onClick={() => setWeather(w)}>{w}</button>)}</div>
  </>
}
// A phone held upright: the page is turned, as the games' shell turns it.
if (ask.get('turned')) Object.assign(document.getElementById('app')!.style, { position: 'absolute', width: '100vh', height: '100vw', left: '100vw', top: 0, transform: 'rotate(90deg)', transformOrigin: '0 0' })
createRoot(document.getElementById('app')!).render(<StrictMode><App /></StrictMode>)
