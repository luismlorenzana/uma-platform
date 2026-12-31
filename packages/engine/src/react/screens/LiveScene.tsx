import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import type { BattleReport } from '../../battle.js'
import type { RunningScene } from '../../device/index.js'
import { fill, type Words } from '../../player.js'
import { PERKS, perkPiece, TIERS, type PerkName, type Step, type Tier } from '../../scene.js'
import { hasPlayed, tiersEarned, type Played, type StoryState } from '../../story.js'
import { heroinePiece } from '../../ids.js'
import { loadTwice, useGame } from '../context.js'
import type { Extension } from '../extension.js'
import { Picture } from '../picture.js'
import { Presenter } from '../Presenter.js'
import { unstarred } from '../typing.js'

export function useWords(heroine?: string, place?: string): Words {
  const { person, place: placeOf, config } = useGame()
  return useMemo(() => {
    const her = heroine ? person(heroine) : undefined
    const at = place && place !== 'here' ? placeOf(place)?.name : undefined
    return { title: config.words.office, ...(her && { her: her.short ?? her.name }), ...(her?.work && { work: her.work }), ...(at && { place: at }) }
  }, [heroine, place, person, placeOf, config])
}

type Battle = NonNullable<Extension['battle']>
const opened = new WeakMap<Battle, ReturnType<Battle['load']>>()
/** The game's fight, read once. A read that fails is tried again the next time somebody asks. */
function openFight(battle: Battle): ReturnType<Battle['load']> {
  const kept = opened.get(battle)
  if (kept) return kept
  const job = loadTwice(battle.load)()
  opened.set(battle, job)
  job.catch(() => opened.delete(battle))
  return job
}
const hasFight = (steps: readonly Step[]): boolean => steps.some((s) => 'battle' in s || ('then' in s && !!s.then && hasFight(s.then)) || ('else' in s && !!s.else && hasFight(s.else)) || ('choice' in s && s.options.some((o) => !!o.then && hasFight(o.then))))

/** The scene the save is in. It opens where it was left, on the words it started with. */
export default function LiveScene() {
  const { session, state, go, save, view, config, settings } = useGame(), everything = settings.skip === 'all'
  const story = state<StoryState>('story')
  const run = story?.run
  const [scene, setScene] = useState<RunningScene | null>()
  const [ended, setEnded] = useState<{ played: Played; before: StoryState }>()
  const leaving = useRef(false)
  const words = useWords(run?.heroine ?? ended?.played.heroine, scene?.piece.data.place)
  const piece = run?.piece
  // Her first chapter runs into the one with the fight, so it's read from the start and is there when the scene reaches it.
  const battle = config.extensions.find((e) => e.battle)?.battle
  const soon = !!scene && (hasFight(scene.piece.data.steps) || !!run?.scene.endsWith('/opening-1'))
  useEffect(() => { if (battle && soon) openFight(battle).catch(() => undefined) }, [battle, soon])
  useEffect(() => {
    if (!piece) return
    let live = true
    void session.running().then((s) => { if (live) setScene(s) }, () => { if (live) setScene(null) })
    return () => { live = false }
  }, [session, piece])
  useEffect(() => { if (view.ready && !run && !ended) go(save ? 'home' : '') }, [view.ready, run, ended, save, go])

  const settle = (move: () => unknown) => {
    const before = session.view().save?.state.story as StoryState | undefined
    move()
    const after = session.view().save?.state.story as StoryState | undefined
    if (before?.run && !after?.run) { const played = after?.played.at(-1); if (played) setEnded({ played, before }) }
  }
  /** The game's first scene runs into hers, and her first chapter straight into the second: nobody stops at a menu before the first fight. */
  const leave = async () => {
    if (leaving.current) return
    leaving.current = true
    const { heroine, scene: was } = ended!.played
    const next = !heroine ? undefined : was === config.opening && !was.startsWith('heroine/') ? heroinePiece(heroine, 'opening-1') : was === heroinePiece(heroine, 'opening-1') ? heroinePiece(heroine, 'opening-2') : undefined
    const now = session.view().save?.state.story as StoryState | undefined
    if (next && !now?.run && !hasPlayed(now, next) && (await session.play(next, heroine).catch(() => undefined))?.ok) { leaving.current = false; setEnded(undefined); return }
    go('home')
  }
  if (ended) return <Earned played={ended.played} before={ended.before} onDone={() => { void leave() }} />
  const reading = run && scene?.reading()
  if (scene === null) return <Lost />
  if (!run || !scene || !reading) return <div className="ue-wait" role="status"><i /></div>
  return (
    <Presenter key={run.piece} reading={reading} at={run.at} title={scene.piece.data.title} heroine={run.heroine} words={words} mode="play" maySkip={everything || scene.maySkip()}
      onNext={() => settle(scene.next)} onSkip={() => settle(() => scene.skip(everything))} onBack={() => scene.back()} onAnswer={(o) => settle(() => scene.answer(o))}
      onLeave={() => go('')}
      battle={(encounter, canLose) => <Fight encounter={encounter} canLose={canLose} heroine={run.heroine} onLeave={() => go('')} onDone={(report) => settle(() => scene.fought(report))} />} />
  )
}

