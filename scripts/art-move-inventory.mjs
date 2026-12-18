export const SOURCE_INDEXES = {
  ranker: 'ranker/plan.json',
  'farm-looks': 'art/universes/farm-life/index.json',
  'farm-expressions': 'art/universes/farm-life/portraits/index.json',
  'farm-profiles': 'art/universes/farm-life/profiles/index.json',
  'cyberpunk-looks': 'art/universes/cyberpunk/index.json',
  'cyberpunk-expressions': 'art/universes/cyberpunk/portraits/index.json',
  'cyberpunk-legacy-enemies': 'enemy-art/cyberpunk/index.json',
  'cyberpunk-scene-splashes': 'art/universes/cyberpunk/scene-splashes/index.json',
  'quest-legacy-looks': 'art/universes/high-fantasy/index.json',
}

const legacyPath = /^(?:art\/universes\/(?:farm-life|cyberpunk)\/(?:images|profiles|portraits\/(?:bases|faces))|enemy-art\/cyberpunk\/images)\/[a-z0-9][a-z0-9-]*\.[a-f0-9]{16}\.(?:png|webp)$/
const scenePath = /^art\/universes\/cyberpunk\/scene-splashes\/images\/[a-f0-9]{64}\.png$/
const canonicalPath = /^character-art\/(uma-farm|uma-cyberpunk)\/(uma|human|elf|devil|angel)\/(base-art|expressions|splash-art|sprites|duos|weapons|pajama-outfits|wedding-anniversary-outfits|pajama-splash|wedding-anniversary-splash)\/images\/(?:[a-z0-9][a-z0-9-]*\.[a-f0-9]{16}\.(?:png|webp)|[a-f0-9]{64}\.png)$/

export function assertMoveInventory(moves) {
  if (!Array.isArray(moves) || !moves.length) throw new Error('The art inventory has no move candidates')
  const sources = new Set(), targets = new Set()
  for (const move of moves) {
    const world = move.from.startsWith('art/universes/farm-life/') ? 'uma-farm' : 'uma-cyberpunk'
    const leaf = move.from.split('/').at(-1)
    const target = canonicalPath.exec(move.to)
    const validFile = scenePath.test(move.from) ? target?.[3] === 'splash-art' && leaf === move.sha256 + '.png'
      : legacyPath.test(move.from) && leaf.split('.')[1] === move.sha256.slice(0, 16)
    if (!validFile || target?.[1] !== world || move.to.split('/').at(-1) !== leaf || !/^[a-f0-9]{64}$/.test(move.sha256) ||
        !Number.isSafeInteger(move.bytes) || move.bytes < 1 || sources.has(move.from) || targets.has(move.to)) {
      throw new Error('Invalid or repeated object in the migration inventory')
    }
    sources.add(move.from)
    targets.add(move.to)
  }
}
