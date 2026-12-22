// Shared by the Ranker's scripts: where things are on this Mac, the local release as a release source, the scoped
// gcloud (RK1).
import { execFileSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createReleaseClient, ReleaseSourceError, type ReleaseSource } from '@luismlorenzana/uma-data'
import type { CatalogInput } from '@uma-platform/tiers'

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')
export const content = resolve(process.env.UMA_CONTENT_DIR ?? resolve(root, 'content'))
/** The local copy of the bucket's `ranker/` folder (AP17): the dev API reads it, push and pull move it. */
export const mirror = resolve(content, 'authoring/ranker')
export const BUCKET = process.env.CONTENT_BUCKET ?? 'uma-platform-content'
export const REMOTE = `gs://${BUCKET}/ranker`

/** How to start gcloud on this platform. On Windows gcloud is `gcloud.cmd`, which Node only runs through the shell, so
 *  every argument is quoted for cmd.exe (none of ours holds a quote). Elsewhere it runs directly. */
export function gcloudCommand(args: string[], platform: NodeJS.Platform = process.platform): { file: string; args: string[]; shell: boolean } {
  if (platform !== 'win32') return { file: 'gcloud', args, shell: false }
  if (args.some((a) => a.includes('"'))) throw new Error('A gcloud argument with a quote cannot be passed through cmd.exe.')
  return { file: 'gcloud.cmd', args: args.map((a) => `"${a}"`), shell: true }
}

/** gcloud storage, scoped to the owner's default configuration and the games' project; never `config set`. `input` is its stdin. */
export function gcloud(args: string[], options: { allowFail?: boolean; input?: string } = {}): string {
  try {
    const command = gcloudCommand(['storage', ...args])
    return execFileSync(command.file, command.args, {
      env: { ...process.env, CLOUDSDK_ACTIVE_CONFIG_NAME: 'default', CLOUDSDK_CORE_PROJECT: process.env.CLOUDSDK_CORE_PROJECT ?? 'uma-rpg' },
      stdio: [options.input === undefined ? 'ignore' : 'pipe', 'pipe', options.allowFail ? 'pipe' : 'inherit'], encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, shell: command.shell,
      ...(options.input === undefined ? {} : { input: options.input }),
    })
  } catch (error) {
    if (options.allowFail) return ''
    throw error
  }
}

/** `content/release` (or `UMA_RELEASE_DIR`) read like the bucket: files at their manifest paths, the `latest` channel made from the manifest. */
export function localRelease(dir = resolve(process.env.UMA_RELEASE_DIR ?? resolve(content, 'release'))): ReleaseSource {
  return {
    async read(path) {
      const file = path.startsWith('files/') ? path.slice('files/'.length) : path.startsWith('manifests/') ? 'manifest.json' : path
      if (path.startsWith('channels/')) {
        const m = JSON.parse(await readFile(resolve(dir, 'manifest.json'), 'utf8')) as { version: string; schemaMajor: number; createdAt: string }
        return new TextEncoder().encode(JSON.stringify({ schemaMajor: m.schemaMajor, channel: 'latest', version: m.version, manifest: `manifests/v${m.schemaMajor}/${m.version}.json`, updatedAt: m.createdAt }))
      }
      try { return new Uint8Array(await readFile(resolve(dir, file))) } catch { throw new ReleaseSourceError(path, 404, `Missing ${path} in ${dir}`) }
    },
  }
}

export async function releaseInputs(source: ReleaseSource): Promise<Pick<CatalogInput, 'release' | 'characters' | 'outfits' | 'art'>> {
  const client = createReleaseClient({ source }), manifest = await client.manifest()
  const [characters, outfits, art] = await Promise.all([client.set(manifest, 'characters'), client.set(manifest, 'outfits'), client.art(manifest)])
  return { release: manifest.version, characters, outfits, art }
}
