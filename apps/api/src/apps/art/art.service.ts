// The album's names (CA1, P135): published art names a character, and master data says who she is.
import { createReleaseClient, ReleaseSourceError, type CharacterArtIdentity } from '@luismlorenzana/uma-data'
import type { FileSource } from '@luismlorenzana/uma-server/content'

/** Normalize spacing and punctuation when matching a character by name. */
const nameKey = (name: string): string => name.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '')

interface Loaded { names: Map<string, number>; outfits: number }

export class ArtService {
  private loaded: Promise<Loaded> | undefined
  /** `release`: the master data release. */
  constructor(private readonly release: FileSource) {}

  private load(): Promise<Loaded> {
    this.loaded ??= (async () => {
      const client = createReleaseClient({ source: { read: async (p) => { const b = await this.release.read(p); if (!b) throw new ReleaseSourceError(p, 404, `Release file ${p} not found`); return b } } })
      const manifest = await client.manifest()
      const [characters, outfits] = await Promise.all([client.set(manifest, 'characters'), client.set(manifest, 'outfits')])
      const names = new Map<string, number>()
      for (const c of characters) for (const name of [c.name.global, c.name.en, c.name.ja]) { const key = name ? nameKey(name) : ''; if (key && !names.has(key)) names.set(key, c.id as number) }
      return { names, outfits: outfits.length }
    })()
    this.loaded.catch(() => { this.loaded = undefined })
    return this.loaded
  }

  /** How many outfits the release holds. */
  async outfitCount(): Promise<number> { return (await this.load()).outfits }

  /** A published art name's master data character, or null. */
  async artIdentityByName(): Promise<(name: string) => CharacterArtIdentity | null> {
    const { names } = await this.load()
    return (name) => { const characterId = names.get(nameKey(name)); return characterId === undefined ? null : { characterId } }
  }
}
