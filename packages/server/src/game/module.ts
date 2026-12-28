// A game's whole API, the same in all three: sign-in, the save, the released content and a health check. A game changes
// nothing here but its name, which is a setting.
import { BadRequestException, Body, ConflictException, Controller, Get, Header, Inject, Module, Put, UseGuards, type DynamicModule } from '@nestjs/common'
import { AuthGuard } from '../auth/auth.guard.js'
import { AuthModule } from '../auth/auth.module.js'
import { CurrentUid } from '../auth/current-uid.js'
import type { VerifyIdToken } from '../auth/options.js'
import { Public } from '../auth/public.js'
import { PrivatePackModule } from '../content/modules.js'
import { BucketFileSource, DirectoryFileSource, type FileSource } from '../content/sources.js'
import { BucketSaves, FolderSaves, readUpload, type CloudSave, type Saves } from './saves.js'
import type { GameApiSettings } from './settings.js'

/**
 * What `/api/content/…` serves: each layer's pointer, which is asked for every time, and the manifests, parts and pictures
 * it leads to, which are named by their hash and kept for good. Anything else in the bucket is a 404.
 */
export const RELEASED = ['stand-in.json', 'authored.json', /packs\/[a-z0-9]+(?:[.-][a-z0-9]+)*\.[a-f0-9]{64}\.json/,
  /files\/[a-z0-9]+(?:[._-][a-z0-9]+)*\.[a-f0-9]{64}\.(?:json|webp|png|avif|svg|mp3|ogg)/]

/** Stand-ins for the cloud, for tests. */
export interface GameApiParts { readonly saves?: Saves; readonly content?: FileSource; readonly verifyIdToken?: VerifyIdToken }

const contentOf = (content: GameApiSettings['content']): FileSource => {
  if ('dir' in content) return new DirectoryFileSource(content.dir)
  const bucket = new BucketFileSource(content.bucket)
  return { read: (path) => bucket.read(`release/${content.channel}/${path}`) }
}

@Module({})
export class GameApiModule {
  static forRoot(settings: GameApiSettings, parts: GameApiParts = {}): DynamicModule {
    const SAVES = Symbol('uma-server:saves')

    @UseGuards(AuthGuard)
    @Controller('save')
    class SaveController {
      constructor(@Inject(SAVES) private readonly saves: Saves) {}

      @Get()
      @Header('Cache-Control', 'no-store')
      load(@CurrentUid() uid: string): Promise<CloudSave> { return this.saves.load(uid) }

      @Put()
      @Header('Cache-Control', 'no-store')
      async put(@CurrentUid() uid: string, @Body() body: unknown): Promise<CloudSave> {
        const next = readUpload(body, uid, settings.game)
        if (!next) throw new BadRequestException('This is not a save this game can keep.')
        const stored = await this.saves.put(uid, next)
        if (!stored) throw new ConflictException('The save has moved on.')
        return stored
      }
    }

    // Confirm the player without loading or changing a save.
    @UseGuards(AuthGuard)
    @Controller('access')
    class AccessController {
      @Get()
      @Header('Cache-Control', 'no-store')
      access(@CurrentUid() uid: string) { return { game: settings.game, uid } }
    }

    // Not /healthz: Cloud Run's front end keeps some paths that end in "z".
    @Controller('health')
    class HealthController {
      @Public()
      @Get()
      @Header('Cache-Control', 'no-store')
      health() { return { ok: true, game: settings.game, build: settings.build } }
    }

    return {
      module: GameApiModule,
      imports: [
        AuthModule.forRoot({ ...settings.auth, googleOnly: true, ...(parts.verifyIdToken && { verifyIdToken: parts.verifyIdToken }) }),
        PrivatePackModule.forRoot({ route: 'content', allow: RELEASED, source: parts.content ?? contentOf(settings.content) }),
      ],
      controllers: [HealthController, AccessController, SaveController],
      providers: [{ provide: SAVES, useFactory: () => parts.saves ?? ('bucket' in settings.saves ? new BucketSaves(settings.saves.bucket, settings.saves.channel) : new FolderSaves(settings.saves.dir)) }],
    }
  }
}
