// A place on the screen: the canvas, a mark over everybody you can talk to, and a name over every door. The marks are real
// buttons, so the place can be played by touch, by keyboard and by a test. Where there's no WebGL, the same buttons stand in a
// list, and nothing in the game is out of reach. It fills whatever it's put in, turned or not.
import { useEffect, useImperativeHandle, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type Ref } from 'react'
import type { Faces, PlaceDesign, PlaceDoor } from '../formats/index.js'
import { seatPeople } from '../formats/index.js'
import type { TierName } from '../look/sceneStage.js'
import { Room } from './room.js'
import { PlaceStage, type PlaceMark, type PlacePerson, type PlaceStageOptions } from './stage.js'

export interface PlaceViewPerson extends PlacePerson {
  name: string
  /** She's here, but there's nothing to say to her now. */
  quiet?: boolean
  /** A word on her mark in place of the dots: `!` for something that matters. */
  mark?: string
}
export interface PlaceViewProps extends Pick<PlaceStageOptions, 'kits' | 'figures' | 'lights' | 'season' | 'weather' | 'tier' | 'onTier' | 'saver' | 'still'> {
  place: PlaceDesign
  /** What it's called, for whoever can't see it. */
  title: string
  part: string
  /** You, for `figures`. */
  walker: string
  people: readonly PlaceViewPerson[]
  /** What a door says: where it goes. */
  doorName: (door: PlaceDoor) => string
  /** The door you came by, or exactly where you stood. */
  through?: string
  at?: { x: number; z: number; faces?: Faces }
  onTalk: (id: string) => void
  onDoor: (door: PlaceDoor) => void
  /** Nothing can be tapped: something's open over it. */
  busy?: boolean
  /** The stage itself, for a save's `where` or a test. Null until it draws, and where it can't. */
  stage?: Ref<PlaceStage | null>
  className?: string
}

const FILL: CSSProperties = { position: 'absolute', inset: 0 }
const MARK: CSSProperties = { position: 'absolute', left: 0, top: 0, minWidth: 44, minHeight: 44, padding: 0, border: 0, background: 'none', color: 'inherit', font: 'inherit', cursor: 'pointer', display: 'grid', placeItems: 'end center', willChange: 'transform', visibility: 'hidden', touchAction: 'manipulation' }
const CHIP: CSSProperties = { display: 'block', padding: '.18em .6em', borderRadius: '1em', background: 'var(--ue-panel, rgb(20 18 26 / .82))', color: 'var(--ue-ink, #fff)', font: '700 .82em/1.35 var(--ue-display, system-ui)', whiteSpace: 'nowrap', boxShadow: '0 1px 4px rgb(0 0 0 / .4)', pointerEvents: 'none' }
/** A door says where it goes once you're this near. Further off, it's only an arrow. */
const NEAR = 6.5
const ARROW = { n: '▲', s: '▼', e: '▶', w: '◀' } as const
const STEP = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] } as const

