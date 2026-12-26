import { useEffect, useState } from 'react'
import type { SaveCopy } from '../../device/index.js'
import type { Save } from '../../save.js'
import { useGame } from '../context.js'
import { Sheet } from '../Presenter.js'
import { ago } from '../road.js'

const WHY: Record<SaveCopy['why'], string> = { 'new-game': 'Kept when a new game started', update: 'Kept before an update', 'other-device': 'Kept from another device' }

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

const count = (s: Save) => { const n = (s.state.story as { played?: unknown[] } | undefined)?.played?.length ?? 0; return `${n} scene${n === 1 ? '' : 's'} finished` }

/** Two devices moved on separately. The player picks, and nothing is lost either way. */
export function TwoSaves() {
  const { view, session } = useGame()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  if (!view.ask) return null
  const pick = (which: 'here' | 'there') => { setBusy(true); setFailed(false); session.choose(which).catch(() => setFailed(true)).finally(() => setBusy(false)) }
  const card = (which: 'here' | 'there', title: string, s: Save) => (
    <button type="button" className="ue-plate" disabled={busy} onClick={() => pick(which)}>
      <small>{title}</small><b>{s.player.name}</b><span>{[session.tell(s), count(s)].filter(Boolean).join(' · ')}</span><small>Played {ago(s.savedAt)}</small></button>
  )
  return (
    <Sheet title="Which game do you want to go on with?" onClose={() => {}}>
      <p>You played on two devices, and the two games went different ways. The one you don’t pick is kept under Saves.</p>
      <div className="ue-two">{card('here', 'On this device', view.ask.here)}{card('there', 'On your other device', view.ask.there)}</div>
      {failed && <p role="alert">That didn’t go through. Check your connection and pick again.</p>}
    </Sheet>
  )
}
