import { useEffect, useMemo, useState } from 'react'
import { TIERS } from '../../scene.js'
import { tiersEarned, type StoryState } from '../../story.js'
import { useNext } from '../context.js'
import { Picture } from '../picture.js'
import { heroinesOf, roadOf, type RoadStop, workOf } from '../road.js'
import { HeroineCard } from './NewGame.js'

/** The main screen until the Life track's is in: one Heroine, and what's next with her. */
export default function Home() {
  const { state, library, person, session, config, go, save, sound, view } = useNext()
  const story = state<StoryState>('story')
  const heroines = useMemo(() => heroinesOf(library), [library])
  const [her, setHer] = useState<string>()
  const [choosing, setChoosing] = useState(false)
  const heroine = her ?? story?.played.at(-1)?.heroine ?? heroines[0]
  const [road, setRoad] = useState<(RoadStop & { title: string })[]>()
  const [trouble, setTrouble] = useState('')
  useEffect(() => {
    if (!heroine) return
    let live = true
    void (async () => {
      const stops = await roadOf(library, heroine, story)
      const named = await Promise.all(stops.map(async (s) => ({ ...s, title: (await library.find(s.id, 'scene'))?.data.title ?? '' })))
      if (live) setRoad(named)
    })().catch(() => { if (live) setTrouble('Her story can’t be read right now. Check your connection.') })
    return () => { live = false }
  }, [library, heroine, story])
  useEffect(() => { sound.music('music/day'); return () => sound.music(undefined) }, [sound])
  useEffect(() => { if (view.ready && !save) go('') }, [view.ready, save, go])
  if (!save || !heroine) return null
  if (story?.run) return (
    <div className="ue-center"><p>You’re in the middle of a scene.</p><button type="button" className="ue-button" data-main autoFocus onClick={() => go('scene')}>Go back to it</button></div>
  )
  const who = person(heroine)
  const tier = [...TIERS].reverse().find((t) => tiersEarned(story, heroine).has(t))
  const next = road?.find((s) => s.state === 'next')
  const renewed = road?.find((s) => s.renewed)
  const play = async (id: string) => { sound.play('ui/choose'); const r = await session.play(id, heroine); if (r.ok) go('scene'); else setTrouble(r.reason) }
  const others = config.extensions.flatMap((e) => (e.screens ?? []).filter((s) => s.menu !== false && !s.home))
  if (choosing) return (
    <section className="ue-pick"><header><button type="button" className="ue-button" onClick={() => setChoosing(false)}>Back</button><h2>Who do you want to see?</h2></header>
      <div className="ue-cards">{heroines.map((id) => <HeroineCard key={id} id={id} name={person(id)?.name ?? ''} work={workOf(person, id)} onPick={() => { setHer(id); setRoad(undefined); setChoosing(false) }} />)}</div></section>
  )
  return (
    <section className="ue-home">
      <Picture slot={{ kind: 'place', subject: who?.home ?? 'home' }} className="ue-title-art" /><div className="ue-title-shade" aria-hidden />
      <Picture slot={{ kind: 'portrait', subject: heroine }} className="ue-home-her" alt={who?.name ?? ''} />
      <div className="ue-home-side">
        <header><h1>{who?.name}</h1><p className="ue-work">{[tier && config.words.tiers[tier], heroine && workOf(person, heroine)].filter(Boolean).join(' · ')}</p>
          {road?.some((s) => s.source === 'stand-in') && <span className="ue-mark">Stand-in story</span>}</header>
        <nav aria-label="What to do">
          {next && <button type="button" className="ue-plate" data-main autoFocus onClick={() => { void play(next.id) }}><small>Next with her</small><b>{next.title}</b></button>}
          {renewed && <button type="button" className="ue-plate" onClick={() => { void play(renewed.id) }}><small>Her own story is here now</small><b>{renewed.title}</b></button>}
          {!next && road && !renewed && <p>You’re up to date with her.</p>}
          {others.map((s) => <button key={s.path} type="button" className="ue-plate" onClick={() => { sound.play('ui/choose'); go(s.path) }}><b>{s.title}</b></button>)}
          <div className="ue-row">
            <button type="button" className="ue-plate" onClick={() => go('journal')}><b>Journal</b></button>
            {heroines.length > 1 && <button type="button" className="ue-plate" onClick={() => setChoosing(true)}><b>Someone else</b></button>}
            <button type="button" className="ue-plate" onClick={() => go('')}><b>Title</b></button>
          </div>
        </nav>
        {trouble && <p role="alert">{trouble}</p>}
      </div>
    </section>
  )
}
