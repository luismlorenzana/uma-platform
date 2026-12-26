import { createReleaseClient, type ArtIndex } from '@luismlorenzana/uma-data'
import { syntheticMasterData } from '@luismlorenzana/uma-data/testing'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, expect, it } from 'vitest'
import { writeDialoguePortraitRelease, type PackedDialoguePortraits } from './dialogue-portrait-release'
import { decodeRgba, encodePng, imageDistance } from './enemy-images'
import { FACE_SIZE, loadFarmNeutralFrames, NEUTRAL_SIZE, packFarmNeutralBase, renderFarmNeutral, replaceFarmNeutrals, requireFarmNeutralApproval } from './farm-neutral-crops'
import { writeDataSets } from './pack'

// Git-ignored, and not the system's temp folder: macOS keeps that inside a folder named "private", which cropping refuses.
const cache = join(dirname(fileURLToPath(import.meta.url)), '.cache')
const dirs: string[] = []
afterEach(async () => { await Promise.all(dirs.splice(0).map(dir => rm(dir, { recursive: true, force: true }))) })
const sha = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex')
const outfits = ['spring', 'summer', 'fall', 'winter', 'farm-work', 'garden-party', 'kimono', 'dinner', 'swimsuit', 'wedding']
const crop = { left: 10, top: 15 }, face = { left: 151, top: 145 }

async function fixture() {
  await mkdir(cache, { recursive: true })
  const dir = await mkdtemp(join(cache, 'neutral-'))
  dirs.push(dir)
  const root = join(dir, 'content')
  const width = 540, height = 720
  const data = new Uint8Array(width * height * 4)
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    data.set([x % 256, y % 256, 230, x === crop.left ? 0 : 255], (y * width + x) * 4)
  }
  const png = await encodePng({ width, height, data })
  const baseSha = sha(png)
  const rows = outfits.map((outfit, index) => {
    const slot = 'BASE' + String(index + 1).padStart(2, '0')
    const path = 'characters/test-uma/' + slot + '-' + outfit + '/base.' + baseSha.slice(0, 16) + '.png'
    return { outfit, slot, base: { path, sha256: baseSha, width, height } }
  })
  const source = join(root, rows[0]!.base.path)
  await mkdir(dirname(source), { recursive: true })
  await writeFile(source, png)
  const catalog = Buffer.from(JSON.stringify({ kind: 'farm-wardrobe', schemaVersion: 1,
    actors: [{ actorId: 'test-uma', storyId: '9001', name: 'Test Uma', outfits: rows }] }))
  await writeFile(join(root, 'wardrobe.json'), catalog)
  const recipe = join(root, 'frames.json')
  const selection = { kind: 'farm-neutral-frames', schemaVersion: 1, wardrobeSha256: sha(catalog),
    frames: outfits.map(outfit => ({ actorId: 'test-uma', storyId: '9001', outfit, sourceBaseSha256: baseSha, crop, face })) }
  await writeFile(recipe, JSON.stringify(selection))
  return { root, recipe, selection, source }
}

it('packs native Neutral pixels and a seasonal profile and reads the files through the release client', async () => {
  const { root, recipe } = await fixture()
  const planned = await loadFarmNeutralFrames(root, recipe)
  expect(planned.jobs).toHaveLength(10)
  const spring = planned.jobs[0]!
  const { rgba, bytes } = await renderFarmNeutral(planned.root, spring)
  expect(rgba).toMatchObject(NEUTRAL_SIZE)
  expect([...rgba.data.subarray(4, 8)]).toEqual([11, 15, 230, 255])
  expect([...rgba.data.subarray(-4)]).toEqual([22, 202, 230, 255])
  expect(imageDistance(await decodeRgba(bytes), rgba)).toMatchObject({ alpha: 0, color: 0 })
  const base = await packFarmNeutralBase(planned.root, spring)
  const season = { characterId: 9001, revision: 1, approvedOn: '2026-12-15',
    base: NEUTRAL_SIZE, faceSize: FACE_SIZE, bases: { spring: base }, faces: {} }
  const data = syntheticMasterData()
  const releaseDir = join(root, 'release')
  await writeDataSets({ releaseDir, sources: {}, sets: {
    characters: data.characters, outfits: data.outfits, 'support-cards': data.supportCards, skills: data.skills,
    scenarios: data.scenarios, races: data.races, tracks: data.tracks, courses: data.courses, objectives: data.objectives,
  } })
  const manifest = await writeDialoguePortraitRelease(releaseDir, [season])
  const client = createReleaseClient({ source: { read: path => readFile(join(releaseDir, path.replace(/^files\//, ''))) } })
  const art = JSON.parse(await readFile(join(releaseDir, manifest.art!), 'utf8')) as ArtIndex
  const portrait = (await client.dialoguePortraits(manifest, art, 9001))!
  expect(portrait.bases.spring).toMatchObject({ ...NEUTRAL_SIZE, face, sha256: sha(bytes), profile: { width: 192, height: 192 } })
  expect(await readFile(join(releaseDir, portrait.bases.spring!.path))).toEqual(bytes)
})

it('rejects a stale approval, an invalid crop and changed source bytes', async () => {
  const { root, recipe, selection, source } = await fixture()
  const planned = await loadFarmNeutralFrames(root, recipe)
  const approval = join(root, 'approval.json')
  await writeFile(approval, JSON.stringify({ kind: 'farm-neutral-framing-approval', status: 'approved',
    by: 'owner', approvedOn: '2026-12-15', recipeSha256: planned.recipeSha256 }))
  await expect(requireFarmNeutralApproval(approval, planned.recipeSha256)).resolves.toBe('2026-12-15')
  await expect(requireFarmNeutralApproval(approval, '1'.repeat(64))).rejects.toThrow(/exact recipe/)
  await writeFile(source, 'changed bytes')
  await expect(renderFarmNeutral(planned.root, planned.jobs[0]!)).rejects.toThrow(/wardrobe PNG changed/)
  selection.frames[0]!.crop = { left: 40, top: 15 }
  await writeFile(recipe, JSON.stringify(selection))
  await expect(loadFarmNeutralFrames(root, recipe)).rejects.toThrow(/native Neutral crop/)
})

it('keeps night faces and intentional shared fallbacks when the wedding Neutral changes', () => {
  const image = { ...NEUTRAL_SIZE, bytes: new Uint8Array([11]), face }
  const shared = { ...FACE_SIZE, bytes: new Uint8Array([12]) }
  const scoped = { ...FACE_SIZE, bytes: new Uint8Array([13]) }
  const packed: PackedDialoguePortraits = {
    characterId: 9001, revision: 1, approvedOn: '2026-12-15', base: NEUTRAL_SIZE, faceSize: FACE_SIZE,
    bases: { spring: image, wedding: image, 'wedding-anniversary-1': image },
    faces: { tender: shared, 'look-wedding-tender': scoped, 'look-wedding-anniversary-1-loving': scoped },
  }
  expect(replaceFarmNeutrals(packed, { wedding: { ...image } })).toBe(packed)
  const next = replaceFarmNeutrals(packed, { wedding: { ...image, bytes: new Uint8Array([14]) } })
  expect(next.faces).toEqual({
    'look-spring-tender': shared, 'look-wedding-anniversary-1-tender': shared, 'look-wedding-anniversary-1-loving': scoped,
  })
  expect(next.faces['look-spring-tender']).toBe(next.faces['look-wedding-anniversary-1-tender'])
})
