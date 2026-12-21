import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import type { BattleReport } from '../../battle.js'
import type { RunningScene } from '../../device/index.js'
import type { Words } from '../../player.js'
import { TIERS, type Tier } from '../../scene.js'
import { tiersEarned, type Played, type StoryState } from '../../story.js'
import { useNext } from '../context.js'
import { Picture } from '../picture.js'
import { Presenter } from '../Presenter.js'

export function useWords(heroine?: string, place?: string): Words {
  const { person, place: placeOf, config } = useNext()
  return useMemo(() => {
    const her = heroine ? person(heroine) : undefined
    const at = place && place !== 'here' ? placeOf(place)?.name : undefined
    return { title: config.words.office, ...(her && { her: her.short ?? her.name }), ...(her?.work && { work: her.work }), ...(at && { place: at }) }
  }, [heroine, place, person, placeOf, config])
}

/** The scene the save is in. It opens where it was left, on the words it started with. */
export default function LiveScene() {
  const { session, state, go, save, view } = useNext()
  const story = state<StoryState>('story')
  const run = story?.run
  const [scene, setScene] = useState<RunningScene | null>()
  const [ended, setEnded] = useState<{ played: Played; before: StoryState }>()
  const words = useWords(run?.heroine ?? ended?.played.heroine, scene?.piece.data.place)
  const piece = run?.piece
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
  if (ended) return <Earned played={ended.played} before={ended.before} onDone={() => go('home')} />
  const reading = run && scene?.reading()
  if (scene === null) return <Lost />
  if (!run || !scene || !reading) return <div className="ue-wait" role="status"><i /></div>
  return (
    <Presenter key={run.piece} reading={reading} at={run.at} title={scene.piece.data.title} heroine={run.heroine} words={words} mode="play"
      onNext={() => settle(scene.next)} onSkip={() => settle(scene.skip)} onBack={() => scene.back()} onAnswer={(o) => settle(() => scene.answer(o))}
      onLeave={() => go('')}
      battle={(encounter) => <Fight encounter={encounter} heroine={run.heroine} onDone={(report) => settle(() => scene.fought(report))} />} />
  )
}

function Lost() {
  const { session, go } = useNext()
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

function Fight({ encounter, heroine, onDone }: { encounter: string; heroine?: string; onDone: (r: BattleReport) => void }) {
  const { config } = useNext()
  const battle = config.extensions.find((e) => e.battle)?.battle
  const Screen = useMemo(() => battle && lazy(battle.load), [battle])
  if (Screen) return <div className="ue-fight"><Suspense fallback={<div className="ue-wait" role="status"><i /></div>}><Screen encounter={encounter} heroine={heroine} onDone={onDone} /></Suspense></div>
  // Until this game's battles are in, the story goes on as if it was won.
  return <div className="ue-choices"><button type="button" autoFocus onClick={() => onDone({ encounter, won: true, fought: heroine ? [heroine] : [], barSpent: {}, moments: [] })}><span>Hold them off</span></button></div>
}

/** What a scene gave, once, in the game's own words. A scene that gave nothing just ends. */
export function Earned({ played, before, onDone }: { played: Played; before: StoryState; onDone: () => void }) {
  const { config, person, sound } = useNext()
  const tier = [...TIERS].reverse().find((t: Tier) => played.earned.includes(`tier/${t}`))
  const show = tier && played.heroine && !tiersEarned(before, played.heroine).has(tier)
  useEffect(() => { if (show) sound.play('ui/earned'); else onDone() }, [show])  // eslint-disable-line react-hooks/exhaustive-deps -- once, as it opens
  if (!show) return null
  const her = played.heroine && person(played.heroine)
  return (
    <button type="button" className="ue-earned" autoFocus onClick={onDone}>
      {played.heroine && <Picture slot={{ kind: 'portrait', subject: played.heroine, mood: 'happy' }} className="ue-earned-her" />}
      <span className="ue-earned-text"><small>{her ? her.name : ''}</small><b>{config.words.tiers[tier]}</b><i aria-hidden /></span>
    </button>
  )
}
