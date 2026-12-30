// Uma Design's API, under /api/design, behind the owner guard like every route: the design bundle, read only. The bundle is
// `design/bundle.json` in the app's bucket, built and sent from the owner's machine by tools/design/sync.mjs
// (docs/platform-app/README.md, "Uma Design"). Run locally it reads a folder in the same layout (DESIGN_DIR, by default
// content/design, which `sync.mjs build` writes).
import { resolve } from 'node:path'
import { Controller, Get, Header, Inject, InternalServerErrorException, Module, NotFoundException } from '@nestjs/common'
import { blobStore, type BlobStore } from '../../store/blob-store'

/** The bundle's shape this API serves; a bundle of another schema waits for an app that reads it. */
export const DESIGN_SCHEMA = 1

interface Packet { state?: unknown }
interface Bundle { schema?: unknown; builtAt?: unknown; games?: { packets?: Packet[] }[]; shared?: Packet[] }

export class DesignReader {
  constructor(private readonly store: BlobStore) {}

  async bundle(): Promise<Bundle> {
    const blob = await this.store.read('bundle.json')
    if (!blob) throw new NotFoundException({ error: 'Uma Design has not been synced yet' })
    const bundle = JSON.parse(new TextDecoder().decode(blob.bytes)) as Bundle
    if (bundle.schema !== DESIGN_SCHEMA) throw new InternalServerErrorException({ error: `The design bundle is schema ${String(bundle.schema)}; this app reads ${DESIGN_SCHEMA}` })
    return bundle
  }

  /** The tile's numbers: the milestone's packets done across the games and the shared packages, and when it was built. */
  async summary(): Promise<{ label: string; value: string }[]> {
    const bundle = await this.bundle().catch(() => null)
    if (!bundle) return [{ label: 'design', value: 'not synced' }]
    const all = [...(bundle.games ?? []).flatMap((g) => g.packets ?? []), ...(bundle.shared ?? [])]
    const done = all.filter((p) => p.state === 'closed').length
    return [{ label: 'packets done', value: `${done} of ${all.length}` },
      ...(typeof bundle.builtAt === 'string' ? [{ label: 'built', value: bundle.builtAt.slice(0, 10) }] : [])]
  }
}

export const designBlobs = (): BlobStore => blobStore({
  bucket: process.env.CONTENT_BUCKET, prefix: 'design/',
  dir: resolve(process.cwd(), process.env.DESIGN_DIR ?? '../../content/design'),
})

const DESIGN = Symbol('design-reader')

@Controller('design')
export class DesignController {
  constructor(@Inject(DESIGN) private readonly design: DesignReader) {}

  /** The whole bundle: the pillars side by side, the packets and the reference shelf. */
  @Get('bundle')
  @Header('Cache-Control', 'private, no-store')
  bundle() { return this.design.bundle() }

  /** A few numbers for the tile. */
  @Get('summary')
  @Header('Cache-Control', 'private, no-cache')
  summary() { return this.design.summary() }
}

@Module({
  controllers: [DesignController],
  providers: [{ provide: DESIGN, useFactory: () => new DesignReader(designBlobs()) }],
})
export class DesignModule {}
