import { Component, lazy, Suspense, useEffect, useMemo, type ComponentType, type ReactNode } from 'react'
import { useLocation } from 'react-router'
import { GameProvider, loadTwice, useGame, type GameConfig } from './context.js'
import type { GameScreen } from './extension.js'
import { Frame, useFrame, type FrameLayout } from './frame.js'
import Home from './screens/Home.js'
import Chats from './screens/Chats.js'
import { Journal, Replay } from './screens/Journal.js'
import LiveScene from './screens/LiveScene.js'
import Menu, { Hud } from './screens/Menu.js'
import NewGame from './screens/NewGame.js'
import { TwoSaves } from './screens/Saves.js'
import SettingsScreen from './screens/Settings.js'
import Title from './screens/Title.js'

/** One screen that breaks says so, with a way back. The save is already on the device. */
class Guard extends Component<{ children: ReactNode; at: string }, { failed?: string }> {
  override state: { failed?: string } = {}
  static getDerivedStateFromError() { return { failed: 'yes' } }
  override componentDidCatch(error: unknown) { console.error('A screen failed:', error) }
  override componentDidUpdate(before: { at: string }) { if (before.at !== this.props.at && this.state.failed) this.setState({ failed: undefined }) }
  override render() {
    return this.state.failed
      ? <div className="ue-center"><p>This screen stopped working. Your game is saved.</p><a className="ue-button" data-main href="/">Back to the title</a></div>
      : this.props.children
  }
}

const Waiting = () => <div className="ue-wait" role="status" aria-label="Opening"><i /></div>
/** Some screens draw a frame of their own, so the shell's steps aside for them. */
type Dress = (layout: FrameLayout, children: ReactNode) => ReactNode

export interface GameAppProps extends GameConfig {
  /** Wraps every screen, such as in uma-kit's `KitStage`. */
  dress?: Dress
}

export function GameApp({ dress, ...config }: GameAppProps) {
  const theme = config.theme ?? config.game
  return (
    <GameProvider config={config} opening={<Shell theme={theme}><Waiting /></Shell>}
      failed={(again, what) => <Shell theme={theme}><div className="ue-center"><p>{what === 'pack' ? 'The game’s opening couldn’t load. Check your connection and try again.' : what === 'rules' ? 'Part of the game didn’t arrive. Your save is safe, and it opens as soon as the rest is here.' : 'The game couldn’t open on this device.'}</p><button type="button" className="ue-button" data-main onClick={again}>Try again</button>{config.app?.account?.signedIn && <button type="button" className="ue-button" onClick={config.app.account.signOut}>Sign out</button>}</div></Shell>}>
      <Screens dress={dress} />
    </GameProvider>
  )
}

function Shell({ theme, size, dress, children }: { theme: string; size?: string; dress?: Dress; children: ReactNode }) {
  return <Frame theme={theme} size={size}><Dressed dress={dress}>{children}</Dressed></Frame>
}
function Dressed({ dress, children }: { dress?: Dress; children: ReactNode }) {
  const layout = useFrame()
  return <>{dress ? dress(layout, children) : children}</>
}

function Screens({ dress }: { dress?: Dress }) {
  const { config, view, settings, session, path } = useGame()
  const { pathname } = useLocation()
  const screens = useMemo(() => config.extensions.flatMap((e) => e.screens ?? []).map((s) => ({ ...s, View: lazy(loadTwice(s.load)) })), [config.extensions])
  const own = screens.find((s) => s.ownFrame && under(path, s))
  const theme = config.theme ?? config.game, home = screens.find((s) => s.home)
  // On the day itself, and nowhere else: a page of its own has its own way back.
  const atHome = !!view.save && (path === 'home' || path === home?.path)
  useEffect(() => { document.documentElement.toggleAttribute('data-still', settings.still); return () => document.documentElement.removeAttribute('data-still') }, [settings.still])
  if (own) return <Guard at={pathname}><Suspense fallback={<Waiting />}><own.View /></Suspense></Guard>
  if (view.trouble) return (
    <Shell theme={theme} size={settings.size} dress={dress}><div className="ue-center"><p>{view.trouble.message}</p>
      {view.trouble.kind === 'newer' && <button type="button" className="ue-button" data-main onClick={() => (config.app?.update ?? (() => location.reload()))()}>Update and try again</button>}</div></Shell>
  )
  return (
    <Shell theme={theme} size={settings.size} dress={dress}>
      <Guard at={pathname}>
        <Suspense fallback={<Waiting />}>
          {screenAt(path, screens)}
          {atHome && <Hud day={!home?.ownDay} />}
        </Suspense>
      </Guard>
      <TwoSaves />
      {view.note && <button type="button" className="ue-note" role="status" onClick={() => session.dismiss()}>{view.note}</button>}
    </Shell>
  )
}
type Loaded = GameScreen & { View: ComponentType }
/**
 * Which screen an address means. Plain on purpose: react-router's own `Routes` would add its weight to every game's first
 * load.
 */
function screenAt(rest: string, screens: readonly Loaded[]): ReactNode {
  const [first = '', second] = rest.split('/')
  const theirs = screens.find((s) => under(rest, s))
  if (theirs) return <theirs.View />
  switch (first) {
    case '': return <Title />
    case 'new': return <NewGame />
    case 'menu': return <Menu />
    case 'settings': return <SettingsScreen />
    case 'scene': return <LiveScene />
    case 'talks': return <Chats />
    case 'journal': return second ? <Replay n={Number(second)} /> : <Journal />
    case 'home': { const home = screens.find((s) => s.home); return home ? <home.View /> : <Home /> }
    default: return <Title />
  }
}
const under = (path: string, screen: GameScreen) => path === screen.path || path.startsWith(`${screen.path}/`)
