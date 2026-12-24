import { createHash } from 'node:crypto'
import { link, mkdir, readFile, realpath, stat, writeFile } from 'node:fs/promises'
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

export const FARM_WARDROBE_OUTFITS = [
  'spring', 'summer', 'fall', 'winter', 'farm-work', 'garden-party', 'kimono', 'dinner', 'swimsuit', 'wedding',
]
const actorKey = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const digest = /^[a-f0-9]{64}$/
const date = /^\d{4}-\d{2}-\d{2}$/
const reserved = /(?:^|[\\/.])(?:private|owner-private|owner-only|private-variants|private-art-outbox|art-private|secrets)(?:[\\/.]|$)/i
const hash = data => createHash('sha256').update(data).digest('hex')
const md5 = data => createHash('md5').update(data).digest('base64')
const stableSlot = outfit => 'BASE' + String(1 + FARM_WARDROBE_OUTFITS.indexOf(outfit)).padStart(2, '0')

function approvedImage(image) {
  return image && typeof image.file === 'string' && !reserved.test(image.file) && !isAbsolute(image.file) &&
    !image.file.split(/[\\/]/).some(part => !part || part === '..') &&
    digest.test(image.sha256) && Number.isSafeInteger(image.width) && image.width > 0 &&
    Number.isSafeInteger(image.height) && image.height > 0 && date.test(image.approvedOn)
}

export function verifyFarmSplashProvenance(splash, bytes, actorId, outfit) {
  if (hash(bytes) !== splash.provenanceSha256) throw new Error('An approved Farm splash provenance record changed.')
  if (!['continuity', 'edit'].includes(splash.binding)) return
  const study = JSON.parse(bytes)
  const review = study.reviewCloseout
  const retained = splash.binding === 'continuity'
  if (String(study.actorId) !== actorId || study.outfit !== outfit || review?.status !== 'closed' ||
      review.imageSha256 !== splash.sha256 || review.disposition !== (retained ? 'retained' : 'approved')) {
    throw new Error('The Farm splash closeout does not approve the selected image for this outfit.')
  }
  if (retained) {
    if (review.currentBaseSha256 !== splash.sourceBaseSha256 || review.recordedBaseSha256 !== splash.renderSourceSha256) {
      throw new Error('The Farm continuity approval does not match both recorded bases.')
    }
    return
  }
  const refs = [...(study.references ?? []), ...(study.referenceInputs ?? [])]
  if (!refs.some(ref => ref.sha256 === splash.renderSourceSha256 && /edit target/i.test(ref.role))) {
    throw new Error('The Farm splash edit does not identify its pinned source image.')
  }
}

