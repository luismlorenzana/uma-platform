// CLI for `pnpm portraits:pack [universe] [--no-fetch] [--release-dir <dir>] [--wardrobe-sources <file>]` (uma-farm F75, P170): mirrors the
// universe's published portraits from the app's bucket (read only), then writes every character's into the local
// release's `dialogue-portraits` family, each base with its profile picture (P180; squares by hand from
// `content/authoring/profiles/<universe>.json`, when it exists). The universe defaults to farm-life. It prints ids and
// counts, never a picture.

import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync } from 'node:fs'
import { readFile, realpath, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { localArtIdentityLookup } from './art-identities'
import { writeDialoguePortraitRelease } from './dialogue-portrait-release'
import { packPortraits, planPortraits, readPortraitsIndex } from './portraits'
import { readProfileOverrides } from './profiles'
import { publishedFarmArt } from './published-art'
import { DEFAULT_CONTENT_DIR, readLocalManifest } from './release-dir'

const args = process.argv.slice(2).filter((a) => a !== '--')
const option = (name: string) => { const i = args.indexOf(name); return i < 0 ? undefined : args[i + 1] }
const pathOptions = new Set(['--release-dir', '--wardrobe-sources'])
const requestedUniverse = args.find((a, i) => !a.startsWith('--') && !pathOptions.has(args[i - 1]!)) ?? 'uma-farm'
const universe = requestedUniverse === 'uma-farm' ? 'farm-life' : requestedUniverse
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(universe)) throw new Error(`A universe is a lowercase name joined by hyphens: ${universe}`)
const wardrobeSources = option('--wardrobe-sources')
if (wardrobeSources && universe !== 'farm-life') throw new Error('--wardrobe-sources is for the standard Farm wardrobe')
const releaseDir = resolve(option('--release-dir') ?? resolve(DEFAULT_CONTENT_DIR, 'release'))
const mirror = resolve(process.env.ART_DIR ?? resolve(DEFAULT_CONTENT_DIR, '../../uma-art-authoring/content/published/art'), 'universes', universe, 'portraits')
const bucket = process.env.CONTENT_BUCKET ?? 'uma-platform-content'
const overridesFile = resolve(DEFAULT_CONTENT_DIR, 'authoring/profiles', `${universe}.json`)

type CropPin = { storyId: string; outfit: string; cropSha256: string; sourceBaseSha256: string }
const SHA = /^[a-f0-9]{64}$/
const plainOutfit = /^(spring|summer|fall|winter|farm-work|garden-party|kimono|dinner|swimsuit|wedding)$/
const reserved = /(?:^|[\\/.])(?:private|owner-private|owner-only|private-variants|private-art-outbox|art-private|secrets)(?:[\\/.]|$)/i

async function readCropPins(file: string): Promise<{ path: string; rows: CropPin[] }> {
  const path = await realpath(file)
  if (reserved.test(path) || !path.split(/[\\/]/).includes('content')) throw new Error('Use a normal, local Farm crop receipt.')
  const rows = JSON.parse(await readFile(path, 'utf8')) as CropPin[]
  if (!Array.isArray(rows) || !rows.length || rows.some(row => !row || !/^\d+$/.test(row.storyId) ||
      !plainOutfit.test(row.outfit) || !SHA.test(row.cropSha256) || !SHA.test(row.sourceBaseSha256)) ||
      new Set(rows.map(row => row.storyId + '/' + row.outfit)).size !== rows.length) {
    throw new Error('Expected one approved source pin per Farm portrait crop.')
  }
  return { path, rows }
}

