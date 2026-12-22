import { BadRequestException, Body, ConflictException, Controller, Get, Header, Inject, Module, Put, UseGuards, type DynamicModule } from '@nestjs/common'
import { AuthGuard } from '../auth/auth.guard.js'
import { CurrentUid } from '../auth/current-uid.js'
import { PrivatePackModule } from '../content/modules.js'
import { DirectoryFileSource, fileSource, type FileSource } from '../content/sources.js'
import { FirestoreNextSaves, LocalNextSaves, readUpload, type CloudSave, type Documents, type NextGame, type NextSaves } from './saves.js'

export interface NextOptions {
  readonly game: NextGame
  /** Where the content packs are: a private bucket, under `next/`, or a local folder. */
  readonly content: { readonly bucket?: string | undefined; readonly dir?: string | undefined; readonly source?: FileSource }
  /** Where saves go: the game's own Firestore database, or a local file. */
  readonly saves: { readonly database?: string | undefined; readonly file?: string | undefined; readonly store?: NextSaves }
}

/** The two layers' pointers, their manifests and the files those name. Everything but the pointers is named by its hash. */
export const NEXT_ALLOW = ['stand-in.json', 'authored.json', /packs\/[a-z0-9]+(?:[.-][a-z0-9]+)*\.[a-f0-9]{64}\.json/,
  /files\/[a-z0-9]+(?:[._-][a-z0-9]+)*\.[a-f0-9]{64}\.(?:json|webp|png|avif|svg|mp3|ogg)/]

const under = (prefix: string, source: FileSource): FileSource => ({ read: (path) => source.read(prefix + path) })

function savesOf({ database, file, store }: NextOptions['saves']): NextSaves {
  if (store) return store
  if (database) return new FirestoreNextSaves(async () => {
    const [{ getApps, initializeApp }, { getFirestore }] = await Promise.all([import('firebase-admin/app'), import('firebase-admin/firestore')])
    return getFirestore(getApps()[0] ?? initializeApp(), database) as unknown as Documents
  })
  if (file) return new LocalNextSaves(file)
  throw new Error('The next edition needs a Firestore database or a local save file')
}

/** The new edition's routes: `/api/next/save` and `/api/next/content/…`, signed in, the same in all three games. */
@Module({})
export class NextModule {
  static forRoot(options: NextOptions): DynamicModule {
    const SAVES = Symbol('uma-server:next-saves')

    @UseGuards(AuthGuard)
    @Controller('next/save')
    class NextSaveController {
      constructor(@Inject(SAVES) private readonly saves: NextSaves) {}

      @Get()
      @Header('Cache-Control', 'no-store')
      load(@CurrentUid() uid: string): Promise<CloudSave> { return this.saves.load(uid) }

      @Put()
      @Header('Cache-Control', 'no-store')
      async put(@CurrentUid() uid: string, @Body() body: unknown): Promise<CloudSave> {
        const next = readUpload(body, uid, options.game)
        if (!next) throw new BadRequestException('This is not a save this game can keep.')
        const stored = await this.saves.put(uid, next)
        if (!stored) throw new ConflictException('The save has moved on.')
        return stored
      }
    }

    const { bucket, dir, source } = options.content
    return {
      module: NextModule,
      imports: [PrivatePackModule.forRoot({ route: 'next/content', allow: NEXT_ALLOW,
        source: source ?? (bucket ? under('next/', fileSource({ bucket }, (d) => new DirectoryFileSource(d))) : fileSource({ dir }, (d) => new DirectoryFileSource(d))) })],
      controllers: [NextSaveController],
      providers: [{ provide: SAVES, useFactory: () => savesOf(options.saves) }],
    }
  }
}
