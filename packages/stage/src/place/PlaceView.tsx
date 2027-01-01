// A place on the screen: the canvas, a mark over everybody you can talk to, and a name over every door. The marks are real
// buttons, so the place can be played by touch, by keyboard and by a test. Where there's no WebGL, the same buttons stand in a
// list, and nothing in the game is out of reach. It fills whatever it's put in, turned or not. A game may add, each on its own:
// those walking behind you, a bubble over one of you, a stick and an action button, a pin at the screen's edge, a map of the places
// you've seen, and word of who's within reach.
import { useEffect, useImperativeHandle, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type Ref } from 'react'
import type { Faces, PlaceDesign, PlaceDoor } from '../formats/index.js'
import { seatPeople } from '../formats/index.js'
import type { TierName } from '../look/sceneStage.js'
import { edgePin, roadMap } from './map.js'
import { Room } from './room.js'
import { PlaceStage, type PlaceMark, type PlacePerson, type PlaceStageOptions } from './stage.js'

export interface PlaceViewPerson extends PlacePerson {
  name: string
  /** She's here, but there's nothing to say to her now. */
  quiet?: boolean
  /** A word on her mark in place of the dots: `!` for something that matters. */
  mark?: string
}
export interface PlaceViewProps extends Pick<PlaceStageOptions, 'kits' | 'figures' | 'lights' | 'tier' | 'onTier' | 'saver' | 'still'> {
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
  /** Those walking behind you in line, by figure id (drawn with `figures`), in order. They stop when you do, never stand in
   * anybody's way, and come through a door with you. */
  followers?: readonly string[]
  /** A short line over you or one with you. It never takes a tap, and it fades after three seconds or when the next one comes. */
  bubble?: { who: string; text: string } | null
  /** A stick under the left thumb, wherever it lands on the left half, and one button on the right for the nearest person or door
   * within reach. Tapping to go still works. */
  stick?: boolean
  /** What the action button says it'll do. Her name, or `doorName`, when it's left out. */
  actionName?: (target: { person: string } | { door: PlaceDoor }) => string
  /** A pin on the screen's edge pointing at a spot or a door while it's off the screen. */
  pin?: { spot: string } | { door: string }
  /** A small map button that opens the places seen so far. */
  mapped?: { places: readonly PlaceDesign[]; seen: readonly string[]; here: string }
  /** You've come within reach of somebody (her id), or left it (null). */
  onNear?: (id: string | null) => void
}

const FILL: CSSProperties = { position: 'absolute', inset: 0 }
const MARK: CSSProperties = { position: 'absolute', left: 0, top: 0, minWidth: 44, minHeight: 44, padding: 0, border: 0, background: 'none', color: 'inherit', font: 'inherit', cursor: 'pointer', display: 'grid', placeItems: 'end center', willChange: 'transform', visibility: 'hidden', touchAction: 'manipulation' }
const CHIP: CSSProperties = { display: 'block', padding: '.18em .6em', borderRadius: '1em', background: 'var(--ue-panel, rgb(20 18 26 / .82))', color: 'var(--ue-ink, #fff)', font: '700 .82em/1.35 var(--ue-display, system-ui)', whiteSpace: 'nowrap', boxShadow: '0 1px 4px rgb(0 0 0 / .4)', pointerEvents: 'none' }
/** A door says where it goes once you're this near. Further off, it's only an arrow. */
const NEAR = 6.5
const ARROW = { n: '▲', s: '▼', e: '▶', w: '◀' } as const
const STEP = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] } as const
/** How far a thumb moves before it's the stick and not a tap, and how far the stick goes, in CSS pixels. */
const DRAG = 12, STICK = 44
/** How long a bubble stays. */
export const BUBBLE_MS = 3000
const EDGE = { left: 'max(16px, env(safe-area-inset-left))', right: 'max(16px, env(safe-area-inset-right))', top: 'max(16px, env(safe-area-inset-top))', bottom: 'max(16px, env(safe-area-inset-bottom))' } as const
const ROUND: CSSProperties = { position: 'absolute', minWidth: 44, minHeight: 44, border: 0, borderRadius: 22, padding: '0 1em', background: 'var(--ue-panel, rgb(20 18 26 / .82))', color: 'var(--ue-ink, #fff)', font: '700 .9em/1 var(--ue-display, system-ui)', boxShadow: '0 1px 4px rgb(0 0 0 / .4)', pointerEvents: 'auto', cursor: 'pointer', touchAction: 'manipulation' }
const SAYING: CSSProperties = { ...CHIP, position: 'absolute', left: 0, top: 0, maxWidth: '16em', whiteSpace: 'normal', textAlign: 'center', background: 'var(--ue-paper, #fffaf0)', color: 'var(--ue-paper-ink, #2a1c08)', visibility: 'hidden', willChange: 'transform' }

