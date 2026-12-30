import { createHash } from 'node:crypto'
import { DATE_LOOKS, ART_CATEGORIES, artId, parseArtObjectKey, verifyArtPair, verifyProfileCrop, type ArtAddress, type ProfileCrop } from '@uma-platform/art-library'
import { ABSENT, type BlobStore } from '../../store/blob-store'

const digest = (data: Uint8Array) => createHash('sha256').update(data).digest('hex')
const category = ART_CATEGORIES.map(c => c.id).join('|')
const ordinary = new RegExp(`^uma-[a-z-]+/group-[1-5]/(?:(?:${category})/[a-z0-9-]+|[a-z0-9-]+/(?:${category}))/[a-f0-9]{64}\\.(png|webp)$`)
const root = 'character-art/'
const relative = (key: string) => key.slice(root.length)
const indexOf = (game: string) => 'v2/' + game + '/index.json'

interface Entry {
  objectKey: string
  bytes: number
  width: number
  height: number
  baseSha256?: string
  profileCrop?: ProfileCrop
}

export interface Move extends Entry {
  source: string
  generation: string
}

function validate(game: string, entries: Entry[]) {
  const ids = new Map<string, string>()
  if (!entries.length) throw new Error('Empty selection')
  const assets = entries.map(({ objectKey, bytes, width, height, baseSha256, profileCrop }) => {
    const { address, sha256 } = parseArtObjectKey(objectKey)
    const id = artId(address)
    if (address.game !== game || ids.has(id) || objectKey.length > 300 ||
        ![bytes, width, height].every(n => Number.isSafeInteger(n) && n > 0)) throw new Error('Invalid or duplicate selection')
    if (profileCrop !== undefined) verifyProfileCrop(profileCrop, address.form, sha256, width, height)
    ids.set(id, sha256)
    return { objectKey, bytes, width, height, baseSha256, profileCrop, id, address, sha256 }
  })
  for (const { address, baseSha256 } of assets) {
    if (address.form !== 'splash') continue
    const base = { ...address, form: 'base' } as const
    verifyArtPair(base, address)
    if (!baseSha256 || ids.get(artId(base)) !== baseSha256) throw new Error('Missing or stale base approval')
  }
  return assets
}

export async function published(store: BlobStore, game: string) {
  const blob = await store.read(indexOf(game))
  if (!blob) return []
  const index = JSON.parse(Buffer.from(blob.bytes).toString())
  if (index.version !== 2 || index.game !== game || !Array.isArray(index.entries)) throw new Error('Invalid selection')
  return validate(game, index.entries)
}

export async function reconcile(store: BlobStore, game: string) {
  const entries = await published(store, game)
  const actual = new Set(await store.list('v2/' + game + '/'))
  actual.delete(indexOf(game))
  const images = entries.map(entry => {
    const path = relative(entry.objectKey)
    const available = actual.delete(path)
    return { ...entry, available, url: available ? '/api/character-art/v2-media/' + path : '' }
  })
  const extra: string[] = []
  for (const path of actual) {
    try {
      const key = root + path
      if (parseArtObjectKey(key).address.game === game) extra.push(key)
    } catch { /* Unknown files have no preview or public path. */ }
  }
  return { images, extra, invalid: actual.size - extra.length }
}

/** A reviewed move has a pinned current source. Prepare every object before switching the selection. */
export async function migrate(store: BlobStore, game: ArtAddress['game'], moves: Move[], mode: 'plan' | 'stage' | 'activate', expected: string) {
  if (!moves.length || !['plan', 'stage', 'activate'].includes(mode)) throw new Error('Empty or unknown migration')
  const rows = validate(game, moves)
  if (mode === 'activate') {
    const selected = new Set(rows.map(row => row.id))
    const paired = new Set(rows.filter(row => row.address.section === 'date').map(row => row.address.subject))
    for (const subject of paired) for (const slot of DATE_LOOKS) {
      if (!selected.has(artId({ game, subject, section: 'date', slot, form: 'splash' }))) throw new Error('Incomplete date set')
    }
  }
  const index = indexOf(game)
  const prior = await store.read(index)
  const data = Buffer.from(JSON.stringify({ version: 2, game, entries: rows }))
  const unchanged = prior && digest(prior.bytes) === digest(data)
  if (!unchanged && (prior?.generation ?? ABSENT) !== expected) throw new Error('Catalog changed')
  const sources = new Map<string, string>()
  let missing = 0
  for (const [i, row] of rows.entries()) {
    const { source, generation } = moves[i]!
    const parts = source.split('/')
    const subject = row.address.subject
    const oldSubject = parts[2] && ART_CATEGORIES.some(c => c.id === parts[2]) ? parts[3] : parts[2]
    const reviewed = source === relative(row.objectKey)
    if ((!reviewed && (!source.startsWith(game + '/group-') || !ordinary.test(source) || oldSubject !== subject ||
      !source.endsWith('/' + row.sha256 + '.' + parseArtObjectKey(row.objectKey).format))) ||
      (sources.has(source) && sources.get(source) !== generation)) throw new Error('Unverified legacy source')
    sources.set(source, generation)
    const file = await store.read(source)
    if (!file || file.generation !== generation || file.bytes.length !== row.bytes || digest(file.bytes) !== row.sha256) throw new Error('Source changed')
    const key = relative(row.objectKey)
    let target = await store.read(key)
    if (!target) {
      missing++
      if (mode === 'plan') continue
      if (mode === 'activate') throw new Error('Stage the complete selection first')
      await store.write(key, file.bytes, ABSENT)
      target = await store.read(key)
    }
    if (!target || target.bytes.length !== row.bytes || digest(target.bytes) !== row.sha256) throw new Error('Object conflict')
  }
  if (mode === 'activate' && !unchanged && !await store.write(index, data, expected)) throw new Error('Catalog changed')
  return { total: rows.length, missing, unchanged: !!unchanged }
}
export async function selectedMedia(store: BlobStore, path: string) {
  let parsed
  try { parsed = parseArtObjectKey(root + path) } catch { return null }
  const active = await published(store, parsed.address.game)
  const entry = active.find(a => a.objectKey === root + path)
  if (!entry) return null
  const file = await store.read(path)
  return file && file.bytes.length === entry.bytes && digest(file.bytes) === parsed.sha256 ? file.bytes : null
}
