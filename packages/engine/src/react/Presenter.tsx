import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { HeroineId } from '../ids.js'
import { fill, type Words } from '../player.js'
import { comingArt, type Beat, type Reading, type Stage } from '../read.js'
import { canBuzz, useGame, usePlayer } from './context.js'
import { useLayer } from './layers.js'
import { Picture, usePreload } from './picture.js'
import { autoWait, emphasis, unstarred, useTyping } from './typing.js'
import { SOUND_KINDS, type SoundKind } from '../sound.js'

export interface PresenterProps {
  /** The scene as it's been answered so far, and how many beats in. */
  reading: Reading
  at: number
  title: string
  heroine?: HeroineId
  words: Words
  /** `replay` answers itself with what was picked then. */
  mode: 'play' | 'replay'
  /** Whether there's anything Skip would pass over. */
  maySkip: boolean
  onNext(): void
  onBack(): void
  onSkip(): void
  onAnswer(option: string): void
  onLeave(): void
  /** What a `battle` beat shows. */
  battle?: (encounter: string, canLose: boolean) => ReactNode
}

/** Long enough that a tap meant for the last line can't pick an answer. */
const GUARD = 320

export function Presenter({ reading, at, title, heroine, words, mode, maySkip, onNext, onBack, onSkip, onAnswer, onLeave, battle }: PresenterProps) {
  const running = useGame()
  const player = usePlayer()
  const { settings, sound, person, place, set, buzz } = running
  const [open, setOpen] = useState<'log' | 'menu'>()
  const beat = reading.beats[Math.min(at, reading.beats.length - 1)]!
  const say = useCallback((line: string) => fill(line, player, words), [player, words])
  const name = useCallback((id: string) => person(id)?.name ?? '', [person])

  const door = beat.kind === 'door'
  const asking = beat.kind === 'choice' && (mode === 'play' ? !beat.picked : false)
  const fighting = beat.kind === 'battle' && mode === 'play' && !beat.outcome
  const line = useMemo(() => lineOf(beat, say, name), [beat, say, name])
  // While an answer is wanted, what she just said stays up unless the choice asks something of its own.
  const before = useMemo(() => (asking && !beat.prompt ? [...reading.beats.slice(0, at)].reverse().find((b) => b.kind === 'say' || b.kind === 'narrate') : undefined), [asking, beat, reading, at])
  const shown = before ? lineOf(before, say, name) : line
  const words_ = door ? '' : unstarred(shown.text)
  const typing = useTyping(words_, before ? `kept:${at}` : `${title}:${at}`, before ? 'whole' : settings.text, settings.still)
  usePreload(useMemo(() => comingArt(reading, at), [reading, at]))

  // Sound follows the stage. A fight brings its own, and hands back when it's over.
  const stage = useMemo(() => {
    // Explicit directions stay with one actor. A cut to an encounter uses that party's battle wardrobe.
    const battle = beat.kind === 'battle'
    if (!battle) return beat.stage
    return { ...beat.stage, cast: beat.stage.cast.map(p => p.look ? p : { ...p, look: 'combat' as const }) }
  }, [beat])
  useEffect(() => { if (!fighting) { sound.music(stage.music); sound.air(stage.air) } }, [sound, stage.music, stage.air, fighting])
  useEffect(() => () => { sound.music(undefined); sound.air(undefined) }, [sound])
  useEffect(() => { for (const s of beat.sounds ?? []) sound.play(s) }, [sound, beat])

  const waiting = asking || fighting
  const advance = useCallback(() => {
    if (waiting) return
    if (!typing.done) { typing.finish(); return }
    sound.play('ui/next')
    onNext()
  }, [waiting, typing, sound, onNext])
  const go = useRef(advance)
  go.current = advance
  useEffect(() => {
    // The door stays shut until somebody says so.
    if (!settings.auto || waiting || open || door || !typing.done) return
    const timer = setTimeout(() => { if (document.visibilityState === 'visible') go.current() }, autoWait(words_))
    return () => clearTimeout(timer)
  }, [settings.auto, waiting, open, door, typing.done, words_, at])

  const skip = () => { if (!waiting && maySkip) { sound.play('ui/next'); onSkip() } }
  const toggle = (what: 'log' | 'menu') => { sound.play(open === what ? 'ui/back' : 'ui/move'); setOpen(open === what ? undefined : what) }
  const keys = useRef<(e: KeyboardEvent) => void>(() => {})
  keys.current = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    if (e.key === 'Escape') { toggle(open ?? 'menu'); return }
    // A fight has its own keys.
    if (open || fighting || (e.target as HTMLElement | null)?.closest?.('input, textarea, select')) return
    if (e.key === 'ArrowRight') advance()
    else if (e.key === 'ArrowLeft') onBack()
    else if (e.key === 'l') toggle('log')
    else if (e.key === 'a') set({ auto: !settings.auto })
    else if (e.key === 's') skip()
  }
  useEffect(() => { const on = (e: KeyboardEvent) => keys.current(e); window.addEventListener('keydown', on); return () => window.removeEventListener('keydown', on) }, [])
  const tap = useRef<HTMLButtonElement>(null)
  useEffect(() => { if (!waiting && !open) tap.current?.focus({ preventScroll: true }) }, [waiting, open, at])

  const speaker = beat.kind === 'say' ? beat.who : before?.kind === 'say' ? before.who : undefined
  // A picture that isn't approved yet isn't shown, so everybody stays where they are.
  const full = stage.show && !running.art.resolve(stage.show).hold ? stage.show : undefined
  const actor = stage.cast.find(p => p.id === speaker)
  const where = stage.place === 'here' ? words.place : place(stage.place)?.name
  return (
    <section className="ue-scene" aria-label={title} data-mode={mode} data-waiting={waiting || undefined} data-fighting={fighting || undefined} data-door={door || undefined}>
      <Backdrop stage={stage} />
      <Figures stage={stage} speaker={speaker} name={name} away={!!full} />
      {full && <Picture slot={full} className="ue-show" alt={title} />}
      <div className="ue-shade" aria-hidden />
      <TitleCard title={say(title)} where={where} quiet={at > 0} />
      {door && <div className="ue-door" role="img" aria-label="The door closes"><i /><i /></div>}
      {!waiting && <button ref={tap} type="button" className="ue-tap" onClick={advance} aria-label={door || typing.done ? 'Next' : 'Show the whole line'} />}

      {/* The answers sit on the line, and the line gives way when both don't fit. */}
      <div className="ue-foot">
      {asking && <Choices key={at} beat={beat} say={say} still={settings.still} onPick={(id) => { sound.play('ui/choose'); buzz('choose'); onAnswer(id) }} />}
      {!fighting && !door && (
        <div className="ue-box" data-kind={shown.kind} data-side={speaker ? sideOf(stage, speaker) : undefined} style={plate(person(speaker ?? '')?.colour)}>
          {shown.who && <div className="ue-name">
            {actor && !full && <Picture profile slot={{ kind: 'portrait', subject: actor.id, mood: actor.mood, ...(actor.look && { look: actor.look }) }} className="ue-chat-profile" />}
            {shown.who}{shown.kind === 'thought' && <small> · thinking</small>}</div>}
          <p className="ue-line" aria-hidden><Typed line={shown.text} count={typing.count} /></p>
          <p className="ue-hear" aria-live="polite">{shown.who ? `${shown.who}: ` : ''}{words_}</p>
          {!waiting && <span className="ue-more" data-on={typing.done || undefined} aria-hidden />}
        </div>
      )}
      </div>
      {fighting && battle?.(beat.encounter, !!beat.canLose)}

      <div className="ue-tools" role="toolbar" aria-label="Scene">
        {mode === 'replay' && <span className="ue-mark">Replay</span>}
        {!fighting && !door && <>
        <button type="button" onClick={() => toggle('log')} aria-expanded={open === 'log'}>Log</button>
        <button type="button" aria-pressed={settings.auto} onClick={() => { sound.play('ui/move'); set({ auto: !settings.auto }) }}>Auto</button>
        <button type="button" onClick={skip} disabled={waiting || !maySkip}>Skip</button>
        </>}
        <button type="button" onClick={() => toggle('menu')} aria-expanded={open === 'menu'} aria-label="Menu" className="ue-dots"><i /><i /><i /></button>
      </div>
      {open === 'log' && <Log reading={reading} at={at} say={say} name={name} onClose={() => toggle('log')} />}
      {open === 'menu' && (
        <Sheet title="Paused" onClose={() => toggle('menu')}>
          <div className="ue-row">
            {!fighting && <button type="button" className="ue-button" onClick={() => { setOpen(undefined); onBack() }} disabled={at === 0}>Back one line</button>}
            <button type="button" className="ue-button" onClick={onLeave}>{mode === 'replay' ? 'Close the replay' : 'Save and go to the title'}</button>
          </div>
          <SettingsRows />
        </Sheet>
      )}
      <span hidden data-heroine={heroine} data-at={at} data-beats={reading.beats.length} />
    </section>
  )
}

