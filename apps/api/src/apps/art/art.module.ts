// Character Art: published universe images and portrait recipes.
import { resolve } from 'node:path'
import { DirectoryReleaseSource, fileSource, PrivatePackModule, type FileSource } from '@luismlorenzana/uma-server/content'
import { Controller, Get, Header, Inject, Module, NotFoundException, Param, Query } from '@nestjs/common'
import { CatalogCache } from '../../store/catalog-cache'
import { publishedArtMedia } from '../../store/art-media'
import { blobStore, type BlobStore } from '../../store/blob-store'
import { ArtService } from './art.service'
import { PORTRAIT_PACK_ALLOW, portraitRecipe, PROFILE_PACK_ALLOW, UNIVERSE_PACK_ALLOW, universes, type Universe } from './art.universes'

export const ART_PACK_ALLOW = [UNIVERSE_PACK_ALLOW, PORTRAIT_PACK_ALLOW, PROFILE_PACK_ALLOW]

const cwd = process.cwd()
const release = (): FileSource => fileSource({ bucket: process.env.MASTER_BUCKET, dir: resolve(cwd, process.env.MASTER_DIR ?? '../../content/release') }, (dir) => new DirectoryReleaseSource(dir))
/** What `pnpm art:push` publishes: `art/…` in the app's bucket, or its local copy in dev (`content/published/art`). */
const published = (): BlobStore => blobStore({ bucket: process.env.CONTENT_BUCKET, prefix: 'art/', dir: resolve(cwd, process.env.ART_DIR ?? '../../../uma-art-authoring/content/published/art') })
/** The gallery serves published universe files from its own store. */
function pack(): FileSource {
  const own = published()
  return publishedArtMedia('art', { read: async (path) => (await own.read(path))?.bytes ?? null })
}
const ART = Symbol('art-service'), PUBLISHED = Symbol('art-published')

@Controller('art')
class ArtController {
  private readonly catalog = new CatalogCache<Universe[]>()
  constructor(
    @Inject(ART) private readonly art: ArtService,
    @Inject(PUBLISHED) private readonly published: BlobStore,
  ) {}

  /** The published universe looks, universe by universe, each tied to her character by name (CA4). */
  @Get('universes')
  @Header('Cache-Control', 'private, no-cache')
  universes(@Query('refresh') refresh?: string) {
    return this.catalog.get(async () => universes(this.published, await this.art.artIdentityByName()), refresh === '1')
  }

  /** A universe's dialogue portraits for a game to compose (CA5): every crop and face at its pack path, and every state. */
  @Get('portraits/:universe')
  async portraits(@Param('universe') universe: string) {
    const recipe = await portraitRecipe(this.published, universe, await this.art.artIdentityByName())
    if (!recipe) throw new NotFoundException(`No published dialogue portraits for ${universe}`)
    return recipe
  }

  @Get('summary')
  @Header('Cache-Control', 'private, no-cache')
  async summary() {
    const [outfits, worlds] = await Promise.all([this.art.outfitCount(), this.universes().catch(() => [])])
    return [
      { label: 'outfits', value: String(outfits) },
      { label: 'universe looks', value: String(worlds.reduce((n, u) => n + u.looks.length, 0)) },
    ]
  }
}

@Module({
  imports: [PrivatePackModule.forRoot({ route: 'art/content', source: pack(), allow: ART_PACK_ALLOW })],
  controllers: [ArtController],
  providers: [
    { provide: ART, useFactory: () => new ArtService(release()) },
    { provide: PUBLISHED, useFactory: published },
  ],
})
export class ArtModule {}
