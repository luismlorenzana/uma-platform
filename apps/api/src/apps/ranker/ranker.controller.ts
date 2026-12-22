// The Ranker's routes (RK1), under /api/ranker, behind the owner guard like every route.
import { BadRequestException, Body, ConflictException, Controller, Get, HttpCode, Inject, NotFoundException, Param, Post, Put } from '@nestjs/common'
import { boardsWithCanon, FRANCHISE_RANKINGS, franchiseAssignments, inBatch, rankedIdentities } from '@uma-platform/tiers'
import { CatalogService } from './catalog.service'
import { RankerConflict, RankerInvalid, RankerStore } from './ranker.store'

export const RANKER_STORE = Symbol('ranker-store')
export const RANKER_CATALOG = Symbol('ranker-catalog')

async function guarded<T>(work: () => Promise<T>): Promise<T> {
  try { return await work() } catch (error) {
    if (error instanceof RankerConflict) throw new ConflictException({ error: error.message, current: error.current })
    if (error instanceof RankerInvalid) throw new BadRequestException({ error: error.message })
    throw error
  }
}

@Controller('ranker')
export class RankerController {
  constructor(@Inject(RANKER_STORE) private readonly store: RankerStore, @Inject(RANKER_CATALOG) private readonly catalogs: CatalogService) {}

  /** Everything the pages draw: the catalog, the sisters' profiles and the five boards. */
  @Get()
  async all() {
    const [loaded, { profiles }, { canon }] = await Promise.all([this.catalogs.get(), this.store.profiles(), this.store.canon()])
    return { release: loaded.catalog.release, builtAt: loaded.builtAt, catalog: loaded.catalog, profiles, canon, imports: loaded.imports }
  }

  /** A few numbers for the home tile (AP4). */
  @Get('summary')
  async summary() {
    const [loaded, raw, { profiles }, { canon }] = await Promise.all([this.catalogs.get(), this.store.boards(), this.store.profiles(), this.store.canon()])
    const umas = rankedIdentities(loaded.catalog, boardsWithCanon(raw, canon), profiles).filter(inBatch).length
    return [
      { label: 'characters on the five boards', value: String(canon ? franchiseAssignments(canon.state).size : 0) },
      { label: 'Umas in the art batches', value: String(umas) },
      { label: 'boards', value: String(FRANCHISE_RANKINGS.length) },
    ]
  }

  @Get('plan')
  async plan() {
    return this.store.writePlan((await this.catalogs.get()).catalog)
  }

  @Get('parties/cyberpunk')
  async cyberpunkParties() {
    return (await this.store.cyberpunkParties()).cast
  }

  @Put('parties/cyberpunk')
  async saveCyberpunkParties(@Body() body: unknown) {
    return guarded(async () => this.store.saveCyberpunkParties(body, (await this.catalogs.get()).catalog))
  }

  @Get('enemy-authoring')
  async enemyAuthoring() {
    const data = await this.store.enemyAuthoringData((await this.catalogs.get()).catalog)
    if (!data) throw new NotFoundException({ error: 'The shared enemy roster has not been installed.' })
    return data
  }

  @Put('enemy-authoring')
  async saveEnemyAuthoring(@Body() body: unknown) {
    return guarded(async () => this.store.saveEnemyAuthoring(body, (await this.catalogs.get()).catalog))
  }

  @Put('canon')
  async saveCanon(@Body() body: unknown) {
    return guarded(async () => {
      const { catalog } = await this.catalogs.get()
      const saved = await this.store.saveCanon(body, catalog)
      await this.store.writePlan(catalog)
      return saved
    })
  }

  @Put('profiles')
  async saveProfiles(@Body() body: unknown) {
    return guarded(async () => {
      const { catalog } = await this.catalogs.get()
      const saved = await this.store.saveProfiles(body, catalog)
      await this.store.writePlan(catalog)
      return saved
    })
  }

  /** Rebuilds the catalog after `pnpm ranker:push` uploads new imports or the release moves. */
  @Post('reload')
  @HttpCode(200)
  async reload() {
    const loaded = await this.catalogs.reload()
    return { release: loaded.catalog.release, builtAt: loaded.builtAt, umas: loaded.catalog.umas.length, enemies: loaded.catalog.enemies.length }
  }
}
