import { spawnSync } from 'node:child_process'
import { mkdir, mkdtemp, realpath, rm, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ART_FOLDER_IDS, publishedArt } from './art-groups.mjs'
import { ART_RETIREMENTS, SOURCE_INDEXES } from './art-move-inventory.mjs'
import { bucketURL, cloudClient, mapLimit, query } from './storage/cloud.mjs'

const args = process.argv.slice(2)
const scope = args.find(arg => arg.startsWith('--base-art='))
const selection = args.find(arg => arg.startsWith('--base-art-selection='))
const baseArtWorld = scope?.match(/^--base-art=(uma-farm|uma-cyberpunk)$/)?.[1]
if ((scope || selection) && !baseArtWorld) throw new Error('Invalid Base Art refresh scope')
const mirror = resolve(args.find(arg => arg.startsWith('--mirror='))?.slice('--mirror='.length) ?? '../uma-art-authoring/content/published')
const cloud = cloudClient()
const base = bucketURL('uma-platform-content') + '/o/'
const read = path => cloud(query(base + encodeURIComponent(path), { alt: 'media' }), { binary: true })
const readOptional = path => read(path).catch(error => {
  if (error.status === 404) return null
  throw error
})
const worlds = ['uma-farm', 'uma-cyberpunk']
const hasLayout = await Promise.all(worlds.map(world => readOptional(`character-art/${world}/source-layout.json`)))
if (hasLayout.every(value => !value)) {
  console.log('No canonical art layout has been activated.')
} else {
  if (hasLayout.some(value => !value)) throw new Error('Both canonical source layouts must be active before refreshing')
  const work = resolve('.cache', 'art-layout-publication')
  await mkdir(work, { recursive: true })
  const stage = await mkdtemp(resolve(work, 'publish-'))
  await mapLimit(Object.entries(SOURCE_INDEXES), 8, async ([name, path]) => {
    await writeFile(resolve(stage, name + '.json'), await read(path))
  })
  await Promise.all(Object.entries(ART_RETIREMENTS).map(async ([world, registry]) => {
    const bytes = await readOptional(registry.path)
    if (bytes !== null) await writeFile(resolve(stage, world + '-retired-art.json'), bytes)
  }))
  const published = await Promise.all(worlds.map(async (world, i) => publishedArt(world, JSON.parse(Buffer.from(hasLayout[i])),
    (await mapLimit(ART_FOLDER_IDS.flatMap(folder => ['base-art', 'expressions', 'splash-art', 'sprites', 'duos', 'weapons'].map(category =>
      `character-art/${world}/${folder}/${category}/index.json`)), 12, readOptional)).filter(Boolean).map(bytes => JSON.parse(Buffer.from(bytes))))))
  await writeFile(resolve(stage, 'published-art.json'), JSON.stringify({
    owners: Object.assign({}, ...published.map(({ owners }) => owners)), replaced: published.flatMap(({ replaced }) => replaced) }))
  const run = (script, ...argumentsForScript) => {
    const child = spawnSync(process.execPath, [fileURLToPath(new URL(script, import.meta.url)), ...argumentsForScript], { stdio: 'inherit' })
    if (child.status !== 0) throw new Error(`The canonical Platform art step stopped in ${script}. The previous live images remain readable.`)
  }
  run('./plan-art-move.mjs', stage, stage, ...(scope ? [scope] : []), ...(selection ? [selection] : []))
  run('./verify-art-move.mjs', resolve(stage, 'migration-plan.json'), mirror, resolve(stage, 'cloud-proof.json'), '--incremental')
  run('./stage-art-layout.mjs', stage, args.includes('--dry-run') ? '--check' : '--sync')
  const verifiedStage = await realpath(stage)
  if (dirname(verifiedStage) !== await realpath(work)) throw new Error('The publication stage is outside its cache folder')
  await rm(verifiedStage, { recursive: true })
  const boards = spawnSync(process.execPath, ['--experimental-strip-types', '--disable-warning=ExperimentalWarning',
    fileURLToPath(new URL('./publish-franchise-art.mjs', import.meta.url)),
    ...(baseArtWorld ? [baseArtWorld, '--base-art-only'] : ['uma-farm', 'uma-cyberpunk']),
    ...(args.includes('--dry-run') ? ['--dry-run'] : [])], { stdio: 'inherit' })
  if (boards.status !== 0) throw new Error('The franchise board catalog refresh failed. Retry the publishing command.')
}
