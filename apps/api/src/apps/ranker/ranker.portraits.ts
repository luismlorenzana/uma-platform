import type { FileSource } from '@luismlorenzana/uma-server/content'
import sharp from 'sharp'

export const PORTRAIT_PACK_ALLOW = /portraits\/v1\/(?:face|square)\/(?:master|ranker|art|character-art)\/[a-z0-9.\/-]+\.webp/

const sources = {
  master: /^art\/(?:outfit-faces|outfit-busts|outfit-portraits|character-faces)\/[a-z0-9-]+\.[a-f0-9]{16}$/,
  ranker: /^assets\/cast\/[a-z0-9-]+-(?:face|art|splash)\.[a-f0-9]{8}$/,
  art: /^universes\/(?:cyberpunk|high-fantasy|farm-life)\/(?:images|profiles|portraits\/bases)\/[a-z0-9-]+\.[a-f0-9]{16}$/,
  'character-art': /^(uma-(?:cyberpunk|quest|farm)\/(?:uma|gen|hsr|wuwa|zzz|human|elf|devil|angel)\/base-art\/images\/[a-z0-9][a-z0-9-]*)-(png|webp)(\.[a-f0-9]{16})$/,
} as const
type Source = keyof typeof sources

function portraitSource(path: string) {
  const match = /^portraits\/v1\/(face|square)\/(master|ranker|art|character-art)\/(.+)\.webp$/.exec(path)
  if (!match?.[3]) return null
  const kind = match[1], source = match[2] as Source, stem = match[3]
  if (source === 'character-art') {
    // The private pack requires the content hash immediately before the output extension.
    const native = /^(uma-(?:cyberpunk|quest|farm)\/group-[1-5]\/soul-[a-f0-9-]{36}\/base-art)\/(png|webp)\.([a-f0-9]{64})$/.exec(stem)
    if (native) return { source, path: native[1] + '/' + native[3] + '.' + native[2], closeUp: kind === 'face' && native[2] === 'png' }
    const base = sources[source].exec(stem)
    if (!base) return null
    return { source, path: `${base[1]}${base[3]}.${base[2]}`, closeUp: kind === 'face' && base[2] === 'png' }
  }
  if (!sources[source].test(stem)) return null
  const png = source === 'art' && !stem.includes('/profiles/')
  return { source, path: `${stem}${png ? '.png' : '.webp'}`, closeUp: kind === 'face' }
}

export async function renderRankerPortrait(raw: Uint8Array, closeUp: boolean): Promise<Uint8Array> {
  const image = sharp(raw, { limitInputPixels: 24_000_000 })
  if (closeUp) {
    const { width, height } = await image.metadata()
    if (!width || !height) throw new Error('Ranker portrait has no image dimensions.')
    const square = Math.min(width, height)
    const side = Math.max(1, Math.floor(square / 2.7))
    image.extract({
      left: Math.floor((width - side) / 2),
      top: Math.floor((square - side) * 0.08),
      width: side,
      height: side,
    })
  }
  return image.resize(384, 384, { fit: 'cover', withoutEnlargement: true })
    .webp({ quality: 94, alphaQuality: 100 }).toBuffer()
}

export class RankerPortraits implements FileSource {
  private readonly hot = new Map<string, Uint8Array>()
  private readonly pending = new Map<string, Promise<Uint8Array | null>>()
  private readonly jobs: (() => Promise<void>)[] = []
  private running = 0
  private cacheBytes = 0

  constructor(private readonly files: Record<Source, FileSource>) {}

  private runNext(): void {
    if (this.running >= 4) return
    const job = this.jobs.shift()
    if (!job) return
    this.running++
    void job().finally(() => {
      this.running--
      this.runNext()
    })
  }

  async read(path: string): Promise<Uint8Array | null> {
    const asset = portraitSource(path)
    if (!asset) return null
    const hit = this.hot.get(path)
    if (hit) {
      this.hot.delete(path)
      this.hot.set(path, hit)
      return hit
    }
    const existing = this.pending.get(path)
    if (existing) return existing
    const next = new Promise<Uint8Array | null>((resolve, reject) => {
      this.jobs.push(async () => {
        try {
          const raw = await this.files[asset.source].read(asset.path)
          if (!raw) return resolve(null)
          const bytes = await renderRankerPortrait(raw, asset.closeUp)
          this.hot.set(path, bytes)
          this.cacheBytes += bytes.byteLength
          for (const [oldPath, buffer] of this.hot) {
            if (this.cacheBytes <= 24 * 1024 * 1024) break
            this.hot.delete(oldPath)
            this.cacheBytes -= buffer.byteLength
          }
          resolve(bytes)
        } catch (error) { reject(error) }
      })
    }).finally(() => this.pending.delete(path))
    this.pending.set(path, next)
    this.runNext()
    return next
  }
}
