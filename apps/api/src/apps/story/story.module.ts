// Uma Story's API, under /api/story, behind the owner guard like every route: the story's file list, one file at a
// time, and the owner's verdicts, its only write. The story is `uma-story/` in the app's bucket, sent from the owner's
// machine by tools/story-viewer/sync.mjs; the page's viewer is tools/story-viewer/app, served at /story-viewer/ and
// framed by /story. Run locally it reads a folder in the same layout (STORY_DIR), which `sync.mjs push --to <folder>`
// writes. The rules for a story file's path are tools/story-viewer/model.mjs's, repeated here and tested on the same cases.
import { resolve } from 'node:path'
import { BadRequestException, Body, ConflictException, Controller, Get, Header, Inject, Module, NotFoundException, Put, Query } from '@nestjs/common'
import { ABSENT, blobStore, type BlobStore } from '../../store/blob-store'

const SEGMENT = '[A-Za-z0-9][A-Za-z0-9._-]{0,119}'
const TEXT = '(md|json|mjs|ts|txt|log|env|road|lines)'
/** A story file: the home's README and verdicts, or a text file in a game's book, a game's golden story, the golden stories'
 * shared pages (golden/README.md), the lane's kit and packets, or the reports. The same rule as tools/story-viewer/model.mjs. */
export const STORY_FILE = new RegExp(`^(README\\.md|AUTHORING\\.md|AGENTS\\.md|CLAUDE\\.md|reviews\\.json|golden/${SEGMENT}\\.${TEXT}|(books|golden)/(farm|quest|cyberpunk)/(${SEGMENT}/){0,12}${SEGMENT}\\.${TEXT}|(kit|packets)/(${SEGMENT}/){0,4}${SEGMENT}\\.${TEXT}|reports/(${SEGMENT}/){0,4}${SEGMENT}\\.(${TEXT}|html))$`)
const PRIVATE = new Set(['owner-private', 'owner-only', 'private-variants', 'private-art-outbox', 'art-private', 'ranker-handoff', 'node_modules'])
export function isStoryFile(path: unknown): path is string {
  if (typeof path !== 'string' || path.length > 300 || !STORY_FILE.test(path)) return false
  const parts = path.split('/')
  return !parts.some((p) => PRIVATE.has(p) || p.startsWith('.')) && !parts.some((part) => part.includes('.private.'))
}

export const VERDICTS = ['liked', 'rework', 'question'] as const
export interface Verdict { status: (typeof VERDICTS)[number] | null; note: string; updatedAt: string }
export interface Reviews { schemaVersion: 1; items: Record<string, Verdict> }
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

export function parseReviews(text: string | null): Reviews {
  if (!text) return { schemaVersion: 1, items: {} }
  const value: unknown = JSON.parse(text)
  if (!isObject(value) || !isObject(value.items)) throw new Error('reviews.json is not a verdicts file')
  return { schemaVersion: 1, items: value.items as Record<string, Verdict> }
}
/** One verdict set or cleared: `{ item, status, note }`; status null with no note clears it. */
export function withVerdict(reviews: Reviews, input: unknown, now: string): Reviews {
  if (!isObject(input) || !isStoryFile(input.item) || input.item === 'reviews.json') throw new BadRequestException({ error: 'Not a story file' })
  const status = input.status ?? null
  if (status !== null && !(VERDICTS as readonly unknown[]).includes(status)) throw new BadRequestException({ error: 'Not a verdict' })
  const note = typeof input.note === 'string' ? input.note.slice(0, 4000) : ''
  const items = { ...reviews.items }
  if (status === null && !note.trim()) delete items[input.item]
  else items[input.item] = { status: status as Verdict['status'], note, updatedAt: now }
  return { schemaVersion: 1, items }
}

interface Manifest { books?: { game: string; files: number; heroines: unknown[] }[]; files?: unknown[]; published?: string }
const decode = (bytes: Uint8Array) => new TextDecoder().decode(bytes)

export class StoryReader {
  constructor(private readonly store: BlobStore, private readonly now: () => Date = () => new Date()) {}
  async manifest(): Promise<Manifest> {
    const blob = await this.store.read('manifest.json')
    if (!blob) throw new NotFoundException({ error: 'The story has not been published yet' })
    return JSON.parse(decode(blob.bytes)) as Manifest
  }
  async file(path: unknown): Promise<string> {
    if (!isStoryFile(path)) throw new BadRequestException({ error: 'Not a story file' })
    const blob = await this.store.read(path)
    if (!blob) throw new NotFoundException({ error: 'No such file' })
    return decode(blob.bytes)
  }
  async reviews(): Promise<Reviews> {
    const blob = await this.store.read('reviews.json')
    return parseReviews(blob ? decode(blob.bytes) : null)
  }
  /** Saves one verdict over the verdicts it read; a save that raced another is tried again once, on the newer file. */
  async saveVerdict(input: unknown): Promise<Reviews> {
    for (let attempt = 0; attempt < 2; attempt++) {
      const blob = await this.store.read('reviews.json')
      const next = withVerdict(parseReviews(blob ? decode(blob.bytes) : null), input, this.now().toISOString())
      const written = await this.store.write('reviews.json', new TextEncoder().encode(JSON.stringify(next, null, 2) + '\n'), blob?.generation ?? ABSENT)
      if (written !== null) return next
    }
    throw new ConflictException({ error: 'The verdicts changed while saving. Try again.' })
  }
  async summary(): Promise<{ label: string; value: string }[]> {
    const m = await this.manifest().catch(() => null)
    if (!m) return [{ label: 'story', value: 'not published' }]
    const books = m.books ?? []
    return [{ label: 'books', value: String(books.length) }, { label: 'files', value: books.reduce((n, b) => n + (b.files ?? 0), 0).toLocaleString('en-US') },
      ...(m.published ? [{ label: 'published', value: m.published.slice(0, 10) }] : [])]
  }
}

export const storyBlobs = (): BlobStore => blobStore({
  bucket: process.env.CONTENT_BUCKET, prefix: 'uma-story/', allowUppercasePaths: true,
  dir: resolve(process.cwd(), process.env.STORY_DIR ?? '../../content/story-published'),
})

const STORY = Symbol('story-reader')

@Controller('story')
export class StoryController {
  constructor(@Inject(STORY) private readonly story: StoryReader) {}

  /** The three books, their Heroines and every file with its title, as the viewer's manifest.json. */
  @Get('manifest')
  @Header('Cache-Control', 'private, no-store')
  manifest() { return this.story.manifest() }

  /** One file's text: `?path=books/farm/BOOK.json`. */
  @Get('file')
  @Header('Content-Type', 'text/plain; charset=utf-8')
  @Header('Cache-Control', 'private, no-store')
  file(@Query('path') path: unknown) { return this.story.file(path) }

  /** Every verdict. */
  @Get('reviews')
  @Header('Cache-Control', 'private, no-store')
  reviews() { return this.story.reviews() }

  /** One verdict: `{ item, status, note }`. Answers with every verdict. */
  @Put('reviews')
  @Header('Cache-Control', 'private, no-store')
  saveVerdict(@Body() body: unknown) { return this.story.saveVerdict(body) }

  /** A few numbers for the tile. */
  @Get('summary')
  @Header('Cache-Control', 'private, no-cache')
  summary() { return this.story.summary() }
}

@Module({
  controllers: [StoryController],
  providers: [{ provide: STORY, useFactory: () => new StoryReader(storyBlobs()) }],
})
export class StoryModule {}