/** The whole line is always there, so words never jump to the next row as they appear. */
function Typed({ line, count = Infinity }: { line: string; count?: number }) {
  let from = 0
  return <>{emphasis(line).map((run, i) => {
    const chars = [...run.text], cut = Math.max(0, Math.min(chars.length, count - from))
    from += chars.length
    const said = <>{chars.slice(0, cut).join('')}{cut < chars.length && <span className="ue-rest">{chars.slice(cut).join('')}</span>}</>
    return run.lean ? <em key={i}>{said}</em> : <span key={i}>{said}</span>
  })}</>
}

interface Shown { kind: 'say' | 'thought' | 'narrate' | 'you'; who: string; text: string }
function lineOf(beat: Beat, say: (s: string) => string, name: (id: string) => string): Shown {
  switch (beat.kind) {
    case 'say': return { kind: beat.thought ? 'thought' : 'say', who: name(beat.who), text: say(beat.line) }
    case 'narrate': return { kind: 'narrate', who: '', text: say(beat.line) }
    case 'choice': {
      const picked = beat.options.find((o) => o.id === beat.picked)
      return picked ? { kind: 'you', who: 'You', text: say(picked.label) } : { kind: 'narrate', who: '', text: beat.prompt ? say(beat.prompt) : '' }
    }
    case 'battle': return { kind: 'narrate', who: '', text: beat.outcome === 'lost' ? 'The fight is lost.' : 'The fight is won.' }
    case 'door': return { kind: 'narrate', who: '', text: 'The door closes.' }
  }
}
const plate = (colour?: string) => (colour ? { '--ue-her': colour } as CSSProperties : undefined)
const sideOf = (stage: Stage, id: string) => stage.cast.find((p) => p.id === id)?.spot

