// The Ranker's routes (RK1), under /api/ranker, behind the owner guard like every route.
import { BadRequestException, Body, ConflictException, Controller, Get, HttpCode, Inject, NotFoundException, Param, Post, Put } from '@nestjs/common'
import { boardOf, boardsWithCanon, BOARDS, inBatch, inCast, isCastGame, isEnemyGame, isEnemyRankGame, pools, rankedIdentities, type BoardId } from '@uma-platform/tiers'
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

  /** Everything the pages draw: the catalog, every board, the profiles, each game's enemy casting, the imports. */
  @Get()
  async all() {
    const [loaded, states, profiles, casts, quest, canon] = await Promise.all([
      this.catalogs.get(), this.store.boards(), this.store.profiles(), this.store.casts(), this.store.quest(), this.store.canon(),
    ])
    return { release: loaded.catalog.release, builtAt: loaded.builtAt, catalog: loaded.catalog, states, profiles: profiles.profiles, casts,
      quest: quest.cast, canon: canon.canon, imports: loaded.imports,
      ...(!canon.canon && { partyCanon: await this.store.partyCanon() }) }
  }

  /** A few numbers for the home tile (AP4). */
  @Get('summary')
  async summary() {
    const [loaded, raw, { profiles }, { canon }] = await Promise.all([this.catalogs.get(), this.store.boards(), this.store.profiles(), this.store.canon()])
    const states = boardsWithCanon(raw, canon)
    const all = pools(loaded.catalog, states, profiles), tiers = new Map(states.umas.entries.map((e) => [e.id, e.tier]))
    const batched = all.umas.filter((m) => inCast('umas', tiers.get(m.id))).length
    const umas = rankedIdentities(loaded.catalog, states, profiles).filter(inBatch).length
    return [
      { label: 'Umas in the 10 batches', value: String(umas) },
      { label: `of ${all.umas.length} outfits in a batch`, value: String(batched) },
      { label: 'boards', value: String(BOARDS.length) },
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

  @Put('enemy-authoring/:game')
  async saveEnemyAuthoring(@Param('game') game: string, @Body() body: unknown) {
    if (!isEnemyGame(game)) throw new NotFoundException({ error: 'No such enemy authoring game.' })
    return guarded(async () => this.store.saveEnemyAuthoring(game, body, (await this.catalogs.get()).catalog))
  }

  @Get('enemy-ranks/:game')
  async enemyRanks(@Param('game') game: string) {
    if (!isEnemyRankGame(game)) throw new NotFoundException({ error: 'No such enemy ranking board' })
    return this.store.enemyRankData(game, (await this.catalogs.get()).catalog)
  }

  @Put('enemy-ranks/:game')
  async saveEnemyRanks(@Param('game') game: string, @Body() body: unknown) {
    if (!isEnemyRankGame(game)) throw new NotFoundException({ error: 'No such enemy ranking board' })
    return guarded(async () => {
      const { catalog } = await this.catalogs.get()
      const saved = await this.store.saveEnemyRanks(game, body, catalog)
      await this.store.writePlan(catalog)
      return saved
    })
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

  @Put('boards/:board')
  async saveBoard(@Param('board') board: string, @Body() body: unknown) {
    if (!boardOf(board)) throw new NotFoundException({ error: 'No such board' })
    return guarded(async () => {
      const { catalog } = await this.catalogs.get()
      const saved = await this.store.saveBoard(board as BoardId, body, catalog)
      await this.store.writePlan(catalog)
      return saved
    })
  }

  /** A game's enemy casting (P193): Uma Cyberpunk's Bosses and Sub-bosses, Uma by Uma. */
  @Put('casts/:game')
  async saveCast(@Param('game') game: string, @Body() body: unknown) {
    if (game === 'quest') return guarded(async () => {
      const { catalog } = await this.catalogs.get()
      const saved = await this.store.saveQuest(body, catalog)
      await this.store.writePlan(catalog)
      return saved
    })
    if (!isCastGame(game)) throw new NotFoundException({ error: 'No such game' })
    return guarded(async () => {
      const { catalog } = await this.catalogs.get()
      const saved = await this.store.saveCast(game, body, catalog)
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
