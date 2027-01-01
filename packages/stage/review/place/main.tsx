// The sample place, to walk: three doors, five people, three looks, and what it costs. `pnpm --filter @luismlorenzana/uma-stage
// place`, then http://127.0.0.1:4412/?kit=city&part=day. Add `&tier=high`, `&still=1`, `&turned=1` or `&flat=1`, and for walking around,
// `&followers=2`, `&stick=1`, `&pin=park` and `&map=1`. The people are stand-ins.
import { StrictMode, useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { standIn } from '@stand-in-art'
import { drawnKit, PlaceView, SAMPLE_PEOPLE, samplePlaces, sheetFigure, type KitTheme, type PlaceStage } from '../../src/place/index.js'

const ask = new URLSearchParams(location.search), KITS = ['city', 'kingdom', 'ship'] as const, PARTS = ['morning', 'day', 'dusk', 'night'] as const
const GAME = { city: 'farm', kingdom: 'quest', ship: 'cyberpunk' } as const
const NAMES: Record<string, string> = { a: 'Ada', b: 'Bea', c: 'Cleo', d: 'Dot', e: 'Etta' }
const figureOf = (kit: KitTheme) => async (id: string) => {
  const art = standIn({ kind: 'sprite', subject: `sample-${id}`, game: GAME[kit] }), img = new Image()
  img.src = art.url
  await img.decode()
  return sheetFigure(img, art.sheet!)
}
if (ask.get('flat')) HTMLCanvasElement.prototype.getContext = (() => null) as never

function App() {
  const [kit, setKit] = useState((ask.get('kit') ?? 'city') as KitTheme), [part, setPart] = useState(ask.get('part') ?? 'day'), [at, setAt] = useState<{ id: string; through?: string }>({ id: ask.get('at') ?? 'corner' }), [said, setSaid] = useState(''), [cost, setCost] = useState('')
  const followers = useMemo(() => Array.from({ length: Number(ask.get('followers') ?? 0) }, (_, i) => `party-${i + 1}`), []), pin = ask.get('pin'), [seen, setSeen] = useState(['corner'])
  useEffect(() => { if (!seen.includes(at.id)) setSeen([...seen, at.id]) }, [at.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const stage = useRef<PlaceStage | null>(null), places = useMemo(() => samplePlaces(kit), [kit]), place = places.find((p) => p.id === at.id)!, here = at.id === 'corner' ? SAMPLE_PEOPLE : SAMPLE_PEOPLE.slice(0, at.id === 'cafe' ? 3 : 2)
  const people = useMemo(() => here.map((id) => ({ id, name: NAMES[id]!, ...(id === 'c' && { mark: '!' }) })), [at.id]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const t = setInterval(() => { const c = stage.current?.cost(); if (c) setCost(`${c.fps} fps · ${c.calls} draws · ${Math.round(c.triangles / 1000)}k triangles · ${Math.round(c.gpuMB)} MB · ${c.tier}${c.over.length ? ` · OVER: ${c.over.join(', ')}` : ''}`) }, 1000); return () => clearInterval(t) }, [])
  useEffect(() => { Object.assign(window, { stage, places, go: (id: string, through?: string) => setAt({ id, ...(through && { through }) }), light: setPart, dress: setKit }) })
  return <>
    <PlaceView key={kit} stage={stage} place={place} title={at.id} part={part} walker="you" people={people} kits={(name) => drawnKit(name as KitTheme)} figures={figureOf(kit)} followers={followers} stick={!!ask.get('stick')} {...(pin && { pin: { door: pin } })} {...(ask.get('map') && { mapped: { places, seen, here: at.id } })} tier={(ask.get('tier') ?? 'medium') as 'medium'} still={!!ask.get('still')} busy={!!said}
      {...(at.through && { through: at.through })} doorName={(d) => (d.to.place === 'corner' ? 'the corner' : `the ${d.to.place}`)} onDoor={(d) => setAt({ id: d.to.place, through: d.to.door })} onTalk={(id) => setSaid(`“Hello.” That's ${NAMES[id]}.`)} />
    {said && <button className="said" onClick={() => setSaid('')}>{said}</button>}
    <div className="bar">{KITS.map((k) => <button key={k} aria-pressed={k === kit} onClick={() => setKit(k)}>{k}</button>)}{PARTS.map((p) => <button key={p} aria-pressed={p === part} onClick={() => setPart(p)}>{p}</button>)}<output>{cost}</output></div>
  </>
}
// A phone held upright: the page is turned, as the games' shell turns it.
if (ask.get('turned')) Object.assign(document.getElementById('app')!.style, { position: 'absolute', width: '100vh', height: '100vw', left: '100vw', top: 0, transform: 'rotate(90deg)', transformOrigin: '0 0' })
createRoot(document.getElementById('app')!).render(<StrictMode><App /></StrictMode>)
