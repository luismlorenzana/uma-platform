import { useEffect, useMemo, useRef, useState } from 'react'
import { NAME_LIMIT, playerName, PRONOUNS, type Pronouns } from '../../player.js'
import { useGame } from '../context.js'
import { Picture } from '../picture.js'
import { heroinesOf, workOf } from '../road.js'

/** The scene a new game opens on: her own opening when she has one, else the first time you two meet. */
const FIRST = ['opening-1', 'met'] as const

export default function NewGame() {
  const { config, library, session, person, go, sound } = useGame()
  const [step, setStep] = useState<'you' | 'her'>('you')
  const [name, setName] = useState('')
  const [pronouns, setPronouns] = useState<Pronouns>('they')
  const [trouble, setTrouble] = useState('')
  const heroines = useMemo(() => heroinesOf(library), [library])
  const good = playerName(name)
  useEffect(() => { sound.music('music/title'); return () => sound.music(undefined) }, [sound])

  const begin = async (heroine: string) => {
    if (!good) { setStep('you'); return }
    for (const first of FIRST) {
      if (!await library.find(`heroine/${heroine}/${first}`, 'scene').catch(() => undefined)) continue
      sound.play('ui/choose')
      session.begin({ name: good, pronouns })
      const reply = await session.play(`heroine/${heroine}/${first}`, heroine)
      if (reply.ok) { session.remember('home'); go('scene') } else setTrouble(reply.reason)
      return
    }
    setTrouble('Her story can’t be opened right now. Check your connection, or pick someone else.')
  }
  if (step === 'you') return (
    <form className="ue-new" onSubmit={(e) => { e.preventDefault(); if (good) { sound.play('ui/choose'); setStep('her') } }}>
      <Picture slot={{ kind: 'splash', subject: 'title' }} className="ue-title-art" /><div className="ue-title-shade" aria-hidden />
      <div className="ue-form">
        <label htmlFor="ue-name">{config.words.askName}</label>
        <input id="ue-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={NAME_LIMIT * 2} autoComplete="off" autoCapitalize="words" spellCheck={false} enterKeyHint="next" autoFocus aria-invalid={name !== '' && !good} />
        <div className="ue-segments" role="group" aria-label="Your pronouns">
          {PRONOUNS.map((p) => <button key={p} type="button" aria-pressed={pronouns === p} onClick={() => { sound.play('ui/move'); setPronouns(p) }}>{{ they: 'They / them', she: 'She / her', he: 'He / him' }[p]}</button>)}
        </div>
        <div className="ue-row"><button type="button" className="ue-button" onClick={() => go('')}>Back</button><button className="ue-button" data-main disabled={!good}>That’s me</button></div>
      </div>
    </form>
  )
  return (
    <section className="ue-pick">
      <header><button type="button" className="ue-button" onClick={() => setStep('you')}>Back</button><h2>{config.words.askHeroine}</h2></header>
      {trouble && <p role="alert">{trouble}</p>}
      <div className="ue-cards">{heroines.map((id) => <HeroineCard key={id} id={id} name={person(id)?.name ?? ''} work={workOf(person, id)} onPick={() => { void begin(id) }} />)}</div>
    </section>
  )
}

/** Her picture is read only once her card is near the screen: a full roster is 200 of them. */
export function HeroineCard({ id, name, work, onPick }: { id: string; name: string; work?: string; onPick: () => void }) {
  const box = useRef<HTMLButtonElement>(null)
  const [near, setNear] = useState(typeof IntersectionObserver === 'undefined')
  useEffect(() => {
    if (near || !box.current) return
    const seen = new IntersectionObserver((rows) => { if (rows.some((r) => r.isIntersecting)) setNear(true) }, { rootMargin: '300px' })
    seen.observe(box.current)
    return () => seen.disconnect()
  }, [near])
  return <button ref={box} type="button" className="ue-card" onClick={onPick}>{near && <Picture slot={{ kind: 'portrait', subject: id }} />}<span><b>{name}</b>{work && <small className="ue-work">{work}</small>}</span></button>
}