async function main(): Promise<void> {
  const farm = !args.includes('--no-fetch') && universe === 'farm-life' ? publishedFarmArt(bucket) : null
  if (farm) await farm.index(true, mirror)
  else if (!args.includes('--no-fetch')) {
    mkdirSync(mirror, { recursive: true })
    // Scoped to the owner's default configuration and the games' project; never `config set`.
    execFileSync('gcloud', ['storage', 'rsync', `gs://${bucket}/art/universes/${universe}/portraits`, mirror, '--recursive'], {
      env: { ...process.env, CLOUDSDK_ACTIVE_CONFIG_NAME: 'default', CLOUDSDK_CORE_PROJECT: process.env.CLOUDSDK_CORE_PROJECT ?? 'uma-rpg' }, stdio: ['ignore', 'ignore', 'inherit'],
    })
  }
  const index = readPortraitsIndex(JSON.parse(await readFile(resolve(mirror, 'index.json'), 'utf8')) as unknown, universe)
  if (farm) await farm.mirror(true, mirror, [...index.bases, ...index.faces])
  const local = await readLocalManifest(releaseDir)
  if (!local) throw new Error('No local release; run pnpm data:import first')
  const { plans, skipped } = planPortraits(index, await localArtIdentityLookup(universe, releaseDir, local, index.characters.map(c => c.name)))
  const pins = wardrobeSources ? await readCropPins(wardrobeSources) : undefined
  const residents = new Map(plans.filter(plan => plan.outfitId === undefined).map(plan => [String(plan.characterId), plan]))
  for (const pin of pins?.rows ?? []) {
    if (!residents.get(pin.storyId)?.bases.some(base => base.outfit === pin.outfit && base.sha256 === pin.cropSha256)) {
      throw new Error('The approved Farm crop does not match the portrait feed for ' + pin.storyId + '/' + pin.outfit)
    }
  }
  for (const s of skipped) console.log(`skip ${s}`)
  const overrides = existsSync(overridesFile) ? readProfileOverrides(JSON.parse(await readFile(overridesFile, 'utf8')) as unknown, universe) : null
  const packed = []
  for (const plan of plans) {
    const p = await packPortraits(mirror, index, plan, overrides)
    const all = [...Object.values(p.bases), ...Object.values(p.faces)]
    console.log(`${p.characterId} r${p.revision}: ${Object.keys(p.bases).length} bases, ${Object.keys(p.faces).length} faces; ${(all.reduce((s, i) => s + i.bytes.byteLength, 0) / 2 ** 20).toFixed(1)} MB lossless`)
    const kb = p.profiles.map((r) => r.bytes / 1024), db = p.profiles.map((r) => r.psnr)
    console.log(`  profiles: ${p.profiles.length} at 192 px, ${Math.min(...kb).toFixed(1)}–${Math.max(...kb).toFixed(1)} KB, worst ${Math.min(...db).toFixed(1)} dB`)
    for (const r of p.profiles) console.log(`    ${r.outfit.padEnd(16)} square ${r.crop.size} at ${r.crop.left},${r.crop.top}${r.override ? ' (by hand)' : ''}  ${(r.bytes / 1024).toFixed(1)} KB  ${r.psnr.toFixed(1)} dB`)
    packed.push(p)
  }
  const manifest = await writeDialoguePortraitRelease(releaseDir, packed)
  if (pins) {
    const index = JSON.parse(await readFile(resolve(releaseDir, manifest.art!), 'utf8')) as { dialoguePortraits: Record<string, string> }
    const assets = new Map<string, { bases: Record<string, {path: string; sha256: string}> }>()
    const receipt = []
    for (const row of pins.rows) {
      let art = assets.get(row.storyId)
      if (!art) {
        const path = index.dialoguePortraits[row.storyId]
        if (!path) throw new Error('The Farm crop resident is missing from the packed portrait index.')
        art = JSON.parse(await readFile(resolve(releaseDir, path), 'utf8')) as { bases: Record<string, {path: string; sha256: string}> }
        assets.set(row.storyId, art)
      }
      const base = art.bases[row.outfit]
      if (!base) throw new Error('The approved Farm crop is missing from the packed portraits.')
      receipt.push({ path: base.path, sha256: base.sha256, wardrobeSourceSha256: row.sourceBaseSha256 })
    }
    await writeFile(resolve(pins.path, '..', 'master-portrait-sources.json'), JSON.stringify(receipt, null, 2) + '\n')
  }
  console.log(`Release: ${manifest.version} (${packed.length} character(s) in the dialogue-portraits family, from ${universe} r${index.revision}, approved ${index.approvedOn})`)
}

main().catch((error: unknown) => { console.error(error instanceof Error ? error.message : error); process.exitCode = 1 })
