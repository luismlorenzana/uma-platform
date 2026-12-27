// What a game mounts: uma-engine's screens, with what only the app around them can do. Signing in, which is offered and never
// asked for; a new version, which the title offers; and keeping the game on the phone.
import { GUEST } from '@luismlorenzana/uma-engine/device'
import { GameApp, type AppParts, type GameAppProps } from '@luismlorenzana/uma-engine/react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { AuthProvider, LOCAL_USER, useAuth, type FirebaseConfig } from '../auth/index.js'
import { appUpdateLifecycle, watchAppUpdates, type RegisterSW } from '../places/update-lifecycle.js'
import { useAppUpdate } from '../places/UpdateNotice.js'
import { recordExtension, RecordProvider, RecordWatch, type LoadSides } from '../record/index.js'
import { RecordStore } from '../record/store.js'
import { useHasApi } from './has-api.js'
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
  // Without its settings a build would quietly keep every save on the device, so it says so instead.
  if (config && !(config.apiKey && config.authDomain && config.projectId)) throw new Error('This build is missing its sign-in settings.')
  return <AuthProvider config={config}><Shell {...game} /></AuthProvider>
}

/** Whose game it was last time, so it opens at once and offline, before Google has answered. Only the account's id is kept. */
const keyOf = (game: string) => `uma-${game}-owner`
const remembered = (game: string) => { try { return localStorage.getItem(keyOf(game)) ?? undefined } catch { return undefined } }
const remember = (game: string, uid: string | undefined) => { try { if (uid) localStorage.setItem(keyOf(game), uid); else localStorage.removeItem(keyOf(game)) } catch { /* A private window: it's asked again next time. */ } }

function Shell({ registerSW, record, ...game }: Omit<GameShellProps, 'firebase'>) {
  const auth = useAuth(), { authRequired, idToken } = auth, uid = auth.user?.uid
  const [owner, setOwner] = useState(() => (authRequired ? remembered(game.game) ?? GUEST : LOCAL_USER.uid))
  const [trouble, setTrouble] = useState<string>()
  // Whoever signs in owns the game from then on. A sign-in that has run out changes nothing: the game plays on from the device.
  useEffect(() => { if (authRequired && uid) { remember(game.game, uid); setOwner(uid) } }, [authRequired, uid, game.game])
  useEffect(() => { if (registerSW) watchAppUpdates(registerSW) }, [registerSW])

  const update = useAppUpdate(), install = useInstall(), hasApi = useHasApi(game.game, authRequired)
  const signIn = useCallback(() => { setTrouble(undefined); auth.signIn().catch(() => setTrouble('Signing in didn’t finish. Try again.')) }, [auth])
  const signOut = useCallback(() => {
    void auth.signOut().then(() => { remember(game.game, undefined); setOwner(GUEST) }, () => setTrouble('Signing out didn’t finish. Try again.'))
  }, [auth, game.game])
  const app = useMemo<AppParts>(() => ({
    ...(authRequired && { account: {
      // Offered once there's somewhere to save, and not a moment before.
      ready: auth.ready && hasApi === 'yes', signedIn: !!uid, signIn, signOut,
      ...(hasApi === 'no' && { later: true }),
      ...(auth.user?.name && { name: auth.user.name }),
      ...((trouble ?? auth.error) && { trouble: trouble ?? 'Signing in didn’t finish. Try again.' }),
    } }),
    ...(update.status !== 'current' && { update: () => appUpdateLifecycle.requestRestart() }),
    ...(install && { install }),
  }), [authRequired, auth.ready, auth.user, auth.error, uid, hasApi, signIn, signOut, trouble, update.status, install])
  const headers = useCallback(async (): Promise<Record<string, string>> => {
    const token = await idToken()
    return token ? { Authorization: `Bearer ${token}` } : {}
  }, [idToken])
  const store = useMemo(() => (record ? new RecordStore({ game: game.game, owner, ...(authRequired && uid && { headers }) }) : undefined), [record, game.game, owner, authRequired, uid, headers])
  useEffect(() => { store?.open(); return () => store?.close() }, [store])
  const { extensions, dress } = game, all = useMemo(() => (record ? [...extensions, recordExtension] : extensions), [record, extensions])
  if (!store || !record) return <GameApp {...game} owner={owner} headers={headers} app={app} />
  return (
    <RecordProvider value={store}>
      <GameApp {...game} extensions={all} owner={owner} headers={headers} app={app} dress={(layout, children) => <RecordWatch store={store} load={record}>{dress ? dress(layout, children) : children}</RecordWatch>} />
    </RecordProvider>
  )
}
