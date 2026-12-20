import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { createHash } from 'node:crypto'
import { assertMoveInventory, isRetiredSplash, parseRetiredSplashes, SOURCE_INDEXES, SPLASH_RETIREMENTS } from './art-move-inventory.mjs'

/** A local inventory only; this command cannot write to Cloud Storage. */
const [input, output, scope, selection] = process.argv.slice(2)
const baseArtWorld = scope?.match(/^--base-art=(uma-farm|uma-cyberpunk)$/)?.[1]
if (scope && !baseArtWorld) throw new Error('Invalid Base Art refresh scope')
const baseArtSelectionPath = selection?.startsWith('--base-art-selection=') ? selection.slice('--base-art-selection='.length) : ''
if (selection && (!baseArtWorld || !baseArtSelectionPath || !resolve(baseArtSelectionPath).split(/[\\/]/).includes('.cache'))) {
  throw new Error('A Base Art selection must be in an ignored .cache directory')
}
const baseArtSelection = baseArtSelectionPath ? JSON.parse(readFileSync(baseArtSelectionPath, 'utf8')) : null
const validFarmActorPin = id => id === undefined ||
  (baseArtWorld === 'uma-farm' && typeof id === 'string' && /^[a-z0-9][a-z0-9-]*$/.test(id))
if (baseArtSelection && (!Array.isArray(baseArtSelection) || !baseArtSelection.length || baseArtSelection.some(asset =>
  !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(asset.id) || !/^[a-f0-9]{64}$/.test(asset.sha256) || !validFarmActorPin(asset.actorId)))) {
  throw new Error('Provide an exact nonempty Base Art ID and digest list, with optional stable Farm actor IDs')
}
const selectedBasePath = asset => 'images/' + asset.id + '.' + asset.sha256.slice(0, 16) + '.png'
const selectedBasePaths = baseArtSelection && new Map(baseArtSelection.map(asset => [selectedBasePath(asset), asset.sha256]))
const selectedFarmActors = new Map((baseArtSelection ?? []).filter(asset => asset.actorId !== undefined)
  .map(asset => [selectedBasePath(asset), asset.actorId]))
if (baseArtSelection && selectedBasePaths.size !== baseArtSelection.length) throw new Error('Duplicate Base Art selection')
if (!input || !output) throw new Error('Provide an index snapshot directory and an ignored output directory.')
const sourceDigests = {}
const read = (name) => {
  const bytes = readFileSync(resolve(input, name + '.json'))
  sourceDigests[SOURCE_INDEXES[name]] = createHash('sha256').update(bytes).digest('hex')
  return JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, ''))
}
if (!resolve(output).split(/[\\/]/).some(part => part === '.cache' || part === 'content')) {
  throw new Error('The private inventory output must be in an ignored directory.')
}
function readOptionalRetirements(world) {
  try {
    return readFileSync(resolve(input, world + '-retired-splashes.json'))
  } catch (error) {
    if (error.code === 'ENOENT') return null
    throw error
  }
}
const retiredSplashes = new Map(Object.keys(SPLASH_RETIREMENTS).map(world => [
  world,
  parseRetiredSplashes(readOptionalRetirements(world), world),
]))
const plan = read('ranker')
if (plan.rankerCanon?.schemaVersion !== 1) throw new Error('A finalized Ranker plan is required.')

