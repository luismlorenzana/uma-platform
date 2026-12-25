// Uma Canon's API (CN1), under /api/canon, behind the owner guard like every route: the canon's page list and one page
// at a time, read only. The canon is `canon/` in the app's bucket, sent from the owner's machine by
// tools/canon-viewer/sync.mjs; the page's viewer is tools/canon-viewer/app, served at /canon-viewer/ and framed by /canon.
// Run locally it reads a folder in the same layout (CANON_DIR), which `sync.mjs push --to <folder>` writes.
import { resolve } from 'node:path'
import { BadRequestException, Controller, Get, Header, Inject, Module, NotFoundException, Query } from '@nestjs/common'
import { blobStore, type BlobStore } from '../../store/blob-store'

/** The files the canon is made of: the README, the shared pages, each game's own pages and the proposals. */
export const CANON_FILE = /^(README|(pages|proposals|games\/(farm|quest|cyberpunk))\/[a-z0-9][a-z0-9-]*)\.md$/

interface Manifest { pages?: unknown[]; games?: Record<string, unknown[]>; published?: string }

export class CanonReader {
  constructor(private readonly store: BlobStore) {}
  async manifest(): Promise<Manifest> {
    const blob = await this.store.read('manifest.json')
    if (!blob) throw new NotFoundException({ error: 'The canon has not been published yet' })
    return JSON.parse(new TextDecoder().decode(blob.bytes)) as Manifest
  }
  async file(path: unknown): Promise<string> {
    if (typeof path !== 'string' || !CANON_FILE.test(path)) throw new BadRequestException({ error: 'Not a canon page' })
    const blob = await this.store.read(path)
    if (!blob) throw new NotFoundException({ error: 'No such page' })
    return new TextDecoder().decode(blob.bytes)
  }
  async summary(): Promise<{ label: string; value: string }[]> {
    const m = await this.manifest().catch(() => null)
    if (!m) return [{ label: 'canon', value: 'not published' }]
    const own = Object.values(m.games ?? {}).reduce((n, pages) => n + pages.length, 0)
    return [{ label: 'shared pages', value: String(m.pages?.length ?? 0) }, { label: 'game pages', value: String(own) },
      ...(m.published ? [{ label: 'published', value: m.published.slice(0, 10) }] : [])]
  }
}

export const canonBlobs = (): BlobStore => blobStore({
  bucket: process.env.CONTENT_BUCKET, prefix: 'canon/', allowUppercasePaths: true,
  dir: resolve(process.cwd(), process.env.CANON_DIR ?? '../../content/canon-published'),
})

const CANON = Symbol('canon-reader')

@Controller('canon')
export class CanonController {
  constructor(@Inject(CANON) private readonly canon: CanonReader) {}

  /** The page list: groups, pages, each game's own pages and the proposals, as the viewer's manifest.json. */
  @Get('manifest')
  @Header('Cache-Control', 'private, no-store')
  manifest() { return this.canon.manifest() }

  /** One page's Markdown: `?path=pages/world.md`, `?path=games/farm/hub.md`, `?path=README.md`. */
  @Get('file')
  @Header('Content-Type', 'text/markdown; charset=utf-8')
  @Header('Cache-Control', 'private, no-store')
  file(@Query('path') path: unknown) { return this.canon.file(path) }

  /** A few numbers for the tile (AP4). */
  @Get('summary')
  @Header('Cache-Control', 'private, no-cache')
  summary() { return this.canon.summary() }
}

@Module({
  controllers: [CanonController],
  providers: [{ provide: CANON, useFactory: () => new CanonReader(canonBlobs()) }],
})
export class CanonModule {}
