// The shared entrance protects the title, deep links, local saves and the shared record.
import { Frame, GameApp, type AppParts, type GameAppProps } from '@luismlorenzana/uma-engine/react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { AuthProvider, LOCAL_USER, useAuth, type FirebaseConfig } from '../auth/index.js'
import { appUpdateLifecycle, watchAppUpdates, type RegisterSW } from '../places/update-lifecycle.js'
import { useAppUpdate } from '../places/UpdateNotice.js'
import { recordExtension, RecordProvider, RecordWatch, type LoadSides } from '../record/index.js'
import { RecordStore } from '../record/store.js'
import { useInstall } from './install.js'

export interface GameShellProps extends Omit<GameAppProps, 'owner' | 'headers' | 'app'> {
  /** The game's own sign-in, or `local` for an API on this computer with its sign-in off. */
  firebase: FirebaseConfig | 'local'
  /** From `virtual:pwa-register`. Left out, the game is a page and never updates itself. */
  registerSW?: RegisterSW
  /** What fills this game's two sides of the record the three games share, `() => import('./sides')`. Left out, it takes no part. */
  record?: LoadSides
}

export function GameShell({ firebase, ...game }: GameShellProps) {
  const config = firebase === 'local' ? null : firebase
  // A missing hosted configuration must never select local development.
  if (firebase !== 'local' && (!config || !(config.apiKey && config.authDomain && config.projectId))) throw new Error('This build is missing its sign-in settings.')
  return <AuthProvider config={config}><Shell {...game} /></AuthProvider>
}

type Access = 'checking' | 'granted' | 'denied' | 'offline'

/** Ask the API even when the device has a complete pack and a save. A hosting rewrite can answer with a 200 HTML page. */
async function access(game: string, uid: string, tokenForUser: () => Promise<string | null>, signal: AbortSignal): Promise<Access> {
  try {
    const token = await tokenForUser()
    if (signal.aborted || !token) return 'offline'
    const response = await fetch('/api/access', {
      headers: { Authorization: `Bearer ${token}` }, cache: 'no-store', redirect: 'error', signal,
    })
    if (response.status === 401 || response.status === 403) return 'denied'
    if (response.status !== 200) return 'offline'
    const answer = await response.json()
    return answer?.game === game && answer.uid === uid ? 'granted' : 'denied'
  } catch { return 'offline' }
}

type ShellGame = Omit<GameShellProps, 'firebase'>

function Shell({ registerSW, ...game }: ShellGame) {
  const auth = useAuth()
  useEffect(() => { if (registerSW) watchAppUpdates(registerSW) }, [registerSW])
  if (!auth.authRequired) return <Player {...game} owner={LOCAL_USER.uid} />
  // An older adapter can still pass a fixture. Only local checks may use it.
  const { sample: _fixture, ...hosted } = game
  return <Entrance key={auth.user?.uid} {...hosted} />
}

/** Nothing that reads a device save, a content cache or a shared record mounts before approval. */
function Entrance(game: ShellGame) {
  const { ready, user, error, signIn, signOut, idToken } = useAuth()
  const [state, setState] = useState<Access>('checking')
  const [attempt, setAttempt] = useState(0)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState(false)
  const uid = user?.uid
  useEffect(() => {
    if (!ready || !uid) return
    let active: AbortController | undefined
    const check = async () => {
      active?.abort()
      const request = new AbortController()
      active = request
      setState('checking')
      const timeout = setTimeout(() => {
        if (request === active) { active = undefined; request.abort(); setState('offline') }
      }, 15_000)
      try {
        const result = await access(game.game, uid, idToken, request.signal)
        if (active === request) setState(result)
      } finally { clearTimeout(timeout) }
    }
    const lock = () => { active?.abort(); active = undefined; setState('offline') }
    const resume = () => { if (document.visibilityState === 'visible') void check() }
    const restore = (event: PageTransitionEvent) => { if (event.persisted) void check() }
    void check()
    window.addEventListener('offline', lock)
    window.addEventListener('online', resume)
    document.addEventListener('visibilitychange', resume)
    window.addEventListener('pageshow', restore)
    return () => {
      active?.abort()
      active = undefined
      window.removeEventListener('offline', lock)
      window.removeEventListener('online', resume)
      document.removeEventListener('visibilitychange', resume)
      window.removeEventListener('pageshow', restore)
    }
  }, [game.game, uid, ready, idToken, attempt])

  const leave = useCallback(async () => {
    setState('denied')
    setProblem(false)
    setBusy(true)
    try { await signOut() } catch { setProblem(true) } finally { setBusy(false) }
  }, [signOut])
  const enter = async () => {
    setBusy(true)
    setProblem(false)
    try { await signIn() } catch { setProblem(true) } finally { setBusy(false) }
  }
  if (ready && uid && state === 'granted') return <Player {...game} owner={uid} leave={leave} />
  const waiting = !ready || (!!uid && state === 'checking')
  return (
    <Frame theme={game.theme ?? game.game}>
      <main className="ue-center">
        <h1>{game.words.title}</h1>
        {waiting ? <p role="status">Checking access…</p> : !uid ? <>
          <p>Sign in with the owner’s Google account to play.</p>
          <button type="button" className="ue-button" data-main disabled={busy} onClick={enter}>Sign in with Google</button>
        </> : <>
          {state === 'denied' ? <p role="alert">This account can’t open the game.</p> : <>
            <p role="alert">We couldn’t check access. Check your connection and try again.</p>
            <button type="button" className="ue-button" data-main onClick={() => setAttempt(n => n + 1)}>Try again</button>
          </>}
          <button type="button" className="ue-button" disabled={busy} onClick={leave}>Use another account</button>
        </>}
        {(problem || error) && <p role="alert">Sign-in didn’t finish. Try again.</p>}
      </main>
    </Frame>
  )
}

function Player({ record, owner, leave, ...game }: ShellGame & { owner: string; leave?: () => Promise<void> }) {
  const auth = useAuth(), { authRequired, idToken } = auth
  const update = useAppUpdate(), install = useInstall()
  const app = useMemo<AppParts>(() => ({
    ...(leave && { account: {
      ready: true, signedIn: true, signIn: auth.signIn, signOut: leave,
      ...(auth.user?.name && { name: auth.user.name }),
    } }),
    ...(update.status !== 'current' && { update: () => appUpdateLifecycle.requestRestart() }),
    ...(install && { install }),
  }), [auth.user, auth.signIn, leave, update.status, install])
  const headers = useCallback(async (): Promise<Record<string, string>> => {
    const token = await idToken()
    if (authRequired && !token) throw new Error('Sign in again to continue.')
    return token ? { Authorization: `Bearer ${token}` } : {}
  }, [idToken, authRequired])
  const store = useMemo(() => (record ? new RecordStore({ game: game.game, owner, ...(authRequired && { headers }) }) : undefined), [record, game.game, owner, authRequired, headers])
  useEffect(() => { store?.open(); return () => store?.close() }, [store])
  const { extensions, dress } = game, all = useMemo(() => (record ? [...extensions, recordExtension] : extensions), [record, extensions])
  if (!store || !record) return <GameApp {...game} owner={owner} headers={headers} app={app} />
  return (
    <RecordProvider value={store}>
      <GameApp {...game} extensions={all} owner={owner} headers={headers} app={app} dress={(layout, children) => <RecordWatch store={store} load={record}>{dress ? dress(layout, children) : children}</RecordWatch>} />
    </RecordProvider>
  )
}
