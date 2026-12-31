// The clash player: one blow cut to as still pictures, the same in every game (pillars F2, F3). Everything moves by transform and
// opacity alone, the pictures are decoded before it starts, the game's 3D stage rests while it plays, and a tap ends it.
import { useEffect, useImperativeHandle, useRef, useState, type CSSProperties, type Ref } from 'react'
import type { ArtSlot } from '../art.js'
import { CLASH_TIME, clashPictures, clashShown, type Clash, type ClashHit } from '../battle.js'
import { placeholder } from '../resolver.js'
import { useGame } from './context.js'
import { ready } from './portrait.js'

/** How many decoded pictures stay ready: a blow and its answer, and a few more. */
const KEEP = 8
/** The most targets drawn: the rest of a sweep are in its numbers, not its picture. */
const MOST = 3
/** The pictures a clash shows: the one who strikes, and the first few she hits. */
const picturesOf = (clash: Clash) => clashPictures(clash).slice(0, 1 + MOST)
/** The longest a clash waits for a picture. A slower one shows the drawn card, and the fight never waits on a file. */
const WAIT = 300
/** Shown on the targets, in English unless the game says otherwise. */
export interface ClashWords { miss: string; weak: string; crit: string; broke: string; down: string }
const WORDS: ClashWords = { miss: 'Miss', weak: 'Weak', crit: 'Critical', broke: 'Break', down: 'Down' }

export interface ClashCutHandle {
  /** Plays a clash after any before it. Resolves when it ends, when it's tapped, or at once when the setting hides it. */
  play(clash: Clash): Promise<void>
  /** Decodes a clash's pictures now, so it starts the moment it's played. */
  warm(clash: Clash): Promise<void>
  /** Ends the one playing. */
  skip(): void
}
export interface ClashCutProps {
  ref?: Ref<ClashCutHandle>
  /** The game's 3D stage: paused while clashes play, resumed after the last. */
  stage?: { pause(): void; resume(): void }
  words?: Partial<ClashWords>
}

interface Shown { src: string; standIn: boolean }
interface Playing { clash: Clash; shown: Shown[]; n: number; done: () => void }
const wait = (ms: number) => new Promise<null>((resolve) => setTimeout(() => resolve(null), ms))
const share = (x: number) => Math.min(1, Math.max(0, x))

/**
 * Mount it once over a fight, and play each blow through its handle: `await cut.current.play(clash)`. It fills its nearest
 * positioned box. Pictures come from the game's resolver, approved art first and stand-ins after, like `Picture`.
 */
