// Writes the `dialogue-portraits` family into the local release (`pnpm portraits:pack`, uma-farm F75, P170;
// docs/sprites/dialogue-portraits.md): per character her bases and faces (lossless WebP), each base's profile picture
// (lossy WebP, P180) and one manifest naming them,
// by character id. The art index gains a `dialoguePortraits` map; every other file and index entry is kept as it is.
// Deterministic: the same pictures write the same bytes.

import { characterArtKey, parseDialoguePortraits, type DialoguePortraits, type ReleaseManifest } from '@luismlorenzana/uma-data'
import { writeCharacterFamilyRelease, type PutPicture } from './character-family-release'

export const DIALOGUE_PORTRAITS_DIR = 'art/dialogue-portraits'

export interface PackedPortraitImage { bytes: Uint8Array; width: number; height: number }
/** A character's portraits with their pictures still as bytes: their release paths depend on them. */
export interface PackedDialoguePortraits {
  characterId: number
  outfitId?: number
  revision: number
  approvedOn: string
  base: { width: number; height: number }
  faceSize: { width: number; height: number }
  bases: Record<string, PackedPortraitImage & { face: { left: number; top: number }; profile?: PackedPortraitImage & { crop: { left: number; top: number; size: number } } }>
  faces: Record<string, PackedPortraitImage>
}

export async function writeDialoguePortraitRelease(releaseDir: string, characters: readonly PackedDialoguePortraits[], now?: Date): Promise<ReleaseManifest> {
  return writeCharacterFamilyRelease(releaseDir, { dir: DIALOGUE_PORTRAITS_DIR, key: 'dialoguePortraits', parse: parseDialoguePortraits }, characters.map((packed) => ({
    characterId: packed.characterId,
    outfitId: packed.outfitId,
    build: async (put: PutPicture) => {
      const stem = characterArtKey(packed.characterId, packed.outfitId).replace(':', '-')
      const write = async (stem: string, img: PackedPortraitImage) => {
        const file = await put(stem, img.bytes)
        return { path: file.path, width: img.width, height: img.height, bytes: file.bytes, sha256: file.sha256 }
      }
      const out: DialoguePortraits = { characterId: packed.characterId, revision: packed.revision, approvedOn: packed.approvedOn, base: packed.base, faceSize: packed.faceSize, bases: {}, faces: {} }
      if (packed.outfitId !== undefined) out.outfitId = packed.outfitId
      for (const name of Object.keys(packed.bases).sort()) {
        const b = packed.bases[name]!
        out.bases[name] = { ...(await write(`${stem}-base-${name}`, b)), face: b.face }
        if (b.profile) out.bases[name]!.profile = { ...(await write(`${stem}-profile-${name}`, b.profile)), crop: b.profile.crop }
      }
      const faceFiles = new Map<PackedPortraitImage, DialoguePortraits['faces'][string]>()
      for (const name of Object.keys(packed.faces).sort()) {
        const face = packed.faces[name]!
        const file = faceFiles.get(face) ?? await write(`${stem}-face-${name}`, face)
        faceFiles.set(face, file)
        out.faces[name] = file
      }
      return out
    },
  })), now)
}