function Backdrop({ stage }: { stage: Stage }) {
  return (
    <div className="ue-back" data-place={stage.place}>
      <Picture key={stage.place} slot={{ kind: 'place', subject: stage.place, ...(stage.time && { look: stage.time }) }} className="ue-place" />
      <div className="ue-air" aria-hidden>{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ '--n': i } as CSSProperties} />)}</div>
    </div>
  )
}

function Figures({ stage, speaker, name, away }: { stage: Stage; speaker?: string; name: (id: string) => string; /** A full picture is over the place. */ away: boolean }) {
  // Someone who leaves stays for as long as it takes to walk off.
  const [leaving, setLeaving] = useState<Stage['cast']>([])
  const last = useRef(stage.cast)
  useEffect(() => {
    const gone = last.current.filter((p) => !stage.cast.some((q) => q.id === p.id))
    last.current = stage.cast
    if (!gone.length) return
    setLeaving(gone)
    const timer = setTimeout(() => setLeaving([]), 420)
    return () => clearTimeout(timer)
  }, [stage.cast])
  const alone = stage.cast.length === 1
  const out = leaving.filter((p) => !stage.cast.some((q) => q.id === p.id))
  return (
    <div className="ue-figures" data-hidden={away || undefined}>
      {[...stage.cast.map((p) => ({ ...p, out: false })), ...out.map((p) => ({ ...p, out: true }))].map((p) => (
        <div key={p.id} className="ue-figure" data-spot={p.spot} data-alone={alone || undefined} data-out={p.out || undefined}
          data-lit={!speaker || speaker === p.id || undefined}>
          <Picture slot={{ kind: 'portrait', subject: p.id, mood: p.mood, ...(p.look && { look: p.look }) }} alt={name(p.id)} />
        </div>
      ))}
    </div>
  )
}

