import { Component, lazy, Suspense, useEffect, useMemo, type ComponentType, type ReactNode } from 'react'
import { useLocation } from 'react-router'
import { NextProvider, useNext, type NextConfig } from './context.js'
import type { NextScreen } from './extension.js'
import { Frame, useFrame, type FrameLayout } from './frame.js'
import Home from './screens/Home.js'
import { Journal, Replay } from './screens/Journal.js'
import LiveScene from './screens/LiveScene.js'
import NewGame from './screens/NewGame.js'
import { TwoSaves } from './screens/Saves.js'
import Title from './screens/Title.js'

/** One screen that breaks says so, with a way back. The save is already on the device. */
class Guard extends Component<{ children: ReactNode; at: string }, { failed?: string }> {
  override state: { failed?: string } = {}
  static getDerivedStateFromError() { return { failed: 'yes' } }
  override componentDidCatch(error: unknown) { console.error('A screen failed:', error) }
  override componentDidUpdate(before: { at: string }) { if (before.at !== this.props.at && this.state.failed) this.setState({ failed: undefined }) }
  override render() {
    return this.state.failed
      ? <div className="ue-center"><p>This screen stopped working. Your game is saved.</p><a className="ue-button" data-main href="/next">Back to the title</a></div>
      : this.props.children
  }
}

const Waiting = () => <div className="ue-wait" role="status" aria-label="Opening"><i /></div>
/** Some screens draw a frame of their own, so the shell's steps aside for them. */
type Dress = (layout: FrameLayout, children: ReactNode) => ReactNode

export interface NextAppProps extends NextConfig {
  /** Wraps every screen, such as in uma-kit's `KitStage`. */
  dress?: Dress
}

export function NextApp({ dress, ...config }: NextAppProps) {
  return (
    <NextProvider config={config} opening={<Shell game={config.game}><Waiting /></Shell>}
      failed={(again) => <Shell game={config.game}><div className="ue-center"><p>The game couldn’t open on this device.</p><button type="button" className="ue-button" data-main onClick={again}>Try again</button></div></Shell>}>
      <Screens dress={dress} />
    </NextProvider>
  )
}

function Shell({ game, dress, children }: { game: string; dress?: Dress; children: ReactNode }) {
  return <Frame game={game}><Dressed dress={dress}>{children}</Dressed></Frame>
}
function Dressed({ dress, children }: { dress?: Dress; children: ReactNode }) {
  const layout = useFrame()
  return <>{dress ? dress(layout, children) : children}</>
}

function Screens({ dress }: { dress?: Dress }) {
  const { config, view, settings, session, path } = useNext()
  const { pathname } = useLocation()
  const screens = useMemo(() => config.extensions.flatMap((e) => e.screens ?? []).map((s) => ({ ...s, View: lazy(s.load) })), [config.extensions])
  const own = screens.find((s) => s.ownFrame && under(path, s))
  useEffect(() => { document.documentElement.toggleAttribute('data-next-still', settings.still); return () => document.documentElement.removeAttribute('data-next-still') }, [settings.still])
  if (own) return <Guard at={pathname}><Suspense fallback={<Waiting />}><own.View /></Suspense></Guard>
  if (view.trouble) return (
    <Shell game={config.game} dress={dress}><div className="ue-center"><p>{view.trouble.message}</p>
      {view.trouble.kind === 'newer' && <button type="button" className="ue-button" data-main onClick={() => location.reload()}>Update and try again</button>}</div></Shell>
  )
  return (
    <Shell game={config.game} dress={dress}>
      <Guard at={pathname}>
        <Suspense fallback={<Waiting />}>
          {screenAt(path, screens)}
        </Suspense>
      </Guard>
      <TwoSaves />
      {view.note && <button type="button" className="ue-note" role="status" onClick={() => session.dismiss()}>{view.note}</button>}
    </Shell>
  )
}
type Loaded = NextScreen & { View: ComponentType }
/**
 * Which screen an address means. Plain on purpose: react-router's own `Routes` would add its weight to the first load of
 * all three live games, and Uma Cyberpunk's has no room left.
 */
function screenAt(rest: string, screens: readonly Loaded[]): ReactNode {
  const [first = '', second] = rest.split('/')
  const theirs = screens.find((s) => under(rest, s))
  if (theirs) return <theirs.View />
  switch (first) {
    case '': return <Title />
    case 'new': return <NewGame />
    case 'scene': return <LiveScene />
    case 'journal': return second ? <Replay n={Number(second)} /> : <Journal />
    case 'home': { const home = screens.find((s) => s.home); return home ? <home.View /> : <Home /> }
    default: return <Title />
  }
}
const under = (path: string, screen: NextScreen) => path === screen.path || path.startsWith(`${screen.path}/`)