export function planFarmWardrobe({ rosterRevision, illustratedOutfits, outfits }) {
  if (!Number.isSafeInteger(rosterRevision) || rosterRevision < 1 || !Array.isArray(illustratedOutfits) ||
      new Set(illustratedOutfits).size !== illustratedOutfits.length ||
      illustratedOutfits.some(outfit => !FARM_WARDROBE_OUTFITS.includes(outfit)) ||
      !Array.isArray(outfits) || !outfits.length) throw new Error('Expected a scoped, approved Farm wardrobe selection.')
  const scope = FARM_WARDROBE_OUTFITS.filter(outfit => illustratedOutfits.includes(outfit))
  const characters = new Map(), storyIds = new Map(), assets = [], gaps = [], proof = new Map()
  for (const row of outfits) {
    const { actorId, storyId, name, outfit, base, splash } = row
    if (typeof actorId !== 'string' || !actorKey.test(actorId) || typeof storyId !== 'string' || !/^\d+$/.test(storyId) || typeof name !== 'string' || !name.trim() ||
        !FARM_WARDROBE_OUTFITS.includes(outfit) || !approvedImage(base)) {
      throw new Error('A Farm actor, outfit or approved base is invalid.')
    }
    const actor = characters.get(actorId) ?? { actorId, storyId, name, outfits: new Map() }
    if (actor.storyId !== storyId || actor.name !== name || actor.outfits.has(outfit) ||
        (storyIds.has(storyId) && storyIds.get(storyId) !== actorId)) {
      throw new Error('A Farm identity or outfit is repeated.')
    }
    storyIds.set(storyId, actorId)
    characters.set(actorId, actor)
    const slot = stableSlot(outfit)
    const folder = ['characters', actorId, slot + '-' + outfit].join('/')
    const store = (kind, image, sceneFields = {}) => {
      const path = folder + '/' + kind + '.' + image.sha256.slice(0, 16) + '.png'
      const { sha256, width, height, approvedOn } = image
      const entry = { path, sha256, width, height, approvedOn, ...sceneFields }
      assets.push({ ...image, path, entry, actorId, outfit })
      return entry
    }
    const entry = { slot, outfit, base: store('base', base) }
    if (splash) {
      if (!approvedImage(splash) || splash.sourceBaseSha256 !== base.sha256 ||
          !digest.test(splash.renderSourceSha256) || !digest.test(splash.provenanceSha256) ||
          typeof splash.provenanceFile !== 'string' || !splash.provenanceFile.endsWith('.json') ||
          isAbsolute(splash.provenanceFile) || reserved.test(splash.provenanceFile) ||
          splash.provenanceFile.split(/[\\/]/).includes('..') ||
          !['direct', 'fitting', 'continuity', 'edit'].includes(splash.binding) ||
          (splash.binding === 'direct') !== (splash.renderSourceSha256 === base.sha256)) {
        throw new Error('A Farm splash needs a verified reference to its exact selected base.')
      }
      if (proof.has(splash.provenanceFile) && proof.get(splash.provenanceFile) !== splash.provenanceSha256) {
        throw new Error('A Farm provenance record has two different approved hashes.')
      }
      proof.set(splash.provenanceFile, splash.provenanceSha256)
      entry.splash = store('splash', splash, {
        scene: 'date-look-' + outfit,
        sourceBaseSha256: splash.sourceBaseSha256, renderSourceSha256: splash.renderSourceSha256,
        binding: splash.binding, provenanceSha256: splash.provenanceSha256,
      })
    } else if (scope.includes(outfit)) {
      gaps.push({ actorId, storyId, slot })
    }
    actor.outfits.set(outfit, entry)
  }
  const rows = [...characters.values()].sort((a, b) => a.actorId.localeCompare(b.actorId, 'en'))
  if (rows.some(row => row.outfits.size !== FARM_WARDROBE_OUTFITS.length)) {
    throw new Error('Every selected Farm actor needs the ten base slots.')
  }
  const catalog = {
    schemaVersion: 1, kind: 'farm-wardrobe', rosterRevision, illustratedOutfits: scope,
    actors: rows.map(row => ({ ...row, outfits: FARM_WARDROBE_OUTFITS.map(outfit => row.outfits.get(outfit)) })),
  }
  return { catalog, assets, gaps, proof }
}

async function normalPath(root, source) {
  const actual = await realpath(resolve(root, source))
  const subpath = relative(root, actual)
  if (!subpath || isAbsolute(subpath) || subpath === '..' || subpath.startsWith('..' + sep) ||
      reserved.test(actual) || !(await stat(actual)).isFile()) throw new Error('Expected an ordinary file inside the selected Farm art root.')
  return actual
}