function TitleCard({ title, where, quiet }: { title: string; where?: string; quiet: boolean }) {
  const [show, setShow] = useState(!quiet)
  useEffect(() => { if (quiet) setShow(false) }, [quiet])
  return show ? <div className="ue-titlecard" aria-hidden onAnimationEnd={(e) => { if (e.target === e.currentTarget) setShow(false) }}><b>{title}</b>{where && <span>{where}</span>}</div> : null
}

function Choices({ beat, say, still, onPick }: { beat: Extract<Beat, { kind: 'choice' }>; say: (s: string) => string; still: boolean; onPick: (id: string) => void }) {
  const box = useRef<HTMLDivElement>(null)
  const born = useRef(performance.now())
  const [picked, setPicked] = useState<string>()
  const pick = (id: string) => {
    if (picked || performance.now() - born.current < GUARD) return
    setPicked(id)
    // The picked plate lights up before the scene goes on.
    if (still) onPick(id); else setTimeout(() => onPick(id), 260)
  }
  useEffect(() => { box.current?.querySelector('button')?.focus({ preventScroll: true }) }, [])
  const key = (e: React.KeyboardEvent) => {
    const all = [...box.current!.querySelectorAll('button')], i = all.indexOf(document.activeElement as HTMLButtonElement)
    const to = e.key === 'ArrowDown' ? i + 1 : e.key === 'ArrowUp' ? i - 1 : undefined
    if (to !== undefined) { e.preventDefault(); all[(to + all.length) % all.length]?.focus() }
    const n = Number(e.key)
    if (n >= 1 && n <= beat.options.length) pick(beat.options[n - 1]!.id)
  }
  return (
    <div ref={box} className="ue-choices" role="group" aria-label={beat.prompt ? say(beat.prompt) : 'Your answer'} onKeyDown={key}>
      {beat.options.map((o, i) => (
        <button key={o.id} type="button" data-tone={o.tone} data-picked={picked === o.id || undefined} data-passed={(picked && picked !== o.id) || undefined}
          style={{ '--n': i } as CSSProperties} onClick={() => pick(o.id)}><span><Typed line={say(o.label)} /></span></button>
      ))}
    </div>
  )
}

function Log({ reading, at, say, name, onClose }: { reading: Reading; at: number; say: (s: string) => string; name: (id: string) => string; onClose: () => void }) {
  const end = useRef<HTMLLIElement>(null)
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [])
  const rows = reading.beats.slice(0, at + 1).filter((b) => b.kind !== 'choice' || b.picked).filter((b) => b.kind !== 'battle' || b.outcome)
  return (
    <Sheet title="So far" onClose={onClose} wide>
      <ol className="ue-log">
        {rows.map((b, i) => { const l = lineOf(b, say, name); return <li key={i} data-kind={l.kind} ref={i === rows.length - 1 ? end : undefined}>{l.who && <b>{l.who}</b>}<span><Typed line={l.text} /></span></li> })}
      </ol>
    </Sheet>
  )
}

