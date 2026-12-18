import { createHash } from 'node:crypto'
import { ART_FRANCHISE_BOARDS, boardArtAssets, readArtFranchiseBoards } from '../packages/tiers/src/art-franchise-boards.ts'
import { bucketURL, cloudClient, mapLimit, query } from './storage/cloud.mjs'

const worlds = ['uma-farm', 'uma-cyberpunk', 'uma-quest']
const roles = ['uma', 'human', 'elf', 'devil', 'angel']
const mainCategories = ['base-art', 'expressions', 'splash-art', 'sprites']
const farmExtras = ['pajama-outfits', 'wedding-anniversary-outfits', 'pajama-splash', 'wedding-anniversary-splash']
const args = process.argv.slice(2)
const requested = args.filter(arg => !arg.startsWith('--'))
if (requested.some(world => !worlds.includes(world)) || args.some(arg => arg.startsWith('--') && arg !== '--dry-run')) {
  throw new Error('Use publish-franchise-art [uma-farm|uma-cyberpunk|uma-quest] [--dry-run].')
}
const dryRun = args.includes('--dry-run')
const selected = requested.length ? [...new Set(requested)] : worlds
const bucket = 'uma-platform-content'
const cloud = cloudClient()
const objectUrl = key => bucketURL(bucket) + '/o/' + encodeURIComponent(key)
const metadata = async key => cloud(query(objectUrl(key), { fields: 'name,generation' })).catch(error => {
  if (error.status === 404) return null
  throw error
})
const hash = bytes => createHash('sha256').update(bytes).digest('hex')
const normalId = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const fileName = /^[a-z0-9][a-z0-9-]*\.([a-f0-9]{16})\.(?:png|webp)$/
const reservedPath = /(?:^|\/)(?:private|owner-private|owner-only|private-variants|private-art-outbox|art-private|secrets|personal-studio)(?:\/|$)|\.private\./i
async function read(key) {
  const meta = await metadata(key)
  if (!meta) return { key, generation: '0', bytes: null }
  const bytes = await cloud(query(objectUrl(key), { alt: 'media', ifGenerationMatch: meta.generation }), { binary: true })
  return { key, generation: meta.generation, bytes }
}
const json = object => JSON.parse(Buffer.from(object.bytes))
function parseSource(index) {
  if (!index.bytes) return []
  const value = json(index)
  if (value?.schemaVersion !== 1 || value.kind !== 'uma-art-catalog' || !Array.isArray(value.assets)) {
    throw new Error('A published Character Art catalog is invalid.')
  }
  const prefix = index.key.slice('character-art/'.length, -'/index.json'.length) + '/images/'
  return value.assets.map(asset => {
    const name = typeof asset.path === 'string' && asset.path.startsWith(prefix) ? asset.path.slice(prefix.length) : ''
    if (!normalId.test(asset.actorId) || !/^[a-f0-9]{64}$/.test(asset.sha256) ||
        !name || reservedPath.test(asset.path) ||
        (fileName.exec(name)?.[1] !== asset.sha256.slice(0, 16) && !(prefix.startsWith('uma-cyberpunk/') && prefix.endsWith('/splash-art/images/') && name === asset.sha256 + '.png')) ||
        ![asset.bytes, asset.width, asset.height].every(field => Number.isSafeInteger(field) && field > 0) ||
        typeof asset.name !== 'string' || typeof asset.title !== 'string') throw new Error('A published art source has invalid metadata.')
    return { actorId: asset.actorId, name: asset.name, title: asset.title, path: asset.path, sha256: asset.sha256,
      bytes: asset.bytes, width: asset.width, height: asset.height }
  })
}
const ranker = await read('ranker/plan.json')
if (!ranker.bytes) throw new Error('The published Ranker export is missing.')
const view = readArtFranchiseBoards(json(ranker))
const jobs = selected.flatMap(world => [
  ...mainCategories,
  ...(world === 'uma-quest' ? [] : ['duos']),
  ...(world === 'uma-farm' ? farmExtras : []),
].map(category => ({ world, category })))
const inputs = [{ key: ranker.key, generation: ranker.generation }]
const results = await mapLimit(jobs, 5, async ({ world, category }) => {
  const source = await Promise.all(roles.map(role => read(`character-art/${world}/${role}/${category}/index.json`)))
  inputs.push(...source.map(({ key, generation }) => ({ key, generation })))
  const assets = source.flatMap(parseSource)
  const catalogs = view.boards.map(board => {
    const key = `character-art/${world}/${board.id}/${category}/board-index.json`
    const assetsForBoard = boardArtAssets(board.actors, assets)
    return { key, data: { schemaVersion: 1, kind: 'uma-franchise-art-catalog', world, board: board.id,
      category, rankerRevision: view.revision, assets: assetsForBoard } }
  })
  return { catalogs, available: assets.length, included: catalogs.reduce((sum, c) => sum + c.data.assets.length, 0) }
})
for (const world of selected) {
  const albums = results.filter(item => item.catalogs[0].data.world === world)
  const included = albums.reduce((sum, row) => sum + row.included, 0)
  const available = albums.reduce((sum, row) => sum + row.available, 0)
  console.log(JSON.stringify({ world, rankerRevision: view.revision, boardSlots: view.boards.map(board => board.actors.length),
    boardCatalogs: albums.length * ART_FRANCHISE_BOARDS.length, rankedArtReferences: included, earlierArtReferences: available - included, dryRun }))
}
if (!dryRun) {
  await mapLimit(inputs, 16, async input => {
    if (((await metadata(input.key))?.generation ?? '0') !== input.generation) throw new Error('Published art or Ranker changed during the projection. Retry.')
  })
  let changed = 0
  await mapLimit(results.flatMap(result => result.catalogs), 12, async ({ key, data }) => {
    const prior = await read(key)
    const bytes = Buffer.from(JSON.stringify(data) + '\n')
    if (!prior.bytes || hash(prior.bytes) !== hash(bytes)) {
      await cloud(query(`https://storage.googleapis.com/upload/storage/v1/b/${bucket}/o`, {
        uploadType: 'media', name: key, ifGenerationMatch: prior.generation,
      }), { method: 'POST', body: bytes, contentType: 'application/json' })
      changed++
    }
    const live = await read(key)
    if (!live.bytes || hash(live.bytes) !== hash(bytes)) throw new Error('Published Character Art board failed verification.')
  })
  console.log(`Verified ${results.length * ART_FRANCHISE_BOARDS.length} board catalogs. Updated ${changed} metadata objects.`)
}