export function PlaceView(props: PlaceViewProps) {
  const { place, title, part, walker, people, doorName, through, at, busy, className, followers, bubble, stick, pin, mapped } = props
  const canvas = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null), marks = useRef(new Map<string, HTMLButtonElement>()), now = useRef(props), entered = useRef<PlaceDesign | null>(null)
  const [stage, setStage] = useState<PlaceStage | null>(null), [flat, setFlat] = useState(false), [shown, setShown] = useState(false), [near, setNear] = useState('')
  const saying = useRef<HTMLDivElement>(null), pinned = useRef<HTMLDivElement>(null), thumb = useRef<{ id: number; x: number; y: number; live: boolean } | null>(null)
  const [said, setSaid] = useState<{ who: string; text: string; fading?: true } | null>(null), [act, setAct] = useState<{ person: string } | { door: PlaceDoor } | null>(null), [knob, setKnob] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null), [map, setMap] = useState(false)
  const frozen = busy || map
  now.current = props
  useImperativeHandle<PlaceStage | null, PlaceStage | null>(props.stage, () => stage, [stage])

  useEffect(() => {
    let made: PlaceStage
    const { lights, tier, saver, still } = now.current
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
      const w = all.clientWidth, h = all.clientHeight, said = saying.current, pinEl = pinned.current, p = now.current
      // The bubble over whoever said it.
      if (said) { const head = made.headOf(said.dataset.who ?? ''); if (head?.shown) { put(said, head, w, h); said.style.pointerEvents = 'none'; said.style.visibility = 'visible' } else said.style.visibility = 'hidden' }
      // The pin, at the edge, only while what it points at is off the screen.
      if (pinEl && p.pin) { const at = made.pinAt(p.pin), edge = at && edgePin(at, w, h); pinEl.style.visibility = edge ? 'visible' : 'hidden'; if (edge) pinEl.style.transform = `translate(${Math.round(edge.x)}px, ${Math.round(edge.y)}px) translate(-50%, -50%) rotate(${edge.angle}rad)` }
      // The action button: the nearest within reach that there's something to do about.
      if (p.stick) {
        const quiet = new Set(p.people.filter((x) => x.quiet).map((x) => x.id)), t = made.target((id) => quiet.has(id) || !p.people.some((x) => x.id === id)), key = t ? ('person' in t ? `person/${t.person}` : `door/${t.door.id}`) : ''
        if (key !== target) { target = key; setAct(t) }
      }
    }
    let target = ''
    try {
      made = new PlaceStage({
        canvas: canvas.current!, kits: (name) => now.current.kits(name), figures: (id) => now.current.figures(id), ...(lights && { lights }), ...(tier && { tier }), ...(saver && { saver }), ...(still && { still }),
        onTier: (to) => now.current.onTier?.(to), onDoor: (door) => now.current.onDoor(door), onTalk: (id) => now.current.onTalk(id), onNear: (id) => now.current.onNear?.(id),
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
    void stage.enter({ design: place, part: now.current.part, walker, people: now.current.people, ...(through && { through }), ...(at && { at }), ...(now.current.followers && { followers: now.current.followers }) }).then((ready) => {
      if (!here || !ready) return
      entered.current = place
      stage.start(); setShown(true)
      // The day may have moved on while it loaded.
      if (now.current.part !== part || now.current.people !== people) void stage.setPart(now.current.part, now.current.people, 0)
    }, (why: unknown) => { if (!here) return; console.error(`The place ${place.id} can't be drawn, so it's a list:`, why); setFlat(true) })
    return () => { here = false }
  }, [stage, place, walker]) // eslint-disable-line react-hooks/exhaustive-deps -- the rest is read as it goes in
  useEffect(() => { if (stage && entered.current === place) void stage.setPart(part, people) }, [stage, part, people]) // eslint-disable-line react-hooks/exhaustive-deps
  const line = followers?.join() ?? ''
  useEffect(() => { if (stage && entered.current === place) void stage.setFollowers(now.current.followers ?? []) }, [stage, line]) // eslint-disable-line react-hooks/exhaustive-deps
  // A bubble stays three seconds, or until the next.
  useEffect(() => {
    setSaid(bubble ? { who: bubble.who, text: bubble.text } : null)
    if (!bubble) return
    const fade = setTimeout(() => setSaid((was) => was && { ...was, fading: true }), BUBBLE_MS - 300), gone = setTimeout(() => setSaid(null), BUBBLE_MS)
    return () => { clearTimeout(fade); clearTimeout(gone) }
  }, [bubble?.who, bubble?.text]) // eslint-disable-line react-hooks/exhaustive-deps
  // Nothing's pushed while something's open over it.
  useEffect(() => { if (frozen && thumb.current) { thumb.current = null; setKnob(null); stage?.steer(null) } }, [frozen, stage])
  const seenMap = useMemo(() => (map && mapped ? roadMap(mapped) : null), [map, mapped])

  const { seated } = seatPeople(place, part, people.filter((p) => p.id !== walker)), here = people.filter((p) => seated.has(p.id) && !p.quiet)
  const go = (kind: 'person' | 'door', id: string) => {
    if (busy) return
    if (stage && !flat) void (kind === 'person' ? stage.walkToPerson(id) : stage.walkToDoor(id))
    else if (kind === 'person') props.onTalk(id)
    else { const door = place.doors.find((d) => d.id === id); if (door) props.onDoor(door) }
  }
  const tap = (e: PointerEvent<HTMLCanvasElement>) => {
    const held = thumb.current
    if (held && held.id === e.pointerId) { thumb.current = null; if (held.live) { setKnob(null); stage?.steer(null); return } }
    if (frozen || !shown || !stage || (e.pointerType === 'mouse' && e.button)) return
    // Its own coordinates, so it's right however the page around it is turned.
    const hit = stage.tap(e.nativeEvent.offsetX, e.nativeEvent.offsetY)
    if (hit?.kind === 'person' && people.find((p) => p.id === hit.id)?.quiet) stage.halt()
  }
  // The stick: a thumb down on the left half, and dragged. Let go, and she stops.
  const press = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!stick || frozen || !shown || !stage || (e.pointerType === 'mouse' && e.button)) return
    const x = e.nativeEvent.offsetX, y = e.nativeEvent.offsetY
    if (x > (e.currentTarget.clientWidth || 0) / 2) return
    thumb.current = { id: e.pointerId, x, y, live: false }
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }
  const drag = (e: PointerEvent<HTMLCanvasElement>) => {
    const held = thumb.current
    if (!held || held.id !== e.pointerId || !stage) return
    const dx = e.nativeEvent.offsetX - held.x, dy = e.nativeEvent.offsetY - held.y, far = Math.hypot(dx, dy)
    if (!held.live && far < DRAG) return
    held.live = true
    const k = far > STICK ? STICK / far : 1
    setKnob({ x: held.x, y: held.y, dx: dx * k, dy: dy * k })
    stage.steer({ x: dx / STICK, y: dy / STICK })
  }
  const letGo = (e: PointerEvent<HTMLCanvasElement>) => { const held = thumb.current; if (held?.id === e.pointerId) { thumb.current = null; setKnob(null); stage?.steer(null) } }
  const doIt = () => {
    if (frozen || !act) return
    if ('person' in act) { stage?.faceTo(act.person); props.onTalk(act.person) } else props.onDoor(act.door)
  }
  const actName = act && (props.actionName?.(act) ?? ('person' in act ? people.find((p) => p.id === act.person)?.name ?? act.person : doorName(act.door)))
  const step = (e: KeyboardEvent) => {
    const by = STEP[e.key as keyof typeof STEP], you = stage?.where
    if (!by || !you || busy) return
    e.preventDefault()
    void stage!.walkTo({ x: you.x + by[0] * 1.6, z: you.z + by[1] * 1.6 })
  }
  const set = (key: string) => (el: HTMLButtonElement | null) => { if (el) marks.current.set(key, el); else marks.current.delete(key) }
  const list: CSSProperties = { ...FILL, overflow: 'auto', display: 'flex', flexWrap: 'wrap', gap: '.6em', alignContent: 'center', justifyContent: 'center', padding: '1em' }
  const look = flat ? { minHeight: 44, padding: '.4em 1em' } : MARK
  const standing = stage?.where
  return (
    <div ref={box} role="group" aria-label={title} className={className} style={{ ...FILL, overflow: 'hidden' }} onKeyDown={step} data-place={place.id} data-ready={shown || flat || undefined}>
      {!flat && <canvas ref={canvas} aria-hidden style={{ ...FILL, width: '100%', height: '100%', touchAction: 'none', opacity: shown ? 1 : 0, transition: props.still ? 'none' : 'opacity .28s' }} onPointerUp={tap}
        {...(stick && { onPointerDown: press, onPointerMove: drag, onPointerCancel: letGo })} />}
      <div style={flat ? list : { ...FILL, pointerEvents: 'none', opacity: shown && !frozen ? 1 : 0, transition: props.still ? 'none' : 'opacity .2s' }} inert={!flat && (!shown || frozen) ? true : undefined}>
        {flat && said && <p role="status" style={{ flexBasis: '100%', margin: 0, textAlign: 'center' }}>{said.text}</p>}
        {here.map((p) => (
          <button key={p.id} ref={set(`person/${p.id}`)} type="button" aria-label={`Talk to ${p.name}`} style={look} onClick={() => go('person', p.id)}>{flat ? p.name : <Talk word={p.mark} />}</button>
        ))}
        {place.doors.map((d) => (
          <button key={d.id} ref={set(`door/${d.id}`)} type="button" aria-label={`Go to ${doorName(d)}`} style={look} onClick={() => go('door', d.id)}>{flat ? doorName(d) : <span style={CHIP}>{near.split(',').includes(d.id) ? `${ARROW[d.side]} ${doorName(d)}` : ARROW[d.side]}</span>}</button>
        ))}
        {!flat && said && <div ref={saying} role="status" data-who={said.who} style={{ ...SAYING, opacity: said.fading ? 0 : 1, transition: props.still ? 'none' : 'opacity .3s' }}>{said.text}</div>}
        {!flat && pin && <div ref={pinned} aria-hidden data-place-pin style={{ position: 'absolute', left: 0, top: 0, width: 28, height: 28, borderRadius: 14, display: 'grid', placeItems: 'center', background: 'var(--ue-accent, #ffd36b)', color: 'var(--ue-on-accent, #2a1c08)', font: '700 14px/1 system-ui', boxShadow: '0 1px 4px rgb(0 0 0 / .4)', visibility: 'hidden' }}>▶</div>}
        {!flat && knob && <div aria-hidden data-place-stick style={{ position: 'absolute', left: knob.x - 48, top: knob.y - 48, width: 96, height: 96, borderRadius: 48, background: 'rgb(255 255 255 / .16)', border: '2px solid rgb(255 255 255 / .5)' }}>
          <div style={{ position: 'absolute', left: 26 + knob.dx, top: 26 + knob.dy, width: 44, height: 44, borderRadius: 22, background: 'rgb(255 255 255 / .7)' }} /></div>}
        {!flat && stick && act && <button type="button" data-place-action aria-label={actName ?? ''} style={{ ...ROUND, right: EDGE.right, bottom: EDGE.bottom, minWidth: 88 }} onClick={doIt}>{actName}</button>}
        {!flat && mapped && <button type="button" data-place-map aria-label="Map" aria-expanded={map} style={{ ...ROUND, right: EDGE.right, top: EDGE.top }} onClick={() => setMap(true)}>Map</button>}
      </div>
      {flat && mapped && <button type="button" data-place-map aria-label="Map" aria-expanded={map} style={{ ...ROUND, right: EDGE.right, top: EDGE.top }} onClick={() => setMap(true)}>Map</button>}
      {seenMap && <RoadMapSheet map={seenMap} title={title} you={standing ?? null} onClose={() => setMap(false)} />}
    </div>
  )
}