function Lost() {
  const { session, go } = useGame()
  return (
    <div className="ue-center">
      <p>This scene can’t be opened while you’re offline. Your place in it is kept.</p>
      <div className="ue-row">
        <button type="button" className="ue-button" data-main onClick={() => location.reload()}>Try again</button>
        <button type="button" className="ue-button" onClick={() => { session.send({ type: 'story/leave' }); go('home') }}>Leave the scene</button>
      </div>
    </div>
  )
}

function Fight({ encounter, canLose, heroine, onDone, onLeave }: { encounter: string; canLose: boolean; heroine?: string; onDone: (r: BattleReport) => void; onLeave: () => void }) {
  const [lost, setLost] = useState(false)
  const [round, setRound] = useState(0)
  const { config } = useGame()
  const battle = config.extensions.find((e) => e.battle)?.battle
  const Screen = useMemo(() => battle && lazy(() => openFight(battle)), [battle])
  // The scene has nothing to say about losing, so the fight waits until it's won.
  const done = (report: BattleReport) => { if (report.won || canLose) onDone({ ...report, encounter }); else setLost(true) }
  if (lost) return (
    <div className="ue-choices"><button type="button" autoFocus onClick={() => { setLost(false); setRound(round + 1) }}><span>Get up and try again</span></button>
      <button type="button" onClick={onLeave}><span>Come back to it later</span></button></div>
  )
  if (Screen) return <div className="ue-fight"><Suspense fallback={<div className="ue-soon" role="status" aria-label="Nearly there"><i /></div>}><Screen key={round} encounter={battle?.fights?.[encounter] ?? encounter} heroine={heroine} onDone={done} /></Suspense></div>
  // Until this game's battles are in, the story goes on as if it was won.
  return <div className="ue-choices"><button type="button" autoFocus onClick={() => onDone({ encounter, won: true, fought: heroine ? [heroine] : [], barSpent: {}, moments: [] })}><span>Hold them off</span></button></div>
}

/** What a scene gave, once, in the game's own words. A scene that gave nothing just ends. */
export function Earned({ played, before, onDone }: { played: Played; before: StoryState; onDone: () => void }) {
  const { config, person, sound, buzz, library, save } = useGame(), [line, setLine] = useState(''), words = useWords(played.heroine)
  const tier = [...TIERS].reverse().find((t: Tier) => played.earned.includes(`tier/${t}`))
  const show = tier && played.heroine && !tiersEarned(before, played.heroine).has(tier)
  const own = config.extensions.find((e) => e.earned)?.earned
  const Own = useMemo(() => own && lazy(loadTwice(own.load)), [own])
  useEffect(() => { if (!show) { onDone(); return } buzz('earned'); if (!own) sound.play('ui/earned') }, [show])  // eslint-disable-line react-hooks/exhaustive-deps -- once, as it opens
  // The perk it unlocks, in her own words. Never a number.
  const perk = tier && (Object.keys(PERKS) as PerkName[]).find((name) => PERKS[name] === tier), hers = perk && played.heroine && perkPiece(played.heroine, perk)
  useEffect(() => {
    let live = true
    if (show && hers && !own) void library.find(hers, 'line').then((found) => { if (live && found) setLine(found.data.line) }, () => undefined)
    return () => { live = false }
  }, [library, show, hers, own])
  if (!show || !tier || !played.heroine) return null
  if (Own) return <Suspense fallback={<div className="ue-wait" role="status"><i /></div>}><Own heroine={played.heroine} tier={tier} played={played} onDone={onDone} /></Suspense>
  const her = person(played.heroine)
  return (
    <button type="button" className="ue-earned" autoFocus onClick={onDone}>
      {played.heroine && <Picture slot={{ kind: 'portrait', subject: played.heroine, mood: 'happy' }} className="ue-earned-her" />}
      <span className="ue-earned-text"><small>{her ? her.name : ''}</small><b>{config.words.tiers[tier]}</b>{line && save && <em className="ue-earned-line">“{unstarred(fill(line, save.player, words))}”</em>}<i aria-hidden /></span>
    </button>
  )
}