export async function stageFarmWardrobe({ selection, content, output, complete = false, resume = false }) {
  const { catalog, assets, gaps, proof } = planFarmWardrobe(selection)
  if (complete && gaps.length) throw new Error('The selected Farm wardrobe is missing ' + gaps.length + ' required splashes.')
  const root = await realpath(content)
  const destination = resolve(output)
  if (reserved.test(destination) || !destination.split(/[\\/]/).includes('content')) {
    throw new Error('Stage Farm wardrobe art under ordinary ignored content.')
  }
  await mkdir(destination).catch(error => {
    if (!resume || error.code !== 'EEXIST') throw error
  })
  const resolved = await realpath(destination)
  if (reserved.test(resolved) || !resolved.split(/[\\/]/).includes('content')) {
    throw new Error('Farm wardrobe output resolved outside ordinary content.')
  }
  const completed = await stat(resolve(resolved, 'wardrobe.json')).catch(error => {
    if (error.code !== 'ENOENT') throw error
  })
  if (completed) throw new Error('A staged Farm wardrobe already has its immutable catalog.')
  const explicit = Map.groupBy(assets.filter(asset => ['continuity', 'edit'].includes(asset.binding)), asset => asset.provenanceFile)
  const records = [...proof]
  for (let offset = 0; offset < records.length; offset += 24) {
    await Promise.all(records.slice(offset, offset + 24).map(async ([file, digest]) => {
      const bytes = await readFile(await normalPath(root, file))
      if (hash(bytes) !== digest) throw new Error('An approved Farm splash provenance record changed.')
      for (const asset of explicit.get(file) ?? []) verifyFarmSplashProvenance(asset, bytes, asset.actorId, asset.outfit)
    }))
  }
  const prepared = new Map()
  for (let offset = 0; offset < assets.length; offset += 48) {
    await Promise.all(assets.slice(offset, offset + 48).map(async asset => {
      const source = await normalPath(root, asset.file)
      let pin = prepared.get(source)
      if (!pin) {
        pin = readFile(source).then(bytes => ({
          sha256: hash(bytes), md5: md5(bytes), bytes: bytes.length, png: bytes.length >= 24 && bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a','hex'))
            && bytes.subarray(12,16).toString('ascii') === 'IHDR',
          width: bytes.length >= 24 ? bytes.readUInt32BE(16) : 0,
          height: bytes.length >= 24 ? bytes.readUInt32BE(20) : 0,
        }))
        prepared.set(source, pin)
      }
      const image = await pin
      if (!image.png || image.sha256 !== asset.sha256 || image.width !== asset.width || image.height !== asset.height) {
        throw new Error('An approved Farm PNG changed after review.')
      }
      const file = resolve(resolved, asset.path)
      await mkdir(dirname(file), { recursive: true })
      await link(source, file).catch(async error => {
        if (!resume || error.code !== 'EEXIST') throw error
        const stored = await normalPath(resolved, asset.path)
        const [target, original] = await Promise.all([stat(stored, { bigint: true }), stat(source, { bigint: true })])
        if (relative(file, stored) !== '' || target.dev !== original.dev || target.ino !== original.ino) {
          throw new Error('A previously staged Farm image no longer matches its approved source.')
        }
      })
      asset.entry.bytes = image.bytes
      asset.entry.md5 = image.md5
    }))
    if (assets.length > 100 && Math.floor(offset / 480) < Math.floor((offset + 48) / 480)) {
      console.log('Verified Farm wardrobe PNGs ' + Math.min(offset + 48, assets.length) + ' of ' + assets.length)
    }
  }
  const bytes = Buffer.from(JSON.stringify(catalog, null, 2) + '\n')
  await writeFile(resolve(resolved,'wardrobe.json'),bytes,{flag:'wx'})
  return { digest: hash(bytes), actors: catalog.actors.length, bases: catalog.actors.length * FARM_WARDROBE_OUTFITS.length,
    splashes: assets.length - catalog.actors.length * FARM_WARDROBE_OUTFITS.length, gaps }
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  const [selectionFile, content, output, ...flags] = process.argv.slice(2)
  if (!selectionFile || !content || !output || flags.some(flag => !['--complete', '--resume'].includes(flag))) {
    throw new Error('Supply the wardrobe selection JSON, ordinary art content root, and new ignored output path.')
  }
  const input = await realpath(selectionFile)
  if (reserved.test(input)) throw new Error('Expected ordinary Farm selection data.')
  const selection = JSON.parse(await readFile(input,'utf8'))
  const result = await stageFarmWardrobe({ selection, content, output, complete: flags.includes('--complete'), resume: flags.includes('--resume') })
  console.log(JSON.stringify({ ...result, gaps: result.gaps.length }))
}
