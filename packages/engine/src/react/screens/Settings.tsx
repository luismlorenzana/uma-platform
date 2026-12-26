import { useState } from 'react'
import { useGame } from '../context.js'
import { SettingsRows, Sheet } from '../Presenter.js'
import { useEscape } from './Menu.js'
import { SaveCopies, SaveFiles } from './Saves.js'

/** Everything the player can set, from the title and from the menu. What this device or this build can't do isn't shown. */
export default function SettingsScreen() {
  const { config, back, save } = useGame()
  const { account, install } = config.app ?? {}
  const [older, setOlder] = useState(false)
  useEscape(back)
  return (
    <section className="ue-pick ue-settings-page">
      <header><button type="button" className="ue-button" autoFocus onClick={() => back()}>Back</button><h2>Settings</h2></header>
      <div className="ue-settings-body">
        <SettingsRows />
        {account && (
          <div className="ue-setting"><span>Saving online</span><div className="ue-row">
            {account.signedIn
              ? <><p>{account.name ? `Signed in as ${account.name}` : 'Signed in'}</p><button type="button" className="ue-button" onClick={account.signOut}>Sign out</button></>
              : account.later ? <p>This comes later. Your game is kept on this device.</p>
              : <button type="button" className="ue-button" disabled={!account.ready} onClick={account.signIn}>Sign in with Google</button>}
          </div></div>
        )}
        {account?.trouble && <p role="alert">{account.trouble}</p>}
        <SaveFiles onOpen={() => back()} />
        <div className="ue-setting"><span>Older saves</span><div className="ue-row"><button type="button" className="ue-button" onClick={() => setOlder(true)}>See them</button></div></div>
        {install && (
          <div className="ue-setting"><span>On your phone</span><div className="ue-row">
            {install.how === 'ask'
              ? <button type="button" className="ue-button" onClick={install.ask}>Install the game</button>
              : <p>In Safari, tap Share, then Add to Home Screen.</p>}
          </div></div>
        )}
        {!save && <p>Your game starts with New game, on the title.</p>}
      </div>
      {older && <Sheet title="Older saves" onClose={() => setOlder(false)}><SaveCopies onOpen={() => { setOlder(false); back() }} /></Sheet>}
    </section>
  )
}
