import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { link, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { join, dirname } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { FARM_WARDROBE_OUTFITS, planFarmWardrobe, stageFarmWardrobe, verifyFarmSplashProvenance } from './farm-wardrobe.mjs'

// Git-ignored, and not the system's temp folder: macOS keeps that inside a folder named "private", which staging refuses.
const cache = join(dirname(fileURLToPath(import.meta.url)), '.cache')

const png = (sha256,file = 'approved/base.png') => ({ sha256, file, width: 100, height: 140, approvedOn: '2026-01-01' })
const base = png('1'.repeat(64))
const splash = { ...png('2'.repeat(64),'approved/painting.png'), sourceBaseSha256: base.sha256,
  renderSourceSha256: base.sha256, provenanceSha256: '3'.repeat(64), provenanceFile:'approved/painted-source.json', binding: 'direct' }
const selection = () => ({
  rosterRevision: 1,
  illustratedOutfits: ['kimono','wedding'],
  outfits: FARM_WARDROBE_OUTFITS.slice().reverse().map(outfit => ({
    actorId:'sample-uma', storyId:'990001', name:'Sample', outfit, base,
    ...(outfit==='kimono' ? { splash } : {}),
  })),
})

test('sequences bases by slot and keys an illustration to the same actor and outfit', () => {
  const { catalog, gaps } = planFarmWardrobe(selection())
  assert.equal(catalog.actors[0].outfits[0].base.path, 'characters/sample-uma/BASE01-spring/base.1111111111111111.png')
  assert.equal(catalog.actors[0].outfits[6].splash.path, 'characters/sample-uma/BASE07-kimono/splash.2222222222222222.png')
  assert.equal(catalog.actors[0].outfits[6].splash.scene, 'date-look-kimono')
  assert.deepEqual(gaps,[{actorId:'sample-uma',storyId:'990001',slot:'BASE10'}])
})

test('rejects a painting paired to a different approved base and any reserved input path', () => {
  const row = selection()
  row.outfits.find(v=>v.outfit==='kimono').splash = { ...splash, sourceBaseSha256:'0'.repeat(64) }
  assert.throws(()=>planFarmWardrobe(row),/exact selected base/)
  row.outfits.find(v=>v.outfit==='kimono').splash = { ...splash, file:'owner-private/sample.png' }
  assert.throws(()=>planFarmWardrobe(row),/exact selected base/)
})

test('resumes the same approved hardlink and writes one immutable catalog', async t => {
  await mkdir(cache, { recursive: true })
  const work = await mkdtemp(join(cache, 'farm-wardrobe-'))
  t.after(() => rm(work, { recursive: true, force: true }))
  const content = join(work, 'content')
  await mkdir(content)
  const output = join(content, 'wardrobe')
  const bytes = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg==', 'base64')
  const sha256 = createHash('sha256').update(bytes).digest('hex')
  const base = { file: 'sample.png', width: 1, height: 1, approvedOn: '2026-01-02', sha256 }
  const source = join(content, base.file)
  await writeFile(source, bytes)
  const selection = { rosterRevision: 1, illustratedOutfits: [], outfits: FARM_WARDROBE_OUTFITS.map(outfit =>
    ({ actorId: 'sample', storyId: '1234', name: 'Sample', outfit, base })) }
  const already = join(output, 'characters/sample/BASE01-spring', 'base.' + sha256.slice(0, 16) + '.png')
  await mkdir(dirname(already), { recursive: true })
  await link(source, already)

  const result = await stageFarmWardrobe({ selection, content, output, resume: true })
  const catalog = JSON.parse(await readFile(join(output, 'wardrobe.json'), 'utf8'))
  assert.equal(result.bases, 10)
  assert.equal(catalog.actors[0].outfits[0].base.md5, createHash('md5').update(bytes).digest('base64'))
  await assert.rejects(stageFarmWardrobe({ selection, content, output, resume: true }), /immutable catalog/)
})

test('requires a retained splash approval to pin both bases and the exact selected scene', () => {
  const chosen = { ...splash, binding: 'continuity', renderSourceSha256: '4'.repeat(64) }
  const study = { actorId: 'sample-uma', outfit: 'kimono', reviewCloseout: {
    status: 'closed', disposition: 'retained', imageSha256: chosen.sha256,
    currentBaseSha256: chosen.sourceBaseSha256, recordedBaseSha256: chosen.renderSourceSha256,
  } }
  const bytes = Buffer.from(JSON.stringify(study))
  const signed = { ...chosen, provenanceSha256: createHash('sha256').update(bytes).digest('hex') }
  verifyFarmSplashProvenance(signed, bytes, 'sample-uma', 'kimono')
  assert.throws(() => verifyFarmSplashProvenance({ ...signed, renderSourceSha256: '5'.repeat(64) },
    bytes, 'sample-uma', 'kimono'), /both recorded bases/)
  assert.throws(() => verifyFarmSplashProvenance(signed, bytes, 'sample-uma', 'dinner'), /selected image for this outfit/)
})

test('checks the recorded edit target of an approved splash revision', () => {
  const original = '6'.repeat(64)
  const study = { actorId:'sample-uma', outfit:'kimono', referenceInputs:[{ role:'Approved splash, edit target', sha256:original }],
    reviewCloseout:{ status:'closed', disposition:'approved', imageSha256:splash.sha256 } }
  const bytes = Buffer.from(JSON.stringify(study))
  const chosen = { ...splash, binding:'edit', renderSourceSha256:original,
    provenanceSha256:createHash('sha256').update(bytes).digest('hex') }
  verifyFarmSplashProvenance(chosen, bytes, 'sample-uma', 'kimono')
  assert.throws(() => verifyFarmSplashProvenance({ ...chosen, renderSourceSha256:'7'.repeat(64) },
    bytes, 'sample-uma', 'kimono'), /pinned source image/)
})
