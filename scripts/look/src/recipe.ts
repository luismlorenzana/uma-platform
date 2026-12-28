// A build recipe chooses source pieces. The measured format-v2 manifest is an output.
export interface KitRecipe {
  version: 1
  id: string
  pieces: Partial<Record<'village' | 'nature', string[]>>
}

/** Only the two vetted CC0 sources. Piece names are single basenames, never paths. */
export function parseKitRecipe(input: unknown): KitRecipe & { packId: string } {
  const spec = input as KitRecipe
  if (!spec || spec.version !== 1 || typeof spec.id !== 'string' || spec.id.length > 32 || !/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(spec.id) ||
    !spec.pieces || typeof spec.pieces !== 'object' || Array.isArray(spec.pieces)) throw new Error('Expected a v1 Look kit recipe')
  const seen = new Set<string>()
  for (const [source, pieces] of Object.entries(spec.pieces)) {
    if (!['village', 'nature'].includes(source) || !Array.isArray(pieces)) throw new Error('Unknown kit source or missing piece list')
    for (const piece of pieces) {
      if (typeof piece !== 'string' || !/^[A-Za-z][A-Za-z0-9_]{0,95}$/.test(piece) || seen.has(piece)) throw new Error('Invalid or duplicate kit piece')
      seen.add(piece)
    }
  }
  if (!seen.size || seen.size > 4096) throw new Error('Expected 1–4096 pieces')
  // Recipe filenames use a short name. Format v2 requires the full prefix.
  return { ...spec, packId: spec.id.startsWith('kit-pack-') ? spec.id : 'kit-pack-' + spec.id }
}