export function ClashCut({ ref, stage, words }: ClashCutProps) {
  const game = useGame()
  const live = useRef({ game, stage })
  live.current = { game, stage }
  const kept = useRef(new Map<string, { shown: Shown; image: HTMLImageElement }>())
  const line = useRef<Promise<void>>(Promise.resolve())
  const waiting = useRef(0)
  const paused = useRef(false)
  const gone = useRef(false)
  const playing = useRef<Playing | null>(null)
  const count = useRef(0)
  const [now, setNow] = useState<Playing | null>(null)

  const load = async (slot: ArtSlot): Promise<Shown> => {
    const { art, files } = live.current.game, picture = art.resolve(slot), had = kept.current.get(picture.url)
    if (had) { kept.current.delete(picture.url); kept.current.set(picture.url, had); return had.shown }
    try {
      const src = await ready(files, picture), image = new Image()
      image.src = src
      await image.decode?.()
      const shown = { src, standIn: picture.source === 'stand-in' }
      kept.current.set(picture.url, { shown, image })
      if (kept.current.size > KEEP) kept.current.delete(kept.current.keys().next().value!)
      return shown
    } catch {
      return { src: placeholder(slot).url, standIn: true }
    }
  }
  const quick = (slot: ArtSlot): Promise<Shown> => {
    const picture = live.current.game.art.resolve(slot)
    return Promise.race([load(slot), wait(WAIT).then((): Shown => picture.signed ? { src: placeholder(slot).url, standIn: true } : { src: picture.url, standIn: picture.source === 'stand-in' })])
  }
  const rest = () => { if (paused.current && (!waiting.current || gone.current)) { paused.current = false; live.current.stage?.resume() } }
  const show = async (clash: Clash) => {
    try {
      const shown = await Promise.all(picturesOf(clash).map(quick))
      if (gone.current) return
      if (!paused.current) { paused.current = true; live.current.stage?.pause() }
      await new Promise<void>((resolve) => {
        const timer = setTimeout(() => done(), CLASH_TIME[clash.size])
        const done = () => { clearTimeout(timer); if (playing.current === mine) { playing.current = null; if (!gone.current) setNow(null) } resolve() }
        const mine: Playing = { clash, shown, n: ++count.current, done }
        playing.current = mine
        setNow(mine)
      })
    } finally {
      waiting.current--
      rest()
    }
  }
  const handle: ClashCutHandle = {
    play: (clash) => {
      if (gone.current || !clashShown(clash, live.current.game.settings?.splashes ?? 'full')) return Promise.resolve()
      waiting.current++
      const job = line.current.then(() => show(clash))
      line.current = job.catch(() => undefined)
      return job
    },
    warm: async (clash) => { await Promise.all(picturesOf(clash).map(load)) },
    skip: () => playing.current?.done(),
  }
  useImperativeHandle(ref, () => handle)
  useEffect(() => {
    if (!now) return
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); now.done() } }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [now])
  // Put away mid-blow, it still finishes for whoever's waiting, nothing after it plays, and the stage goes on.
  useEffect(() => {
    gone.current = false
    return () => { gone.current = true; playing.current?.done(); rest() }
  }, [])
  if (!now) return null
  const { clash, shown } = now, said = { ...WORDS, ...words }
  return (
    <div key={now.n} className="ue-clash" data-size={clash.size} data-by={clash.by.side} data-element={clash.skill.element} data-kind={clash.skill.kind}
      style={{ '--clash-ms': `${CLASH_TIME[clash.size]}ms` } as CSSProperties}
      onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); now.done() }}>
      <div className="ue-clash-band" />
      <div className="ue-clash-by" data-side={clash.by.side}><Still {...shown[0]!} /></div>
      <div className="ue-clash-at">{clash.at.slice(0, MOST).map((hit, i) => <Target key={i} hit={hit} shown={shown[i + 1]!} flip={hit.side === clash.by.side} words={said} />)}</div>
      <p className="ue-clash-skill" aria-live="polite">{clash.skill.name}</p>
      <div className="ue-clash-flash" data-crit={clash.at.some((hit) => hit.crit) || undefined} />
    </div>
  )
}

const Still = ({ src, standIn }: Shown) => <img src={src} alt="" draggable={false} data-stand-in={standIn || undefined} />

function Target({ hit, shown, flip, words }: { hit: ClashHit; shown: Shown; flip: boolean; words: ClashWords }) {
  const { before, after, most } = hit.hp, change = after - before, whole = Math.max(1, most)
  const tag = hit.miss ? words.miss : [hit.crit && words.crit, hit.weak && words.weak, hit.broke && words.broke, hit.down && words.down].filter(Boolean).join(' · ')
  return (
    <div className="ue-clash-target" data-flip={flip || undefined} data-miss={hit.miss || undefined} data-heal={change > 0 || undefined} data-crit={hit.crit || undefined}>
      <Still {...shown} />
      <span className="ue-clash-hp"><i style={{ '--from': share(before / whole), '--to': share(after / whole) } as CSSProperties} /></span>
      {!hit.miss && <b className="ue-clash-number">{change > 0 ? `+${change}` : -change}</b>}
      {tag && <span className="ue-clash-tag">{tag}</span>}
    </div>
  )
}
