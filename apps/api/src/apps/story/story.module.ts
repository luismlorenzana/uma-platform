// Uma Story's API (US1, P141), under /api/story, behind the owner guard like every route: the home's numbers, the cast
// by group, each book's drafts and check report, one draft's text, and the owner's verdicts (its only write).
// A book is `story/<book>/` in the app's bucket; run locally it is the writer's own drafts folder, read in place (AP61):
// STORY_CAST_DIR selects the local cast reader. Game books use their canon readers.
import { resolve } from 'node:path'
import { BadRequestException, Body, ConflictException, Controller, Get, GoneException, Inject, Module, NotFoundException, Param, Put, Query } from '@nestjs/common'
import { blobStore, type BlobStore } from '../../store/blob-store'
import { rosterFeed } from '../../store/roster-feed'
import { BOOKS, isBook, StoryInvalid, type Book } from './story.model'
import { StoryConflict, StoryMissing, StoryStore } from './story.store'

const cwd = process.cwd()
const retiredBook = (book: 'farm' | 'quest') => new GoneException({
  error: book === 'farm' ? 'Use the Lanternwell canon reader.' : 'Use the Quest canon reader in the Story Sandbox.',
})
const retiredBlobs = (book: 'farm' | 'quest'): BlobStore => ({
  read: async () => null,
  list: async () => [],
  write: async () => { throw retiredBook(book) },
})
export const storyBlobs = (book: Book): BlobStore => book !== 'cast' ? retiredBlobs(book) :
  blobStore({ bucket: process.env.CONTENT_BUCKET, prefix: 'story/cast/', dir: resolve(cwd, process.env.STORY_CAST_DIR ?? '../../../uma-story-authoring/content/cast') })

const STORY = Symbol('story-store')

async function guarded<T>(work: () => Promise<T>): Promise<T> {
  try { return await work() } catch (error) {
    if (error instanceof StoryInvalid) throw new BadRequestException({ error: error.message })
    if (error instanceof StoryMissing) throw new NotFoundException({ error: error.message })
    if (error instanceof StoryConflict) throw new ConflictException({ error: error.message })
    throw error
  }
}
const bookOf = (value: string): Book => {
  if (!isBook(value)) throw new NotFoundException({ error: 'No such book' })
  if (value === 'farm' || value === 'quest') throw retiredBook(value)
  return value
}

@Controller('story')
export class StoryController {
  constructor(@Inject(STORY) private readonly store: StoryStore) {}

  /** The home: each book's numbers. */
  @Get()
  async home() {
    const [books, cast] = await Promise.all([this.store.summaries(), this.store.castSize()])
    return { cast, books: books.filter(b => b.book === 'cast') }
  }

  /** A few numbers for the tile (AP4). */
  @Get('summary')
  async summary() {
    const cast = await this.store.castSize()
    return [{ label: 'Heroines in the cast', value: cast === null ? '—' : String(cast) }]
  }

  /** The 200 Heroines by canon group and tier. */
  @Get('cast')
  cast() { return guarded(() => this.store.cast()) }

  @Get(':book/index')
  index(@Param('book') book: string) { const b = bookOf(book); return guarded(() => this.store.view(b)) }

  /** One draft's text: `?path=bundles/9000001.json`. */
  @Get(':book/file')
  file(@Param('book') book: string, @Query('path') path: unknown) {
    const b = bookOf(book)
    return guarded(() => this.store.file(b, typeof path === 'string' ? path : ''))
  }

  /** One item's verdict: `{ item, status, note }`. Answers with every verdict of the book. */
  @Put(':book/reviews')
  saveVerdict(@Param('book') book: string, @Body() body: unknown) { const b = bookOf(book); return guarded(() => this.store.saveVerdict(b, body)) }
}

@Module({
  controllers: [StoryController],
  providers: [{ provide: STORY, useFactory: () => new StoryStore(Object.fromEntries(BOOKS.map((b) => [b, storyBlobs(b)])) as Record<Book, BlobStore>, rosterFeed()) }],
})
export class StoryModule {}