const key = (name) => String(name ?? '').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
const hash = /^[a-f0-9]{64}$/
const roleOf = { uma: 'uma', human: 'human', elf: 'elf', tiefling: 'devil', aasimar: 'angel' }
const identities = new Map(), tokens = new Map(), rankedOutfits = new Map(), knownOutfits = new Map()
function rememberOutfit(map, outfit, id) {
  if (!Number.isSafeInteger(outfit)) return
  const ids = map.get(outfit) ?? new Set()
  ids.add(id)
  map.set(outfit, ids)
}
function remember(id, name, role) {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(id) || !name || !role) return
  let actor = identities.get(id)
  if (!actor) {
    actor = { id, name, role }
    identities.set(id, actor)
  }
  for (const token of [id, key(name)]) {
    if (!token) continue
    let candidates = tokens.get(token)
    if (!candidates) tokens.set(token, candidates = new Set())
    candidates.add(actor)
  }
}
for (const lane of plan.rankerCanon.lanes) {
  for (const tier of lane.tiers) {
    for (const { pick } of tier.slots) if (pick) {
      remember(pick.identity, pick.name, roleOf[lane.id])
      if (lane.id === 'uma') rememberOutfit(rankedOutfits, pick.outfitId, pick.identity)
    }
  }
}
for (const actor of plan.identities ?? []) {
  remember(actor.id, actor.name, 'uma')
  rememberOutfit(knownOutfits, actor.defaultOutfit, actor.id)
  for (const outfit of actor.outfits ?? []) rememberOutfit(knownOutfits, outfit.outfitId, actor.id)
}
// Members retired by a later ranking can still be identified through their historical assigned slot.
for (const tier of plan.enemyCasts?.cyberpunk?.tiers ?? []) {
  for (const group of tier.umas ?? []) {
    if (group.boss) remember(group.boss.id, group.boss.name, 'human')
    for (const [i, member] of (group.subBosses ?? []).entries()) {
      if (member) remember(member.id, member.name, ['elf', 'devil', 'angel'][i])
    }
  }
}
// The same actor can also occupy a current franchise slot outside the historical role lanes.
for (const board of plan.rankerCanon.franchiseRankings ?? []) {
  for (const tier of board.tiers) for (const { pick } of tier.slots) {
    if (pick) remember(pick.identity, pick.name, identities.get(pick.identity)?.role ?? 'uma')
  }
}
const rankedFranchiseActors = new Set((plan.rankerCanon.franchiseRankings ?? []).flatMap(board =>
  board.tiers.flatMap(tier => tier.slots.flatMap(({ pick }) => pick ? [pick.identity] : []))))
for (const id of selectedFarmActors.values()) {
  if (!rankedFranchiseActors.has(id)) throw new Error('A selected Farm Base Art actor is absent from the current franchise boards')
}
const lookup = (value, role) => {
  const matched = [...(tokens.get(key(value)) ?? [])].filter(actor => !role || actor.role === role)
  return matched.length === 1 ? matched[0] : null
}

const normalMedia = /^(?:(?:images|faces|bases|profiles)\/)?([a-z0-9][a-z0-9-]*\.[a-f0-9]{16}\.(?:png|webp))$/
const reserved = /(?:^|\/)(?:private|owner-private|owner-only|private-variants|private-art-outbox|art-private|secrets)(?:\/|$)|\.private\./i
const moves = new Map(), destinations = new Map(), albums = new Map(), recipes = new Map(), held = []
const categories = new Set(['base-art', 'expressions', 'splash-art', 'sprites', 'duos', 'weapons'])
const retiredFarmCategories = new Set(['pajama-outfits', 'wedding-anniversary-outfits', 'pajama-splash', 'wedding-anniversary-splash'])
const retiredCyberpunkBase = asset => asset.baseArtNumber === 6 ||
  /^(?:armor-helmet|helmeted-(?:(?:full-combat|space-body|body|combat)-)?armor)$/i.test(asset.outfit ?? asset.look ?? '')
const nativeCategory = (asset) => ({ 'duo-splash': 'duos', 'character-sprites': 'sprites', 'combat-sprites': 'sprites' })[asset.category]
  ?? asset.category ?? (asset.kind === 'splash' ? 'splash-art' : 'base-art')
function assetUnder(world, actor, category, prefix, asset) {
  if (baseArtWorld && (baseArtWorld !== world || category !== 'base-art')) return
  if (retiredSplashes.has(world) && isRetiredSplash(retiredSplashes.get(world), category, asset.sha256)) return
  const path = String(asset.path ?? '')
  if (selectedBasePaths && selectedBasePaths.get(path) !== asset.sha256) return
  if (reserved.test(path)) throw new Error('A reserved path was found in a normal published index.')
  const scene = prefix === 'art/universes/cyberpunk/scene-splashes'
  const leaf = scene ? /^images\/([a-f0-9]{64}\.png)$/.exec(path)?.[1] : normalMedia.exec(path)?.[1]
  if (!leaf || !hash.test(asset.sha256) || (scene ? leaf !== asset.sha256 + '.png' : asset.sha256.slice(0, 16) !== leaf.split('.')[1]) ||
      !Number.isSafeInteger(asset.bytes) || asset.bytes < 1 ||
      !Number.isSafeInteger(asset.width) || asset.width < 1 || !Number.isSafeInteger(asset.height) || asset.height < 1) {
    held.push({ from: prefix + '/' + path, reason: 'invalid media envelope' })
    return
  }
  const from = prefix + '/' + path
  if (!actor || !categories.has(category)) {
    held.push({ from, reason: actor ? 'unknown category' : 'unresolved actor role or identity' })
    return
  }
  const to = ['character-art', world, actor.role, category, 'images', leaf].join('/')
  if (moves.has(from)) {
    if (moves.get(from).to !== to) held.push({ from, reason: 'shared object needs an explicit canonical owner' })
    return
  }
  if (destinations.has(to) && destinations.get(to) !== from) {
    held.push({ from, reason: 'destination already has a source object' })
    return
  }
  destinations.set(to, from)
  moves.set(from, { from, to, sha256: asset.sha256, bytes: asset.bytes, actorId: actor.id, width: asset.width, height: asset.height })
  const folder = to.slice(0, to.lastIndexOf('/images/'))
  const list = albums.get(folder) ?? []
  list.push({ actorId: actor.id, name: actor.name, title: asset.title ?? asset.expression ?? asset.outfit ?? 'Art',
    path: to.slice('character-art/'.length), sha256: asset.sha256, bytes: asset.bytes, width: asset.width, height: asset.height })
  albums.set(folder, list)
}

