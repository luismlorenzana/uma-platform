// Who may ask this API from another site. Its own page is same-origin (Hosting rewrites /api/** to Cloud Run), and the three games ask
// for one thing: the record they share. They can't reach another route from a browser, whoever is signed in.
import type { CorsOptionsDelegate } from '@nestjs/common/interfaces/external/cors-options.interface'
import type { Request } from 'express'

/** A game's own site, and its previews and staging, which Hosting names after it. */
const GAME_SITE = /^https:\/\/uma-(?:farm|quest|cyberpunk)(?:--[a-z0-9-]+)?\.web\.app$/
const SHARED = /^\/api\/prism(?:\/|$)/

export const mayAsk = (origin: string | undefined, path: string, own: readonly string[]): boolean =>
  !!origin && (own.includes(origin) || (SHARED.test(path) && GAME_SITE.test(origin)))

export const corsFor = (own: readonly string[]): CorsOptionsDelegate<Request> => ({ headers: { origin }, path }, done) => {
  done(null as unknown as Error, { origin: mayAsk(origin, path, own) ? origin! : false, credentials: false, methods: ['GET', 'PUT', 'POST', 'PATCH', 'DELETE', 'HEAD'], maxAge: 3600 })
}
