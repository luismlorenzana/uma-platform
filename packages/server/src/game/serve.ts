// Starts a game's API: the one line a game's own `apps/api` calls.
import 'reflect-metadata'
import type { INestApplication } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import type { NestExpressApplication } from '@nestjs/platform-express'
import { GameApiModule, type GameApiParts } from './module.js'
import { gameApiSettings } from './settings.js'

/**
 * Every route is under `/api`. There's no CORS: in production Firebase Hosting sends `/api/**` here from the game's own
 * address, and in development Vite's proxy does.
 */
export async function serveGame(env: Readonly<Record<string, string | undefined>>, parts: GameApiParts & { readonly cwd?: string; readonly quiet?: boolean } = {}): Promise<INestApplication> {
  const settings = gameApiSettings(env, parts.cwd ?? process.cwd())
  const app = await NestFactory.create<NestExpressApplication>(GameApiModule.forRoot(settings, parts), parts.quiet ? { logger: false } : {})
  app.useBodyParser('json', { limit: '1mb' })
  app.disable('x-powered-by')
  app.setGlobalPrefix('api')
  app.enableShutdownHooks()
  await app.listen(settings.port, '0.0.0.0')
  // eslint-disable-next-line no-console
  if (!parts.quiet) console.log(`[api] ${settings.game} on :${settings.port}, sign-in ${settings.auth.mode}, build ${settings.build}`)
  return app
}
