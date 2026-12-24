// Starts one game's API and web client from its main checkout, on the atlas's own ports, with its own throwaway save.
// It never edits a game: the save file, Vite's cache and the browser profile all live in the atlas's work folder.
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

export const WORKSPACE = process.env.ATLAS_WORKSPACE ?? join(homedir(), 'workspace')
export const CONTENT = join(WORKSPACE, 'uma-platform/content/atlas')
export const GAME_RELEASE_ROOT = join(WORKSPACE, 'uma-platform/content/authoring/game-releases')
export const CYBER_EDITION_ROOT = join(GAME_RELEASE_ROOT, 'uma-cyberpunk')

export const GAMES = {
  farm: { repo: 'uma-farm', scope: '@farm', api: 6101, web: 6111, chrome: 6121, entry: '/', env: {} },
  quest: { repo: 'uma-quest', scope: '@quest', api: 6102, web: 6112, chrome: 6122, entry: '/', env: {} },
  cyberpunk: { repo: 'uma-cyberpunk', scope: '@cyber', api: 6103, web: 6113, chrome: 6123, entry: '/campaign',
    env: { CYBER_EDITION_PACK_DIR: CYBER_EDITION_ROOT, CYBER_EDITION_SAVE_ENABLED: '1' },
    web_env: { VITE_CYBER_INSTALLED_EDITION: '1' } },
}

const newest = (dir) => readdirSync(dir, { withFileTypes: true, recursive: true })
  .filter((e) => e.isFile() && /\.ts$/.test(e.name) && !/\.test\.ts$/.test(e.name))
  .reduce((max, e) => Math.max(max, statSync(join(e.parentPath, e.name)).mtimeMs), 0)

const run = (cmd, args, options) => new Promise((done, fail) => {
  const child = spawn(cmd, args, { stdio: 'inherit', ...options })
  child.on('error', fail).on('exit', (code) => code ? fail(new Error(`${cmd} ${args.join(' ')} exited ${code}`)) : done())
})

export function workFolder(game, { fresh = false } = {}) {
  const dir = join(CONTENT, game, 'work')
  if (fresh) rmSync(dir, { recursive: true, force: true })
  mkdirSync(dir, { recursive: true })
  return dir
}

async function until(url, ms, child) {
  const end = Date.now() + ms
  while (Date.now() < end) {
    if (child?.exitCode != null) throw new Error(`The server for ${url} stopped (${child.exitCode}).`)
    try { if ((await fetch(url)).status < 500) return } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 200))
  }
  throw new Error(`Nothing answered at ${url} in ${ms / 1000}s.`)
}

/** The API, then the client. Returns the client's address and a stop function. */
export async function startGame(game, { log = () => {} } = {}) {
  const at = GAMES[game]
  const repo = join(WORKSPACE, at.repo)
  const work = workFolder(game)
  const api = join(repo, 'apps/api'), main = join(api, 'dist/main.js')
  const sources = [join(api, 'src'), ...readdirSync(join(repo, 'packages')).map((p) => join(repo, 'packages', p, 'src'))]
  if (!existsSync(main) || sources.some((dir) => existsSync(dir) && newest(dir) > statSync(main).mtimeMs)) {
    log('building the API')
    await run('pnpm', ['--filter', `${at.scope}/api...`, 'run', 'build'], { cwd: repo })
  }
  // Something already answering here would be another run, with another save.
  for (const port of [at.api, at.web]) if (await fetch(`http://127.0.0.1:${port}/`).then(() => true, () => false)) throw new Error(`Port ${port} is already in use. Stop the other atlas run first.`)
  const server = spawn(process.execPath, ['dist/main.js'], {
    cwd: api, stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, AUTH_MODE: 'disabled', PORT: String(at.api), LOCAL_SAVE_FILE: join(work, 'save.json'),
      LOCAL_MEASUREMENTS_FILE: join(work, 'measurements.json'), ALLOWED_ORIGIN: `http://127.0.0.1:${at.web}`, ...at.env },
  })
  process.once('exit', () => server.kill()) // never outlive this run
  const apiLog = []
  for (const stream of [server.stdout, server.stderr]) stream.on('data', (d) => apiLog.push(String(d)))
  let vite
  const stop = async () => { await vite?.close().catch(() => {}); if (server.exitCode == null) server.kill() }
  try {
    await until(`http://127.0.0.1:${at.api}/api/health`, 30_000, server)
    // The game's own Vite and config, so what we see is what its developers see. Only ports and the cache folder differ.
    Object.assign(process.env, at.web_env ?? {})
    const web = join(repo, 'apps/web')
    const require = createRequire(join(web, 'package.json'))
    const { createServer } = await import(pathToFileURL(join(require.resolve('vite/package.json'), '../dist/node/index.js')).href)
    process.chdir(web)
    vite = await createServer({ root: web, configFile: join(web, 'vite.config.ts'), cacheDir: join(work, '..', 'vite-cache'), logLevel: 'error',
      server: { port: at.web, strictPort: true, host: '127.0.0.1', hmr: false, watch: null, proxy: { '/api': { target: `http://127.0.0.1:${at.api}`, changeOrigin: true } } } })
    await vite.listen()
    return { url: `http://127.0.0.1:${at.web}`, repo, stop, apiLog, work }
  } catch (error) { await stop(); throw new Error(`${error.message}\n${apiLog.slice(-15).join('')}`) }
}