/** Without `onClose` it's a question that has to be answered, so there's no way to close it. */
export function Sheet({ title, onClose, wide, children }: { title: string; onClose?: () => void; wide?: boolean; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  useLayer(onClose)
  useEffect(() => {
    const from = document.activeElement as HTMLElement | null
    box.current?.querySelector<HTMLElement>('.ue-close, .ue-sheet-body button')?.focus({ preventScroll: true })
    return () => from?.focus?.({ preventScroll: true })
  }, [])
  const hold = (e: React.KeyboardEvent) => {
    if (e.key !== 'Tab') return
    const all = [...box.current!.querySelectorAll<HTMLElement>('button:not(:disabled), input, select, a[href]')]
    const first = all[0], last = all.at(-1)
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus() } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus() }
  }
  return (
    <div className="ue-veil" onClick={(e) => { if (e.target === e.currentTarget) onClose?.() }}>
      <div ref={box} className="ue-sheet" role="dialog" aria-modal aria-label={title} data-wide={wide} onKeyDown={hold}>
        <header><h2>{title}</h2>{onClose && <button type="button" className="ue-close" onClick={onClose} aria-label="Close" />}</header>
        <div className="ue-sheet-body">{children}</div>
      </div>
    </div>
  )
}

export function SettingsRows() {
  const { settings: s, set, sound, hasSound } = useGame()
  const pick = <T extends string>(label: string, now: T, all: readonly (readonly [T, string])[], onPick: (v: T) => void) => (
    <div className="ue-setting"><span>{label}</span><div className="ue-segments" role="group" aria-label={label}>
      {all.map(([value, text]) => <button key={value} type="button" aria-pressed={now === value} onClick={() => { sound.play('ui/move'); onPick(value) }}>{text}</button>)}
    </div></div>
  )
  const kind = (label: string, key: 'music' | 'places' | 'effects' | 'ui', sort: SoundKind) => {
    const on = !s.off.includes(sort)
    return (
      <div className="ue-setting ue-loud" key={sort}><span>{label}</span>
        <input type="range" aria-label={label} min="0" max="1" step="0.05" value={s[key]} disabled={s.muted || !on} onChange={(e) => set({ [key]: Number(e.target.value) })} />
        <button type="button" aria-pressed={on} aria-label={`${label}: ${on ? 'on' : 'off'}`} disabled={s.muted} onClick={() => { set({ off: SOUND_KINDS.filter((k) => (k === sort ? on : s.off.includes(k))) }); if (!on) sound.play('ui/move') }}>{on ? 'On' : 'Off'}</button>
      </div>
    )
  }
  return (
    <div className="ue-settings">
      {pick('Text size', s.size, [['normal', 'Normal'], ['large', 'Large'], ['largest', 'Largest']], (size) => set({ size }))}
      {pick('Words appear', s.text, [['slow', 'Slowly'], ['normal', 'Normally'], ['fast', 'Quickly'], ['whole', 'At once']], (text) => set({ text }))}
      {pick('Lines move on', s.auto ? 'auto' : 'tap', [['tap', 'When I tap'], ['auto', 'By themselves']], (v) => set({ auto: v === 'auto' }))}
      {pick('Skip passes', s.skip, [['all', 'Up to a choice'], ['read', 'Only what I’ve read']], (skip) => set({ skip }))}
      {pick('Movement', s.still ? 'less' : 'full', [['full', 'Full'], ['less', 'Less']], (v) => set({ still: v === 'less' }))}
      {pick('Fight splashes', s.splashes, [['full', 'All'], ['ours', 'Our side'], ['off', 'Off']], (splashes) => set({ splashes }))}
      {canBuzz() && pick('Buzz on a choice', s.haptics ? 'on' : 'off', [['on', 'On'], ['off', 'Off']], (v) => set({ haptics: v === 'on' }))}
      {hasSound && <>
        {pick('All sound', s.muted ? 'off' : 'on', [['on', 'On'], ['off', 'Off']], (v) => set({ muted: v === 'off' }))}
        {kind('Music', 'music', 'music')}
        {kind('Places', 'places', 'place')}
        {kind('Effects', 'effects', 'effect')}
        {kind('Buttons', 'ui', 'ui')}
      </>}
    </div>
  )
}
