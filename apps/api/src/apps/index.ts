import type { Type } from '@nestjs/common'
import { CanonModule } from './canon/canon.module'
import { CharacterArtModule } from './character-art/character-art.module'
import { DesignModule } from './design/design.module'
import { ArtModule } from './art/art.module'
import { LookModule } from './look/look.module'
import { PrismModule } from './prism/prism.module'
import { StoryModule } from './story/story.module'
import { StorageModule } from './storage/storage.module'

// The sub-apps' API modules: each serves /api/<id>/… from its own folder, src/apps/<id>/, and imports nothing from
// another sub-app's folder (checked by scripts/check-sub-apps.test.mjs).
export const SUB_APP_MODULES: Type[] = [ArtModule, CharacterArtModule, StoryModule, LookModule, StorageModule, CanonModule, DesignModule, PrismModule]
