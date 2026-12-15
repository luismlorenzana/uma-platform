// CLI for `pnpm illustrations:pack [universe] [--no-fetch] [--release-dir <dir>]` (uma-farm F84, P176): mirrors the
// universe's published index and its splash scenes from the app's bucket (read only), then writes every character's into
// the local release's `illustrations` family. The universe defaults to farm-life; the moments come from
// `content/authoring/illustrations/<universe>.json`, and for a scene it doesn't name, from the universe's splash brief,
// `docs/authoring/<universe>-splash-art/scene-set.json` (P203). It prints ids, counts and sizes, never a picture.

import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { localArtIdentityLookup } from './art-identities'
import { planFarmDuoArt, writeFarmDuoArt } from './farm-duo-illustrations'
import { writeIllustrationRelease } from './illustration-release'
import { backfillIllustrationThumbnails } from './illustration-thumbnail-backfill'
import { ILLUSTRATION_QUALITY, packIllustrations, planIllustrations, readIllustrationMoments, readSceneSet, readUniverseArtIndex } from './illustrations'
import { DEFAULT_CONTENT_DIR, readLocalManifest } from './release-dir'
import { publishedFarmArt } from './published-art'

const args = process.argv.slice(2).filter((a) => a !== '--')
const option = (name: string) => { const i = args.indexOf(name); return i < 0 ? undefined : args[i + 1] }
const requestedUniverse = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--release-dir') ?? 'uma-farm'
const universe = requestedUniverse === 'uma-farm' ? 'farm-life' : requestedUniverse
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(universe)) throw new Error(`A universe is a lowercase name joined by hyphens: ${universe}`)
const duosOnly = args.includes('--duos-only')
const thumbnailsOnly = args.includes('--thumbnails-only')
if (thumbnailsOnly && duosOnly) throw new Error('Choose either --thumbnails-only or --duos-only')
if (duosOnly && universe !== 'farm-life') throw new Error('--duos-only is for farm-life')
const releaseDir = resolve(option('--release-dir') ?? resolve(DEFAULT_CONTENT_DIR, 'release'))
const mirror = resolve(process.env.ART_DIR ?? resolve(DEFAULT_CONTENT_DIR, '../../uma-art-authoring/content/published/art'), 'universes', universe)
const momentsFile = resolve(DEFAULT_CONTENT_DIR, 'authoring/illustrations', `${universe}.json`)
const sceneSetFile = resolve(DEFAULT_CONTENT_DIR, '..', 'docs/authoring', `${universe}-splash-art`, 'scene-set.json')
const bucket = process.env.CONTENT_BUCKET ?? 'uma-platform-content'
// Scoped to the owner's default configuration and the games' project; never `config set`.
const gcloud = (argv: string[]) => execFileSync('gcloud', argv, {
  env: { ...process.env, CLOUDSDK_ACTIVE_CONFIG_NAME: 'default', CLOUDSDK_CORE_PROJECT: process.env.CLOUDSDK_CORE_PROJECT ?? 'uma-rpg' }, stdio: ['ignore', 'pipe', 'inherit'], maxBuffer: 64 * 2 ** 20,
})
const sha256 = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex')