export function PlaceView(props: PlaceViewProps) {
  const { place, title, part, walker, people, doorName, through, at, busy, className, season, weather } = props
  const canvas = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null), marks = useRef(new Map<string, HTMLButtonElement>()), now = useRef(props), entered = useRef<PlaceDesign | null>(null)
  const [stage, setStage] = useState<PlaceStage | null>(null), [flat, setFlat] = useState(false), [shown, setShown] = useState(false), [near, setNear] = useState('')
  now.current = props
  useImperativeHandle<PlaceStage | null, PlaceStage | null>(props.stage, () => stage, [stage])

  useEffect(() => {
    let made: PlaceStage
    const { lights, tier, saver, still, season, weather } = now.current
    let close = ''
    const all = box.current!, room = new Room(all)
    /** Puts every mark where it goes, and hides what has no room. */
    const arrange = () => {
      const marked = made.marks(), here = marked.filter((m) => m.shown).sort((a, b) => Number(a.kind === 'door') - Number(b.kind === 'door') || a.far - b.far)
      const own = here.flatMap((m) => { const key = `${m.kind}/${m.id}`, el = marks.current.get(key); if (!el) return []; put(el, m, all.clientWidth, all.clientHeight); return [{ key, el }] })
      const wait = room.crowded(own), shown = new Set(own.map(({ key }) => key))
      for (const [key, el] of marks.current) el.style.visibility = shown.has(key) && !wait.has(key) ? 'visible' : 'hidden'
      const by = marked.filter((m) => m.kind === 'door' && m.far < NEAR).map((m) => m.id).join()
      if (by !== close) { close = by; setNear(by) }
    }
    try {
      made = new PlaceStage({
        canvas: canvas.current!, kits: (name, world) => now.current.kits(name, world), figures: (id) => now.current.figures(id), ...(lights && { lights }), ...(season && { season }), ...(weather && { weather }), ...(tier && { tier }), ...(saver && { saver }), ...(still && { still }),
        onTier: (to) => now.current.onTier?.(to), onDoor: (door) => now.current.onDoor(door), onTalk: (id) => now.current.onTalk(id),
        onDraw: () => arrange(),
      })
    } catch { setFlat(true); return }
    setStage(made)
    // Something's been put on the page, or taken off it: the marks make room before anybody sees it.
    const page = new MutationObserver((changes) => { if (changes.some((c) => !all.contains(c.target))) { room.look(); arrange() } })
    page.observe(document.body, { childList: true, subtree: true })
    // A phone can take the canvas back. It's drawn again from the data when it's given again.
    const lost = (e: Event) => { e.preventDefault(); made.stop() }, back = () => made.start(), c = canvas.current!
    c.addEventListener('webglcontextlost', lost); c.addEventListener('webglcontextrestored', back)
    return () => { page.disconnect(); c.removeEventListener('webglcontextlost', lost); c.removeEventListener('webglcontextrestored', back); made.dispose(); setStage(null); entered.current = null }
  }, [])

  // Another place: it goes dark, and comes back when everything in it is ready.
  useEffect(() => {
    if (!stage) return
    let here = true
    setShown(false)
    void stage.enter({ design: place, part: now.current.part, walker, people: now.current.people, ...(through && { through }), ...(at && { at }) }).then((ready) => {
      if (!here || !ready) return
      entered.current = place
      stage.start(); setShown(true)
      // The day may have moved on while it loaded.
      if (now.current.part !== part || now.current.people !== people) void stage.setPart(now.current.part, now.current.people, 0)
    }, (why: unknown) => { if (!here) return; console.error(`The place ${place.id} can't be drawn, so it's a list:`, why); setFlat(true) })
    return () => { here = false }
  }, [stage, place, walker]) // eslint-disable-line react-hooks/exhaustive-deps -- the rest is read as it goes in
  useEffect(() => { if (stage && entered.current === place) void stage.setPart(part, people) }, [stage, part, people]) // eslint-disable-line react-hooks/exhaustive-deps
  // A new season turns the light and repaints the place; the weather changes as it is.
  useEffect(() => { if (stage) void stage.setSeason(season) }, [stage, season])
  useEffect(() => { stage?.setWeather(weather ?? 'clear') }, [stage, weather])

  const { seated } = seatPeople(place, part, people.filter((p) => p.id !== walker)), here = people.filter((p) => seated.has(p.id) && !p.quiet)
  const go = (kind: 'person' | 'door', id: string) => {
    if (busy) return
    if (stage && !flat) void (kind === 'person' ? stage.walkToPerson(id) : stage.walkToDoor(id))
    else if (kind === 'person') props.onTalk(id)
    else { const door = place.doors.find((d) => d.id === id); if (door) props.onDoor(door) }
  }
  const tap = (e: PointerEvent<HTMLCanvasElement>) => {
    if (busy || !shown || !stage || (e.pointerType === 'mouse' && e.button)) return
    // Its own coordinates, so it's right however the page around it is turned.
    const hit = stage.tap(e.nativeEvent.offsetX, e.nativeEvent.offsetY)
    if (hit?.kind === 'person' && people.find((p) => p.id === hit.id)?.quiet) stage.halt()
  }
  const step = (e: KeyboardEvent) => {
    const by = STEP[e.key as keyof typeof STEP], you = stage?.where
    if (!by || !you || busy) return
    e.preventDefault()
    void stage!.walkTo({ x: you.x + by[0] * 1.6, z: you.z + by[1] * 1.6 })
  }
  const set = (key: string) => (el: HTMLButtonElement | null) => { if (el) marks.current.set(key, el); else marks.current.delete(key) }
  const list: CSSProperties = { ...FILL, overflow: 'auto', display: 'flex', flexWrap: 'wrap', gap: '.6em', alignContent: 'center', justifyContent: 'center', padding: '1em' }
  const look = flat ? { minHeight: 44, padding: '.4em 1em' } : MARK
  return (
    <div ref={box} role="group" aria-label={title} className={className} style={{ ...FILL, overflow: 'hidden' }} onKeyDown={step} data-place={place.id} data-ready={shown || flat || undefined}>
      {!flat && <canvas ref={canvas} aria-hidden style={{ ...FILL, width: '100%', height: '100%', touchAction: 'none', opacity: shown ? 1 : 0, transition: props.still ? 'none' : 'opacity .28s' }} onPointerUp={tap} />}
      <div style={flat ? list : { ...FILL, pointerEvents: 'none', opacity: shown && !busy ? 1 : 0, transition: props.still ? 'none' : 'opacity .2s' }} inert={!flat && (!shown || busy) ? true : undefined}>
        {here.map((p) => (
          <button key={p.id} ref={set(`person/${p.id}`)} type="button" aria-label={`Talk to ${p.name}`} style={look} onClick={() => go('person', p.id)}>{flat ? p.name : <Talk word={p.mark} />}</button>
        ))}
        {place.doors.map((d) => (
          <button key={d.id} ref={set(`door/${d.id}`)} type="button" aria-label={`Go to ${doorName(d)}`} style={look} onClick={() => go('door', d.id)}>{flat ? doorName(d) : <span style={CHIP}>{near.split(',').includes(d.id) ? `${ARROW[d.side]} ${doorName(d)}` : ARROW[d.side]}</span>}</button>
        ))}
      </div>
    </div>
  )
}

/** The mark over somebody you can talk to. */
function Talk({ word }: { word?: string }) {
  return <span style={{ ...CHIP, position: 'relative', background: 'var(--ue-accent, #ffd36b)', color: 'var(--ue-on-accent, #2a1c08)', padding: '.05em .55em .12em', letterSpacing: word ? 0 : '.08em' }}>{word ?? '•••'}
    <i aria-hidden style={{ position: 'absolute', left: '50%', bottom: -4, width: 8, height: 8, marginLeft: -4, background: 'inherit', transform: 'rotate(45deg)', zIndex: -1 }} /></span>
}

/** Puts a mark's button where it belongs: its foot over the point, on whole pixels, and whole on the screen. */
function put(el: HTMLElement, { x, y }: PlaceMark, w: number, h: number): void {
  const half = el.offsetWidth / 2, tall = el.offsetHeight
  el.style.pointerEvents = 'auto'
  el.style.transform = `translate(${Math.round(Math.min(Math.max(x, half), w - half))}px, ${Math.round(Math.min(Math.max(y, tall), h))}px) translate(-50%, -100%)`
}
