// A place you walk, on this phone: uma-stage's sample, with three doors and five stand-in people, in the three games' looks. The
// phone test walks it by itself for three minutes, at the tier the stage picks for the phone, and saves the numbers with the
// look's (`/api/look/runs`, as the scene `place`).
import { FrameRecorder, TIERS, type TierName } from '@luismlorenzana/uma-stage/look'
import { drawnKit, overBudget, PLACE_BUDGET, PlaceView, SAMPLE_PEOPLE, samplePlaces, sheetFigure, type KitTheme, type PlaceStage } from '@luismlorenzana/uma-stage/place'
import { standIn } from '@luismlorenzana/uma-stand-in-art'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { request } from '../../api/client'
import { PLACE_ROUND, placeSeconds } from './plan'

const LOOKS: Record<KitTheme, { name: string; game: 'farm' | 'quest' | 'cyberpunk' }> = { city: { name: 'City', game: 'farm' }, kingdom: { name: 'Kingdom', game: 'quest' }, ship: { name: 'Ship', game: 'cyberpunk' } }
const PARTS = ['morning', 'day', 'dusk', 'night'] as const
const NAMES: Record<string, string> = { a: 'Ada', b: 'Bea', c: 'Cleo', d: 'Dot', e: 'Etta' }
const pill = 'rounded-full px-3 py-1.5 text-[13px] font-medium backdrop-blur transition-colors', on = 'bg-white text-black', off = 'bg-black/55 text-white'
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

interface Result { fps: number; low: number; ms95: number; held: number; tier: TierName; calls: number; triangles: number; gpuMB: number; over: string[] }

