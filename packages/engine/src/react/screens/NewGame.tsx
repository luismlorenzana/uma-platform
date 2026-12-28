import { useEffect, useRef, useState } from 'react'
import { NAME_LIMIT, playerName, PRONOUNS, type Pronouns } from '../../player.js'
import { useGame } from '../context.js'
import { Picture } from '../picture.js'
import { openingOf, workOf } from '../road.js'

/** A name, and how people speak of you. Then the first scene, with nothing in between. */
export default function NewGame() {
  const { config, library, session, go, back, sound, buzz, person } = useGame()
  const [name, setName] = useState('')
  const [pronouns, setPronouns] = useState<Pronouns>('they')
  const [trouble, setTrouble] = useState('')
  const [busy, setBusy] = useState(false), [asking, setAsking] = useState(false)
  // Anybody whose story's released can be the first. With only one, there's nothing to ask.
  const choice = library.released()
  const good = playerName(name)
  useEffect(() => { sound.music('music/title'); return () => sound.music(undefined) }, [sound])

  const begin = async (her?: string) => {
    if (!good || busy) return
    if (!her && choice.length > 1) { sound.play('ui/choose'); setAsking(true); return }
    setBusy(true)
    sound.play('ui/choose'); buzz('choose')
    // The scene is found first: a game that can't open one never replaces the one there is.
    const first = await openingOf(library, config.opening, her)
    // A missing first day must not quietly skip to the next scene and replace a save.
    if (first && (config.sample || !config.opening || first.scene === config.opening)) {
      session.begin({ name: good, pronouns })
      const reply = await session.play(first.scene, first.heroine)
      if (reply.ok) { session.remember('home'); go('scene'); return }
    }
    setTrouble('The story can’t be opened right now. Check your connection, and try again.')
    setBusy(false)
  }
  if (asking) return (
    <section className="ue-pick" aria-busy={busy || undefined}>
      <header><button type="button" className="ue-button" onClick={() => setAsking(false)}>Back</button><h2>{config.words.askHeroine ?? 'Who would you like to meet first?'}</h2></header>
      {trouble && <p role="alert">{trouble}</p>}
      <div className="ue-cards">{choice.map((id, i) => <HeroineCard key={id} id={id} name={person(id)?.name ?? ''} work={workOf(person, id)} next={i > 0 && person(id)?.party !== person(choice[i - 1]!)?.party} onPick={() => { void begin(id) }} />)}</div>
    </section>
  )
  return (
    <form className="ue-new" onSubmit={(e) => { e.preventDefault(); void begin() }}>
      <Picture slot={{ kind: 'splash', subject: 'title' }} className="ue-title-art" /><div className="ue-title-shade" aria-hidden />
      <div className="ue-form">
        <label htmlFor="ue-name">{config.words.askName ?? 'What should we call you?'}</label>
        <input id="ue-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={NAME_LIMIT * 2} autoComplete="off" autoCapitalize="words" spellCheck={false} enterKeyHint="go" autoFocus aria-invalid={name !== '' && !good} />
        <div className="ue-segments" role="group" aria-label="Your pronouns">
          {PRONOUNS.map((p) => <button key={p} type="button" aria-pressed={pronouns === p} onClick={() => { sound.play('ui/move'); setPronouns(p) }}>{{ they: 'They / them', she: 'She / her', he: 'He / him' }[p]}</button>)}
        </div>
        <div className="ue-row"><button type="button" className="ue-button" onClick={() => back()}>Back</button><button className="ue-button" data-main disabled={!good || busy}>That’s me</button></div>
        {trouble && <p role="alert">{trouble}</p>}
      </div>
    </form>
  )
}

/** Her picture is read only once her card is near the screen: a full roster is 200 of them. */
export function HeroineCard({ id, name, work, next, onPick }: { id: string; name: string; work?: string; /** The first of another party. */ next?: boolean; onPick: () => void }) {
  const box = useRef<HTMLButtonElement>(null)
  const [near, setNear] = useState(typeof IntersectionObserver === 'undefined')
  useEffect(() => {
    if (near || !box.current) return
    const seen = new IntersectionObserver((rows) => { if (rows.some((r) => r.isIntersecting)) setNear(true) }, { rootMargin: '300px' })
    seen.observe(box.current)
    return () => seen.disconnect()
  }, [near])
  return <button ref={box} type="button" className="ue-card" data-next={next || undefined} onClick={onPick}>{near && <Picture slot={{ kind: 'portrait', subject: id }} />}<span><b>{name}</b>{work && <small className="ue-work">{work}</small>}</span></button>
}