const legacyEnemies = read('cyberpunk-legacy-enemies')
const enemyIdsByName = new Map()
for (const look of legacyEnemies.looks) {
  const group = enemyIdsByName.get(look.character) ?? new Set()
  group.add(look.unitId)
  enemyIdsByName.set(look.character, group)
}

for (const [short, legacy] of [['farm', 'farm-life'], ['cyberpunk', 'cyberpunk']]) {
  const world = 'uma-' + short, universe = 'art/universes/' + legacy
  for (const asset of read(short + '-looks').looks) {
    if (short === 'farm' && retiredFarmCategories.has(asset.category)) continue
    if (short === 'cyberpunk' && !asset.category && asset.kind !== 'splash' && retiredCyberpunkBase(asset)) continue
    const owner = asset.duo?.members?.find(member => member.role === 'character' && key(member.name) === key(asset.character))
    const pinnedFarmActor = short === 'farm' ? identities.get(selectedFarmActors.get(asset.path)) : undefined
    const actor = pinnedFarmActor ? { ...pinnedFarmActor, role: 'uma' } : (owner && identities.get(owner.id)) ?? lookup(asset.character, 'uma')
    assetUnder(world, actor, nativeCategory(asset), universe, asset)
  }
  const portraits = read(short + '-expressions')
  const people = new Map((portraits.characters ?? []).map(actor => [actor.id, actor.name]))
  const portraitRoot = universe + '/portraits'
  for (const asset of [...portraits.bases, ...portraits.faces]) {
    const name = people.get(asset.character) ?? asset.character
    const historical = short === 'cyberpunk' ? enemyIdsByName.get(name) : undefined
    const actor = identities.get(asset.character) ?? lookup(name, short === 'farm' ? 'uma' : undefined)
      ?? (historical?.size === 1 ? identities.get([...historical][0]) : undefined)
    assetUnder(world, actor, 'expressions', portraitRoot, asset)
  }
  for (const role of Object.values(roleOf)) {
    const folder = `character-art/${world}/${role}/expressions`
    const piece = asset => {
      const target = moves.get(portraitRoot + '/' + asset.path)
      return target?.to.startsWith(folder + '/') ? { ...asset, path: target.to.slice('character-art/'.length) } : null
    }
    const bases = portraits.bases.map(piece).filter(Boolean)
    if (!bases.length) continue
    const faces = portraits.faces.map(piece).filter(Boolean)
    const baseById = new Map(bases.map(base => [base.id, base]))
    const faceById = new Map(faces.map(face => [face.id, face]))
    const used = new Set()
    const states = portraits.states.filter(state => {
      const base = baseById.get(state.base)
      if (!base) return false
      const face = faceById.get(state.face)
      const stateKey = [state.character, state.outfit, state.expression].join('/')
      const at = state.at
      const valid = state.expression === 'neutral' ? state.face === null && at === null
        : face?.character === state.character && face?.expression === state.expression &&
          Number.isSafeInteger(at?.x) && Number.isSafeInteger(at?.y) && at.x >= 0 && at.y >= 0 &&
          at.x + face.width <= base.width && at.y + face.height <= base.height
      if (!valid || base.character !== state.character || base.outfit !== state.outfit || used.has(stateKey) ||
          (state.approvedSha256 !== null && !hash.test(state.approvedSha256)) ||
          (state.approvedHashKind !== undefined && state.approvedHashKind !== 'rgba')) {
        throw new Error(`Invalid expression recipe in ${folder}`)
      }
      used.add(stateKey)
      return true
    })
    if (baseById.size !== bases.length || faceById.size !== faces.length ||
        bases.some(base => !used.has([base.character, base.outfit, 'neutral'].join('/')))) {
      throw new Error(`Duplicate pieces or missing neutral state in ${folder}`)
    }
    const includedPeople = new Set(bases.map(base => base.character))
    const characters = portraits.characters.filter(actor => includedPeople.has(actor.id))
    recipes.set(folder, { ...portraits, characters, bases, faces, states })
  }
}
const profiles = read('farm-profiles')
const profileNames = new Map(profiles.characters.map(actor => [actor.id, actor.name]))
for (const asset of profiles.profiles) {
  assetUnder('uma-farm', lookup(profileNames.get(asset.character), 'uma'), 'base-art', 'art/universes/farm-life', asset)
}
for (const asset of legacyEnemies.looks) {
  if (retiredCyberpunkBase(asset)) continue
  const actor = identities.get(asset.unitId)
  const known = actor && (asset.kind === 'lieutenant' ? ['elf', 'devil', 'angel'].includes(actor.role) : actor.role === 'human')
  assetUnder('uma-cyberpunk', known ? actor : null, 'base-art', 'enemy-art/cyberpunk', asset)
}
const scenes = read('cyberpunk-scene-splashes')
if (scenes.schemaVersion !== 1 || scenes.kind !== 'cyberpunk-scene-splashes' || scenes.universe !== 'cyberpunk') {
  throw new Error('Invalid Cyberpunk scene splash index')
}
for (const asset of scenes.assets) {
  let who
  if (asset.role === 'crew') {
    const options = rankedOutfits.get(asset.actor) ?? knownOutfits.get(asset.actor)
    if (options?.size === 1) who = identities.get([...options][0])
  } else {
    const actor = identities.get(asset.actor)
    if (asset.role === 'lieutenant' ? ['elf', 'devil', 'angel'].includes(actor?.role)
      : ['boss-ally', 'boss-enemy'].includes(asset.role) && actor?.role === 'human') who = actor
  }
  assetUnder('uma-cyberpunk', who, 'splash-art', 'art/universes/cyberpunk/scene-splashes', { ...asset, title: asset.variant })
}
const byFolder = {}, heldReasons = {}
for (const item of moves.values()) {
  const folder = item.to.split('/').slice(1, 4).join('/')
  byFolder[folder] = (byFolder[folder] ?? 0) + 1
}
for (const item of held) heldReasons[item.reason] = (heldReasons[item.reason] ?? 0) + 1
const summary = { planned: moves.size, bytes: [...moves.values()].reduce((total, item) => total + item.bytes, 0), byFolder, held: heldReasons }
if (selectedBasePaths && moves.size !== selectedBasePaths.size) {
  throw new Error('Every selected Base Art PNG must resolve in the current published source')
}
assertMoveInventory([...moves.values()])
mkdirSync(output, { recursive: true })
writeFileSync(resolve(output, 'migration-plan.json'), JSON.stringify({ summary, sourceDigests, moves: [...moves.values()], held, ...(baseArtWorld && { baseArtWorld }), ...(selectedBasePaths && { partialBaseArt: true }) }, null, 2) + '\n')
for (const [folder, assets] of albums) {
  const file = resolve(output, 'candidate', folder, 'index.json')
  mkdirSync(dirname(file), { recursive: true })
  const recipe = recipes.get(folder)
  writeFileSync(file, JSON.stringify({ schemaVersion: 1, kind: 'uma-art-catalog', assets, ...(recipe ? { recipe } : {}) }, null, 2) + '\n')
}
for (const world of baseArtWorld ? [baseArtWorld] : ['uma-farm', 'uma-cyberpunk']) {
  const file = resolve(output, 'candidate', 'character-art', world, 'source-layout.json')
  const entries = [...moves.values()].filter(item => item.to.startsWith(`character-art/${world}/`))
    .map(({ from, to, sha256, bytes }) => ({ from, to, sha256, bytes }))
  writeFileSync(file, JSON.stringify({ schemaVersion: 1, kind: 'uma-art-source-layout', world, moves: entries }) + '\n')
}
console.log(JSON.stringify({ ...summary, candidateAlbumIndexes: albums.size,
  expressionRecipes: recipes.size, expressionStates: [...recipes.values()].reduce((sum, recipe) => sum + recipe.states.length, 0) }, null, 2))