export default function PlaceScreen() {
  const [kit, setKit] = useState<KitTheme>('city'), [part, setPart] = useState<string>('day'), [at, setAt] = useState<{ id: string; through?: string }>({ id: 'corner' }), [said, setSaid] = useState('')
  const [left, setLeft] = useState<number | null>(null), [result, setResult] = useState<Result | null>(null), [sent, setSent] = useState(''), [fps, setFps] = useState(0), [upright, setUpright] = useState(false)
  const stage = useRef<PlaceStage | null>(null), run = useRef<{ startedAt: string; body: object } | null>(null), live = useRef(true)
  const places = useMemo(() => samplePlaces(kit), [kit]), place = places.find((p) => p.id === at.id)!
  const people = useMemo(() => SAMPLE_PEOPLE.slice(0, at.id === 'corner' ? 5 : at.id === 'cafe' ? 3 : 2).map((id) => ({ id, name: NAMES[id]! })), [at.id])
  useEffect(() => {
    live.current = true
    const look = () => setUpright(innerHeight > innerWidth), meter = setInterval(() => { const c = stage.current?.cost(); if (c) setFps(Math.round(c.fps)) }, 1000)
    look(); addEventListener('resize', look)
    return () => { live.current = false; clearInterval(meter); removeEventListener('resize', look) }
  }, [])

  /** Round the place and back, for as long as it takes. What it measures is frames, as they're drawn. */
  async function test() {
    const startedAt = new Date().toISOString(), seconds = placeSeconds(location.search), rec = new FrameRecorder()
    setResult(null); setSent(''); setSaid(''); setAt({ id: 'corner' }); setLeft(seconds)
    const lock = await (navigator as Navigator & { wakeLock?: { request(type: 'screen'): Promise<{ release(): Promise<void> }> } }).wakeLock?.request('screen').catch(() => null)
    await wait(2000)
    let last = 0, going = true
    const frame = (now: number) => { if (last) rec.push(now - last); last = now; if (going) requestAnimationFrame(frame) }
    requestAnimationFrame(frame)
    for (let i = 0; live.current && rec.elapsed < seconds; i++) {
      const [x, z] = PLACE_ROUND[i % PLACE_ROUND.length]!
      // The light turns as it goes round, for that's the dearest thing a place does.
      if (i % PLACE_ROUND.length === 0) setPart(PARTS[(i / PLACE_ROUND.length + 1) % PARTS.length]!)
      await Promise.race([stage.current?.walkTo({ x, z }), wait(8000)])
      await wait(300)
      setLeft(Math.max(0, Math.ceil(seconds - rec.elapsed)))
    }
    going = false
    await lock?.release().catch(() => undefined)
    const s = stage.current
    if (!live.current || !s) return
    const sum = rec.summary(), cost = s.cost(), gpu = s.core.stats().gpu
    setLeft(null)
    setResult({ fps: sum.fps, low: sum.fpsLow, ms95: sum.msP95, held: sum.sustained30, tier: cost.tier, calls: cost.calls, triangles: cost.triangles, gpuMB: cost.gpuMB, over: overBudget({ calls: cost.calls, triangles: cost.triangles, gpuMB: cost.gpuMB, frameMs: sum.msP95 }) })
    run.current = { startedAt, body: { version: 1, startedAt, scene: 'place', camera: 'follow', device: { userAgent: navigator.userAgent, width: innerWidth, height: innerHeight, pixelRatio: devicePixelRatio }, load: { ms: 0, bytes: null },
      tiers: [{ tier: cost.tier, summary: { ...sum }, seconds: rec.seconds().map((x) => [x.frames, x.worstMs]), stats: { calls: cost.calls, triangles: cost.triangles, gpuMB: cost.gpuMB, textures: gpu.textures } }], note: `${kit}, ${seconds} s` } }
  }
  async function send(heat: 'cool' | 'warm' | 'hot') {
    if (!run.current) return
    setSent('Saving the run…')
    await request('/api/look/runs', { method: 'POST', body: JSON.stringify({ ...run.current.body, heat }) }).then(() => setSent('Saved. Thank you: Claude reads it from here.'), (e: unknown) => setSent(e instanceof Error ? e.message : String(e)))
  }

  const testing = left !== null
  return (
    <div className="fixed inset-0 z-50 bg-black text-white">
      <PlaceView key={kit} stage={stage} place={place} title={at.id} part={part} walker="you" people={people} kits={(name) => drawnKit(name as KitTheme)} busy={!!said || testing || !!result} {...(at.through && { through: at.through })}
        figures={async (id) => { const art = standIn({ kind: 'sprite', subject: `sample-${id}`, game: LOOKS[kit].game }), img = new Image(); img.src = art.url; await img.decode(); return sheetFigure(img, art.sheet!) }}
        doorName={(d) => `the ${d.to.place}`} onDoor={(d) => setAt({ id: d.to.place, through: d.to.door })} onTalk={(id) => setSaid(`Hello from ${NAMES[id]}.`)} />
      <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-wrap items-center gap-2 p-3" style={{ paddingTop: 'max(12px, env(safe-area-inset-top))', paddingLeft: 'max(12px, env(safe-area-inset-left))' }}>
        <div className="pointer-events-auto contents">
          <Link to="/" className={`pointer-events-auto ${pill} ${off}`}>‹ Home</Link>
          <a href="/look" className={`pointer-events-auto ${pill} ${off}`}>The look slice</a>
          <span className={`${pill} ${off} tabular-nums`}>{fps} fps</span>
          {testing ? <span className={`${pill} bg-amber-300 text-black tabular-nums`}>Walking by itself: {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')} left. Leave the phone alone.</span> : !result && <>
            {(Object.keys(LOOKS) as KitTheme[]).map((k) => <button key={k} className={`pointer-events-auto ${pill} ${kit === k ? on : off}`} onClick={() => { setKit(k); setAt({ id: 'corner' }) }}>{LOOKS[k].name}</button>)}
            {PARTS.map((p) => <button key={p} className={`pointer-events-auto ${pill} ${part === p ? on : off}`} onClick={() => setPart(p)}>{p[0]!.toUpperCase() + p.slice(1)}</button>)}
            <button className={`pointer-events-auto ${pill} bg-amber-300 text-black`} onClick={() => void test()}>Run the phone test ({Math.round(placeSeconds(location.search) / 60 * 10) / 10} minutes)</button>
          </>}
          {upright && !testing && <span className={`${pill} ${off}`}>Turn the phone sideways for the full frame.</span>}
        </div>
      </div>
      {said && <button className={`absolute bottom-8 left-1/2 -translate-x-1/2 ${pill} ${on}`} onClick={() => setSaid('')}>{said}</button>}
      {result && (
        <div className="absolute inset-x-0 bottom-0 bg-black/80 p-4 text-[13px] tabular-nums backdrop-blur" style={{ paddingBottom: 'max(16px, env(safe-area-inset-bottom))' }}>
          <p className="mb-2 font-semibold">{result.over.length ? `Over budget: ${result.over.join(', ')}.` : `In budget: ${Math.round(1000 / PLACE_BUDGET.frameMs)} frames a second held.`}</p>
          <p className="mb-3 text-white/80">{result.fps} fps, {result.low} at its slowest, {result.ms95} ms for 95 frames in 100, 30 held {Math.round(result.held * 100)}% of the time. {TIERS[result.tier].label}, {result.calls} draws, {Math.round(result.gpuMB)} MB.</p>
          {sent ? <p className="mb-2 font-semibold">{sent}</p> : <div className="flex flex-wrap items-center gap-2"><span className="font-semibold">How warm is the phone?</span>{(['cool', 'warm', 'hot'] as const).map((h) => <button key={h} className={`${pill} ${on}`} onClick={() => void send(h)}>{h[0]!.toUpperCase() + h.slice(1)}</button>)}</div>}
          {sent && <button className={`${pill} ${on} mt-1`} onClick={() => { setResult(null); setSent('') }}>Back to the place</button>}
        </div>
      )}
    </div>
  )
}
