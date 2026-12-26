// What a game's API is told, and nothing else: its name, who may sign in, and where its saves and content are. The API
// passes its own environment in; this package never reads `process.env`.
import { resolve } from 'node:path'
import { authMode, type AuthOptions } from '../auth/options.js'
import { GAMES, type Game } from './saves.js'

export const CHANNELS = ['dev', 'prod'] as const
export type Channel = (typeof CHANNELS)[number]

/** Where each game's API listens on your computer, so all three can run at once. Cloud Run always names the port. */
export const LOCAL_PORTS: Readonly<Record<Game, number>> = { farm: 8101, quest: 8091, cyberpunk: 8121 }

export interface GameApiSettings {
  readonly game: Game
  readonly port: number
  /** The commit the image was built from, which `/api/health` answers with. */
  readonly build: string
  readonly auth: Pick<AuthOptions, 'mode' | 'allowedEmail'>
  /** A private bucket and the released channel in it, or a folder on this computer. */
  readonly content: { readonly bucket: string; readonly channel: Channel } | { readonly dir: string }
  readonly saves: { readonly bucket: string; readonly channel: Channel } | { readonly dir: string }
}

/**
 * | Variable | What |
 * |---|---|
 * | `GAME` | `farm`, `quest` or `cyberpunk` |
 * | `ALLOWED_EMAIL` | The one account let in |
 * | `CONTENT_BUCKET`, `SAVE_BUCKET` | The game's two private buckets |
 * | `CHANNEL` | `dev` or `prod`: which release it serves, and whose saves it keeps |
 * | `CONTENT_DIR`, `SAVE_DIR` | Folders instead of buckets, for local development |
 * | `AUTH_MODE` | `disabled` lets everyone in as `local-dev`, for local development only |
 * | `PORT`, `BUILD_ID` | Where it listens (each game has its own local port), and the commit it was built from |
 *
 * On Cloud Run (which sets `K_SERVICE`) it needs both buckets, the channel and the email, and refuses to start with the
 * sign-in off: a missing setting stops a deploy, and never opens a save or keeps one on a disk that's thrown away.
 */
export function gameApiSettings(env: Readonly<Record<string, string | undefined>>, cwd: string): GameApiSettings {
  const wrong: string[] = []
  const game = GAMES.find((g) => g === env.GAME)
  if (!game) wrong.push(`GAME must be one of ${GAMES.join(', ')}`)
  const channel = CHANNELS.find((c) => c === env.CHANNEL)
  if ((env.CONTENT_BUCKET || env.SAVE_BUCKET) && !channel) wrong.push(`CHANNEL must be one of ${CHANNELS.join(', ')}`)
  const port = Number(env.PORT ?? LOCAL_PORTS[game ?? 'farm'])
  if (!Number.isInteger(port) || port < 0 || port > 65535) wrong.push('PORT must be a port number')
  const auth = { mode: authMode(env.AUTH_MODE), allowedEmail: env.ALLOWED_EMAIL?.trim() ?? '' }
  if (auth.mode === 'disabled' && (env.CONTENT_BUCKET || env.SAVE_BUCKET)) wrong.push('AUTH_MODE=disabled is for local folders only, never a bucket')
  if (env.K_SERVICE) {
    if (auth.mode === 'disabled') wrong.push('AUTH_MODE=disabled never runs on Cloud Run')
    for (const name of ['ALLOWED_EMAIL', 'CONTENT_BUCKET', 'SAVE_BUCKET']) if (!env[name]?.trim()) wrong.push(`${name} is missing`)
  }
  if (wrong.length || !game) throw new Error(`This game API can't start:\n- ${wrong.join('\n- ')}`)
  return {
    game, port, auth, build: env.BUILD_ID ?? 'local',
    content: env.CONTENT_BUCKET && channel ? { bucket: env.CONTENT_BUCKET, channel } : { dir: resolve(cwd, env.CONTENT_DIR ?? '../../content/packs') },
    saves: env.SAVE_BUCKET && channel ? { bucket: env.SAVE_BUCKET, channel } : { dir: resolve(cwd, env.SAVE_DIR ?? '.data/saves') },
  }
}
