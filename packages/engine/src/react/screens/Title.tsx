import { useEffect, useState } from 'react'
import { progressOf, type StoryState } from '../../story.js'
import { Sheet } from '../Presenter.js'
import { Picture } from '../picture.js'
import { ago } from '../road.js'
import { useGame } from '../context.js'
import { useChapter } from './Saves.js'

const CLOUD = { off: 'Saved on this device', saving: 'Saving online…', saved: 'Saved online', offline: 'Offline. Saved on this device', ask: 'Two saves differ', newer: 'Update the game to save online. Saved on this device' } as const

export default function Title() {
  const { config, view, save, session, go, state, sound, buzz } = useGame()
  const { account, update } = config.app ?? {}
  // With nowhere online to save to, a save that didn't get there isn't a phone that's offline.
  const cloud = account?.later && view.cloud !== 'saved' ? 'off' : view.cloud
  const [over, setOver] = useState(false)
  const [updating, setUpdating] = useState(false)
  const scene = state<StoryState>('story')?.run
  const chapter = useChapter(save && progressOf(state<StoryState>('story')).last)
  useEffect(() => { sound.music('music/title'); return () => sound.music(undefined) }, [sound])
  useEffect(() => { void session.sync() }, [session])
  const start = () => { sound.play('ui/choose'); buzz('choose'); go('new') }
  // The one place a new version is ever mentioned, and nothing reloads until the save is down.
  const renew = () => { setUpdating(true); void session.leave().catch(() => undefined).then(() => update!()) }
  return (
    <section className="ue-title">
      <Picture slot={{ kind: 'splash', subject: 'title' }} className="ue-title-art" />
      <div className="ue-title-shade" aria-hidden />
      <header><h1>{config.words.title}</h1><p>{config.words.tagline}</p></header>
      <nav aria-label="Title">
        {save && <button type="button" className="ue-plate" data-main autoFocus onClick={() => { sound.play('ui/choose'); buzz('choose'); go(scene ? 'scene' : save.where ?? 'home') }}>
          <b>Continue</b><small>{[session.tell(), chapter, ago(save.savedAt)].filter(Boolean).join(' · ')}</small></button>}
        <button type="button" className="ue-plate" data-main={!save || undefined} disabled={!view.ready} onClick={() => (save ? setOver(true) : start())}><b>{config.words.begin}</b></button>
        <button type="button" className="ue-plate" onClick={() => go('settings')}><b>Settings</b></button>
      </nav>
      <aside className="ue-title-side">
        {update && <button type="button" className="ue-button" data-main disabled={updating} onClick={renew}>{updating ? 'Updating…' : 'Update to the new version'}</button>}
        {view.ready && save && <p data-state={cloud}>{CLOUD[cloud]}</p>}
        {account && !account.signedIn && account.ready && !account.later && <button type="button" className="ue-link" onClick={account.signIn}>Sign in to save online</button>}
        {account?.trouble && <p role="alert">{account.trouble}</p>}
      </aside>
      {over && <Sheet title="Start a new game?" onClose={() => setOver(false)}>
        <p>Your game now is kept in Settings, under Older saves, and you can go back to it.</p>
        <div className="ue-row"><button type="button" className="ue-button" data-main onClick={start}>Start again</button><button type="button" className="ue-button" onClick={() => setOver(false)}>Keep playing this one</button></div>
      </Sheet>}
    </section>
  )
}
