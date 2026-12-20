export const SOURCE_INDEXES = {
  ranker: 'ranker/plan.json',
  'farm-looks': 'art/universes/farm-life/index.json',
  'farm-expressions': 'art/universes/farm-life/portraits/index.json',
  'farm-profiles': 'art/universes/farm-life/profiles/index.json',
  'cyberpunk-looks': 'art/universes/cyberpunk/index.json',
  'cyberpunk-expressions': 'art/universes/cyberpunk/portraits/index.json',
  'cyberpunk-legacy-enemies': 'enemy-art/cyberpunk/index.json',
  'cyberpunk-scene-splashes': 'art/universes/cyberpunk/scene-splashes/index.json',
}

export const ART_RETIREMENTS = {
  'uma-farm': { universe: 'farm-life', path: 'art/universes/farm-life/derived-retirement.json' },
  'uma-cyberpunk': { universe: 'cyberpunk', path: 'art/universes/cyberpunk/derived-retirement.json' },
}

export function parseArtRetirements(bytes, world) {
  if (bytes === null) return { baseArt: new Set(), splashes: new Set(), enemyGalleryPaused: false }
  const registry = JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, ''))
  const digests = rows => Array.isArray(rows) && rows.every(digest => typeof digest === 'string' && /^[a-f0-9]{64}$/.test(digest))
  const baseArt = registry?.baseArt === undefined ? [] : registry.baseArt
  const splashes = registry?.splashes === undefined ? [] : registry.splashes
  if (registry?.schemaVersion !== 1 || registry.kind !== 'derived-art-retirement' ||
      registry.universe !== ART_RETIREMENTS[world].universe || !digests(baseArt) || !digests(splashes) ||
      registry.enemyGalleryPaused !== undefined && typeof registry.enemyGalleryPaused !== 'boolean') {
    throw new Error('Invalid normal art retirement registry for ' + world)
  }
  return { baseArt: new Set(baseArt), splashes: new Set(splashes), enemyGalleryPaused: registry.enemyGalleryPaused === true }
}

export function isRetiredArt(retired, category, sha256, source) {
  return retired.enemyGalleryPaused && source.startsWith('enemy-art/cyberpunk/') ||
    category === 'base-art' && retired.baseArt.has(sha256) ||
    (category === 'splash-art' || category === 'duos') && retired.splashes.has(sha256)
}

export function officialCharacterArtActors(ranker) {
  const boards = ranker.rankerCanon?.franchiseRankings
  if (!Array.isArray(boards) || !boards.length) throw new Error('The official Ranker placements are missing')
  return new Set(boards.flatMap(board => board.tiers
    .filter(tier => /^T[1-4]$/.test(tier.tier))
    .flatMap(tier => tier.slots.flatMap(slot => slot.pick ? [slot.pick.identity] : []))))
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
