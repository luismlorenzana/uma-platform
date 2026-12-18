import { createHash } from 'node:crypto'
import { readFile, realpath } from 'node:fs/promises'
import { isAbsolute, join, relative, sep } from 'node:path'

const lanes = [
  ['characters', 'uma', /^characters\/[a-z0-9-]+$/],
  ['bosses', 'human', /^enemies\/cast\/tier-[1-9][0-9]*\/[a-z0-9-]+\/[a-z0-9-]+$/],
  ...(['elf', 'tiefling', 'aasimar'] as const).map((lane, i) => [
    (['elves', 'tieflings', 'aasimar'] as const)[i]!, lane, /^enemies\/lieutenants\/cast\/tier-[1-9][0-9]*\/[a-z0-9-]+\/[a-z0-9-]+$/,
  ] as const),
] as const

const idPattern = /^[a-z0-9][a-z0-9-]{0,99}$/
const neutralOutfits = new Set(['neutral-villager-base', 'quest-villager-base'])
const reserved = /(?:^|\/)(?:owner-private|owner-only|private-variants|private-art-outbox|art-private)(?:\/|$)|\.private\./i
const pngSignature = '89504e470d0a1a0a'
const hash = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex')
const object = (value: unknown): Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? value as Record<string, unknown> : {}
const records = (value: unknown) => Array.isArray(value) ? value.map(object) : []

function safe(relativePath: string) {
  if (reserved.test(relativePath) || !relativePath.split('/').every((part) => /^[a-z0-9][a-z0-9._-]*$/i.test(part))) {
    throw new Error('Unexpected path in the Quest portrait source.')
  }
}

/** Read only normal Character Art folders listed in the current ranked album index. */
export async function buildQuestPortraitPack(root: string, crop: (png: Uint8Array, closeUp: true) => Promise<Uint8Array>) {
  const physicalRoot = await realpath(root)
  if (reserved.test(physicalRoot.split(sep).join('/'))) throw new Error('Expected a normal Quest authoring folder.')
  const read = async (file: string) => {
    safe(file)
    const path = await realpath(join(physicalRoot, file))
    const fromRoot = relative(physicalRoot, path)
    if (!fromRoot || isAbsolute(fromRoot) || fromRoot.startsWith('..')) throw new Error('Quest portrait source is outside its album.')
    safe(fromRoot.split(sep).join('/'))
    return readFile(path)
  }
  const readJson = async (file: string) => {
    try { return object(JSON.parse((await read(file)).toString('utf8').replace(/^\uFEFF/, ''))) }
    catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') return {}; throw error }
  }
  const albums = await readJson('cast/ranker-albums.json')
  if (albums.schemaVersion !== 1 || albums.kind !== 'ranker-albums' || typeof albums.revision !== 'number' || !Number.isSafeInteger(albums.revision)) {
    throw new Error('Expected the current ranked Quest album index.')
  }
  const portraits: { identity: string; lane: typeof lanes[number][1]; path: string; sourceSha256: string }[] = []
  const images = new Map<string, Uint8Array>()
  const seen = new Set<string>()
  for (const [album, lane, folderPattern] of lanes) {
    const members = records(object(albums.albums)[album])
    if (!members.length) throw new Error('The Quest album index must include all five lanes.')
    for (const { identity, folder } of members) {
      if (typeof identity !== 'string' || !idPattern.test(identity) || typeof folder !== 'string' || !folderPattern.test(folder) || seen.has(identity)) {
        throw new Error('Invalid or repeated identity in ranked Quest albums.')
      }
      seen.add(identity)
      const actor = await readJson(`${folder}/character.json`)
      if (String(actor.id) !== identity) throw new Error('Quest album and character identities do not match.')
      const { activeVersion } = await readJson(`${folder}/active-study.json`)
      if (activeVersion === undefined) continue
      if (typeof activeVersion !== 'string' || !/^v\d+$/.test(activeVersion)) throw new Error('Invalid Quest character study version.')
      const study = `${folder}/${activeVersion}`
      const manifest = await readJson(`${study}/manifest.json`)
      const approved = records(manifest.fullBodyAssets).filter((item) => typeof item.outfit === 'string' && neutralOutfits.has(item.outfit) &&
        object(item.approval).status === 'approved' && object(item.approval).by === 'owner')
      if (approved.length > 1) throw new Error('A Quest identity has multiple approved neutral bases in its active study.')
      const asset = approved[0]
      if (!asset) continue
      if (typeof asset.image !== 'string' || !asset.image.endsWith('.png') ||
        typeof asset.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(asset.sha256)) throw new Error('Invalid approved Quest neutral image metadata.')
      const png = await read(`${study}/${asset.image}`)
      if (png.length < 24 || png.subarray(0, 8).toString('hex') !== pngSignature ||
        png.readUInt32BE(16) !== asset.width || png.readUInt32BE(20) !== asset.height || hash(png) !== asset.sha256) {
        throw new Error('An approved Quest neutral image failed verification.')
      }
      const bytes = await crop(png, true)
      const path = `quest-portraits/images/neutral.${hash(bytes)}.webp`
      images.set(path, bytes)
      portraits.push({ identity, lane, path, sourceSha256: asset.sha256 })
    }
  }
  return { index: { schemaVersion: 1, kind: 'quest-ranker-portraits', sourceRevision: albums.revision, portraits }, images }
}
