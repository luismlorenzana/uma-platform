import { useEffect, useState } from 'react'
import { SaveCopies, SaveFiles } from './Saves.js'
import { SettingsRows, Sheet } from '../Presenter.js'
import { Picture } from '../picture.js'
import { ago } from '../road.js'
import { useGame } from '../context.js'

const CLOUD = { off: 'Saved on this device', saving: 'Saving online…', saved: 'Saved online', offline: 'Offline. Saved on this device', ask: 'Two saves differ', newer: 'Update the game to save online. Saved on this device' } as const

export default function Title() {
  const { config, view, save, session, go, state, sound } = useGame()
  const [open, setOpen] = useState<'settings' | 'saves' | 'over'>()
  const scene = state<{ run?: unknown }>('story')?.run
  const tell = save && session.tell()
  useEffect(() => { sound.music('music/title'); return () => sound.music(undefined) }, [sound])
  useEffect(() => { void session.sync() }, [session])
  const start = () => { sound.play('ui/choose'); go('new') }
  return (
    <section className="ue-title">
      <Picture slot={{ kind: 'splash', subject: 'title' }} className="ue-title-art" />
      <div className="ue-title-shade" aria-hidden />
      <header><h1>{config.words.title}</h1><p>{config.words.tagline}</p></header>
      <nav aria-label="Title">
        {save && <button type="button" className="ue-plate" data-main autoFocus onClick={() => { sound.play('ui/choose'); go(scene ? 'scene' : save.where ?? 'home') }}>
          <b>Continue</b><small>{[save.player.name, tell, ago(save.savedAt)].filter(Boolean).join(' · ')}</small></button>}
        <button type="button" className="ue-plate" data-main={!save || undefined} disabled={!view.ready} onClick={() => (save ? setOpen('over') : start())}><b>{config.words.begin}</b></button>
        <div className="ue-row">
          <button type="button" className="ue-plate" onClick={() => setOpen('settings')}><b>Settings</b></button>
          <button type="button" className="ue-plate" onClick={() => setOpen('saves')}><b>Saves</b></button>
        </div>
      </nav>
      {view.ready && save && <p className="ue-cloud" data-state={view.cloud}>{CLOUD[view.cloud]}</p>}
      {open === 'settings' && <Sheet title="Settings" onClose={() => setOpen(undefined)}><SettingsRows /><SaveFiles onOpen={() => setOpen(undefined)} /></Sheet>}
      {open === 'saves' && <Sheet title="Saves" onClose={() => setOpen(undefined)}><SaveCopies onOpen={() => setOpen(undefined)} /></Sheet>}
      {open === 'over' && <Sheet title="Start a new game?" onClose={() => setOpen(undefined)}>
        <p>{save?.player.name}’s game is kept under Saves, and you can go back to it.</p>
        <div className="ue-row"><button type="button" className="ue-button" data-main onClick={start}>Start a new game</button><button type="button" className="ue-button" onClick={() => setOpen(undefined)}>Not now</button></div>
      </Sheet>}
    </section>
  )
}