async function main(): Promise<void> {
  if (thumbnailsOnly) {
    const { release, thumbnails } = await backfillIllustrationThumbnails(releaseDir, universe)
    console.log(`Release: ${release.version} (${thumbnails} new illustration thumbnails from ${universe})`)
    return
  }
  const remote = `gs://${bucket}/art/universes/${universe}`
  const farm = !args.includes('--no-fetch') && universe === 'farm-life' ? publishedFarmArt(bucket) : null
  if (farm) await farm.index(false, mirror)
  else if (!args.includes('--no-fetch')) {
    mkdirSync(resolve(mirror, 'images'), { recursive: true })
    writeFileSync(resolve(mirror, 'index.json'), gcloud(['storage', 'cat', `${remote}/index.json`]))
  }
  const index = readUniverseArtIndex(JSON.parse(await readFile(resolve(mirror, 'index.json'), 'utf8')) as unknown, universe)
  const duoArt = planFarmDuoArt(index)
  if (!farm && !args.includes('--no-fetch')) {
    // Only the splash scenes, and only those not already mirrored with their approved bytes.
    const sources = duosOnly ? duoArt.map(entry => entry.look) : index.looks.filter(look => look.kind === 'splash')
    const want = sources.filter((l) => !(existsSync(resolve(mirror, l.path)) && sha256(readFileSync(resolve(mirror, l.path))) === l.sha256))
    if (want.length > 0) gcloud(['storage', 'cp', ...want.map((l) => `${remote}/${l.path}`), resolve(mirror, 'images')])
  }
  if (duosOnly) {
    if (farm) await farm.mirror(false, mirror, duoArt.map(entry => entry.look))
    const manifest = await writeFarmDuoArt(releaseDir, mirror, duoArt)
    console.log(`Release: ${manifest.version} (${duoArt.length} shared Farm duo pictures from ${universe} r${index.revision})`)
    return
  }
  const moments = universe === 'farm-life' ? { universe, moments: {} }
    : readIllustrationMoments(JSON.parse(await readFile(momentsFile, 'utf8')) as unknown, universe)
  const local = await readLocalManifest(releaseDir)
  if (!local) throw new Error('No local release; run pnpm data:import first')
  const slots = existsSync(sceneSetFile) ? readSceneSet(JSON.parse(await readFile(sceneSetFile, 'utf8')) as unknown) : []
  const { plans, skipped, defaulted } = planIllustrations(index, moments, await localArtIdentityLookup(universe, releaseDir, local, index.looks.filter(l => l.kind === 'splash').map(l => l.character)), slots)
  if (universe === 'farm-life') {
    const selected = new Set(plans.flatMap(plan => plan.scenes.map(scene => scene.universeId)))
    const standard = index.looks.filter(look => look.kind === 'splash' && !look.category)
    const admitted = standard.filter(look => selected.has(look.id)).length
    console.log(`Farm standard splash intake: ${admitted} admitted, ${standard.length - admitted} excluded.`)
    if (farm) await farm.mirror(false, mirror, [
      ...index.looks.filter(look => selected.has(look.id)),
      ...duoArt.map(entry => entry.look),
    ])
  }
  for (const s of skipped) console.log(`skip ${s}`)
  const fromSet = new Set(defaulted)
  if (defaulted.length > 0) console.log(`${defaulted.length} scene(s) take their moment from the splash brief's scene set (marked *)`)
  const packed = []
  for (const plan of plans) {
    const p = await packIllustrations(mirror, universe, plan)
    const bytes = p.scenes.reduce((s, x) => s + x.bytes.byteLength, 0)
    console.log(`${p.characterId} (${plan.name}): ${p.scenes.length} scenes, ${(bytes / 2 ** 20).toFixed(1)} MB; worst ${Math.min(...p.quality.map((q) => q.psnr)).toFixed(1)} dB`)
    for (const [i, s] of p.scenes.entries()) console.log(`  ${s.moment.padEnd(18)} ${s.id} (${s.outfit}, ${(s.bytes.byteLength / 1024).toFixed(0)} KB)${p.quality[i]!.quality === ILLUSTRATION_QUALITY ? '' : p.quality[i]!.quality === 'lossless' ? ', lossless' : `, quality ${p.quality[i]!.quality}`}${fromSet.has(plan.scenes[i]!.universeId) ? ' *' : ''}`)
    packed.push(p)
  }
  const individual = await writeIllustrationRelease(releaseDir, packed)
  const manifest = duoArt.length ? await writeFarmDuoArt(releaseDir, mirror, duoArt) : individual
  console.log(`Release: ${manifest.version} (${packed.length} character(s) in the illustrations family, from ${universe} r${index.revision})`)
  if (duoArt.length) console.log(`${duoArt.length} shared Farm duo pictures`)
}

main().catch((error: unknown) => { console.error(error instanceof Error ? error.message : error); process.exitCode = 1 })
