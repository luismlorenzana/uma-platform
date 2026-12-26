import { useEffect, useRef, useState } from 'react'
import type { SaveCopy } from '../../device/index.js'
import type { Save } from '../../save.js'
import { TIERS, type Tier } from '../../scene.js'
import { progressOf, type StoryState } from '../../story.js'
import { useGame } from '../context.js'
import { Sheet } from '../Presenter.js'
import { ago } from '../road.js'

const WHY: Record<SaveCopy['why'], string> = { 'new-game': 'Kept when a new game started', update: 'Kept before an update', 'other-device': 'Kept from another device', file: 'Kept when a file was opened', 'signed-in': 'Kept from before you signed in' }

export function SaveCopies({ onOpen }: { onOpen: () => void }) {
  const { session } = useGame()
  const [copies, setCopies] = useState<SaveCopy[]>()
  useEffect(() => { void session.copies().then(setCopies) }, [session])
  if (!copies) return <div className="ue-wait" role="status"><i /></div>
  if (!copies.length) return <p>No older saves. One is kept whenever you start again, and before every update.</p>
  return <ul className="ue-saves">{copies.map((c) => (
    <li key={c.id}><div><b>{c.save.player.name}</b><span>{[session.tell(c.save), ago(c.save.savedAt)].filter(Boolean).join(' · ')}</span><small>{WHY[c.why]}</small></div>
      <button type="button" className="ue-button" onClick={() => { void session.restore(c).then(onOpen) }}>Play this one</button></li>))}</ul>
}

/** The game as a file of the player's own: one to keep, and one to open. */
export function SaveFiles({ onOpen }: { onOpen: () => void }) {
  const { session, save } = useGame()
  const [trouble, setTrouble] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const keep = async () => {
    const made = session.toFile()
    if (!made) return
    const file = new File([made.text], made.name, { type: 'application/json' })
    // An installed game on a phone has no downloads of its own, so the phone's share sheet takes the file there.
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file] }).catch((error: unknown) => { if ((error as Error).name !== 'AbortError') setTrouble('That didn’t go through. Try again.') })
      return
    }
    const url = URL.createObjectURL(file), link = Object.assign(document.createElement('a'), { href: url, download: made.name })
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
  }
  const open = async (file: File | undefined) => {
    if (!file) return
    const said = await file.text().then((text) => session.fromFile(text), () => ({ ok: false as const, reason: 'This file can’t be read.' }))
    if (said.ok) onOpen(); else setTrouble(said.reason)
  }
  return <>
    <div className="ue-setting"><span>Your game as a file</span><div className="ue-row">
      <button type="button" className="ue-button" disabled={!save} onClick={() => { setTrouble(''); void keep() }}>Keep a copy</button>
      <button type="button" className="ue-button" onClick={() => { setTrouble(''); input.current?.click() }}>Open a copy</button>
      <input ref={input} type="file" accept="application/json,.json" hidden aria-label="A saved game" onChange={(e) => { void open(e.target.files?.[0]); e.target.value = '' }} />
    </div></div>
    {trouble && <p role="alert">{trouble}</p>}
  </>
}

const TIER: Record<Tier, (n: number) => string> = { met: (n) => `${n} met`, friend: (n) => `${n} friend${n === 1 ? '' : 's'}`, trusted: (n) => `${n} trusted`, dating: (n) => `${n} dating`, 'true-love': (n) => `${n} true love` }
/** How far a save has come, in words: whom you know and how well, and the scenes finished. */
function farOf(save: Save): string {
  const { scenes, tiers } = progressOf(save.state.story as StoryState | undefined)
  return [...TIERS.flatMap((t) => (tiers[t] ? [TIER[t](tiers[t])] : [])), `${scenes} scene${scenes === 1 ? '' : 's'} finished`].join(' · ')
}
/** The chapter a save is in, by its title. */
export function useChapter(last: string | undefined): string | undefined {
  const { library } = useGame()
  const [title, setTitle] = useState<string>()
  useEffect(() => {
    let live = true
    setTitle(undefined)
    if (last) library.find(last, 'scene').then((p) => { if (live) setTitle(p?.data.title) }, () => {})
    return () => { live = false }
  }, [library, last])
  return title
}

/** Two devices moved on separately. The player picks, and nothing is lost either way. */
export function TwoSaves() {
  const { view, session } = useGame()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const lastOf = (s: Save | undefined) => s && progressOf(s.state.story as StoryState | undefined).last
  const chapters = { here: useChapter(lastOf(view.ask?.here)), there: useChapter(lastOf(view.ask?.there)) }
  if (!view.ask) return null
  const pick = (which: 'here' | 'there') => { setBusy(true); setFailed(false); session.choose(which).catch(() => setFailed(true)).finally(() => setBusy(false)) }
  const card = (which: 'here' | 'there', title: string, s: Save) => (
    <button type="button" className="ue-plate" disabled={busy} onClick={() => pick(which)}>
      <small>{title}</small><b>{s.player.name}</b><span>{[session.tell(s), chapters[which]].filter(Boolean).join(' · ')}</span><span>{farOf(s)}</span><small>Played {ago(s.savedAt)}</small></button>
  )
  return (
    <Sheet title="Which game do you want to go on with?">
      <p>There are two games here, and they went different ways. The one you don’t pick is kept under Saves.</p>
      <div className="ue-two">{card('here', 'On this device', view.ask.here)}{card('there', view.ask.there.device && view.ask.there.device === view.ask.here.device ? 'Saved online before' : 'On your other device', view.ask.there)}</div>
      {failed && <p role="alert">That didn’t go through. Check your connection and pick again.</p>}
    </Sheet>
  )
}