/** The mark over somebody you can talk to. */
function Talk({ word }: { word?: string }) {
  return <span style={{ ...CHIP, position: 'relative', background: 'var(--ue-accent, #ffd36b)', color: 'var(--ue-on-accent, #2a1c08)', padding: '.05em .55em .12em', letterSpacing: word ? 0 : '.08em' }}>{word ?? '•••'}
    <i aria-hidden style={{ position: 'absolute', left: '50%', bottom: -4, width: 8, height: 8, marginLeft: -4, background: 'inherit', transform: 'rotate(45deg)', zIndex: -1 }} /></span>
}

/** The map of the places seen so far: their floors, where you are, and the way back to the place. */
function RoadMapSheet({ map, title, you, onClose }: { map: ReturnType<typeof roadMap>; title: string; you: { x: number; z: number } | null; onClose: () => void }) {
  const { box } = map, here = map.places.find((p) => p.here)
  return (
    <div role="dialog" aria-label="Map" style={{ ...FILL, display: 'grid', placeItems: 'center', background: 'rgb(8 8 12 / .72)', padding: '2em' }}>
      <svg viewBox={`${box.x - 1} ${box.z - 1} ${box.w + 2} ${box.d + 2}`} role="img" aria-label={`The places you've seen, and you in ${title}`} style={{ maxWidth: '100%', maxHeight: '80%', width: '100%' }}>
        {map.places.map((p) => <g key={p.id} data-place={p.id} transform={`translate(${p.x} ${p.z})`} opacity={p.here ? 1 : 0.7}>
          {p.floor.map((r, i) => <rect key={i} x={r.x} y={r.z} width={r.w} height={1} fill="var(--ue-map-floor, #d8cfb8)" />)}
          {p.here && <rect x={-0.5} y={-0.5} width={p.w + 1} height={p.d + 1} fill="none" stroke="var(--ue-accent, #ffd36b)" strokeWidth={0.4} />}
        </g>)}
        {here && you && <circle data-you cx={here.x + you.x} cy={here.z + you.z} r={0.9} fill="var(--ue-accent, #ffd36b)" stroke="#2a1c08" strokeWidth={0.25} />}
      </svg>
      <button type="button" aria-label="Close the map" style={{ ...ROUND, right: EDGE.right, top: EDGE.top }} onClick={onClose}>✕</button>
    </div>
  )
}

/** Puts a mark's button where it belongs: its foot over the point, on whole pixels, and whole on the screen. */
function put(el: HTMLElement, { x, y }: Pick<PlaceMark, 'x' | 'y'>, w: number, h: number): void {
  const half = el.offsetWidth / 2, tall = el.offsetHeight
  el.style.pointerEvents = 'auto'
  el.style.transform = `translate(${Math.round(Math.min(Math.max(x, half), w - half))}px, ${Math.round(Math.min(Math.max(y, tall), h))}px) translate(-50%, -100%)`
}
