// The record the three games share, under /api/prism, behind the owner guard like every route: one file for each account, `record/<uid>.json`
// in the app's bucket. A game reads it whole and reports its own two sides. The rules are uma-engine's (`record.ts`): a side only
// fills up, so a report that raced another is laid over the newer file and nothing is ever lost.
import { resolve } from 'node:path'
import { BadRequestException, Body, ConflictException, Controller, Get, Header, Inject, Module, Param, Put } from '@nestjs/common'
import { fillSides, isGame, readRecord, readSides, type SharedRecord } from '@luismlorenzana/uma-engine'
import { CurrentUid } from '@luismlorenzana/uma-server/auth'
import { ABSENT, blobStore, type BlobStore } from '../../store/blob-store'

/** Three games on a few devices can't race more often than this. */
const TRIES = 5

export class RecordKeeper {
  constructor(private readonly store: BlobStore, private readonly now: () => Date = () => new Date()) {}
  private file(uid: string): string {
    if (!/^[A-Za-z0-9][\w-]{0,127}$/.test(uid)) throw new BadRequestException({ error: 'This account can’t name a record' })
    return `${uid}.json`
  }
  private async read(uid: string) {
    const blob = await this.store.read(this.file(uid))
    return { record: readRecord(blob && JSON.parse(new TextDecoder().decode(blob.bytes))), generation: blob?.generation ?? ABSENT }
  }
  async load(uid: string): Promise<SharedRecord> { return (await this.read(uid)).record }
  async report(uid: string, game: string, body: unknown): Promise<SharedRecord> {
    const said = readSides(body)
    if (!isGame(game) || !said) throw new BadRequestException({ error: 'A game reports its own two sides, from 0 to 1' })
    for (let i = 0; i < TRIES; i++) {
      const { record, generation } = await this.read(uid), next = fillSides(record, game, said, this.now().toISOString())
      if (next === record || await this.store.write(this.file(uid), new TextEncoder().encode(`${JSON.stringify(next, null, 1)}\n`), generation) !== null) return next
    }
    throw new ConflictException({ error: 'The record kept changing. Try again.' })
  }
}

const KEEPER = Symbol('record-keeper')
@Controller('prism')
export class PrismController {
  constructor(@Inject(KEEPER) private readonly keeper: RecordKeeper) {}
  @Get()
  @Header('Cache-Control', 'no-store')
  load(@CurrentUid() uid: string): Promise<SharedRecord> { return this.keeper.load(uid) }
  @Put(':game')
  @Header('Cache-Control', 'no-store')
  report(@CurrentUid() uid: string, @Param('game') game: string, @Body() body: unknown): Promise<SharedRecord> { return this.keeper.report(uid, game, body) }
}

@Module({
  controllers: [PrismController],
  providers: [{ provide: KEEPER, useFactory: () => new RecordKeeper(blobStore({ bucket: process.env.CONTENT_BUCKET, prefix: 'record/', allowUppercasePaths: true, dir: resolve(process.cwd(), process.env.RECORD_DIR ?? '../../content/record') })) }],
})
export class PrismModule {}
