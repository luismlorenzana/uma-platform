// Approved art, from an invented library to a game: what's bound, what's made smaller, what's held back, and what's counted.
import { createHash } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { artResolver, indexLayer, memoryFiles, openLayer } from '@luismlorenzana/uma-engine'
import sharp from 'sharp'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { check } from '../src/check.ts'
import { read, type Sources } from '../src/compile.ts'
import { coverage, firstRelease } from '../src/coverage.ts'
import type { Homes } from '../src/homes.ts'
import { makePictures, readCatalog, readShelf, slotOf, type ReadLibrary } from '../src/pictures.ts'
import { live, promote, release, type Store } from '../src/release.ts'
import { soul, writeHomes } from './homes.ts'

const folder = mkdtempSync(join(tmpdir(), 'pictures-')), OWNERS = { farm: [], quest: [], cyber: [] }
let homes: Homes, library: Map<string, Uint8Array>, readLibrary: ReadLibrary
const sha = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex')
/** A full-length picture of nobody: a head near the top of a tall sheet, on nothing or on a wall. */
async function picture(colour: string, wall = false) {
  const head = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1536"><circle cx="512" cy="190" r="120" fill="${colour}"/><rect x="392" y="320" width="240" height="1100" fill="${colour}"/></svg>`
  return new Uint8Array(await sharp({ create: { width: 1024, height: 1536, channels: 4, background: wall ? '#334' : { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([{ input: Buffer.from(head) }]).png().toBuffer())
}
const asset = (who: string, bytes: Uint8Array, outfit?: string, more: object = {}) => ({ actorId: who, name: 'Nobody', title: 'Base Art 1', path: `uma-farm/group-1/${who}/base-art/${sha(bytes)}.png`, sha256: sha(bytes), bytes: bytes.byteLength, width: 1024, height: 1536, ...(outfit && { outfit }), ...more })
const catalog = (assets: object[]) => ({ schemaVersion: 1, kind: 'canon-art-catalog', world: 'uma-farm', group: 'group-1', category: 'base-art', rosterRevision: 1, placementRevision: 1, assets })

beforeAll(async () => {
  homes = writeHomes(join(folder, 'homes'))
  library = new Map()
  const assets: object[] = [], put = (who: string, bytes: Uint8Array, outfit?: string) => { const a = asset(who, bytes, outfit); library.set(a.path, bytes); assets.push(a) }
  put(soul(1), await picture('#a33'), 'spring'); put(soul(1), await picture('#3a3', true), 'Farm Work'); put(soul(1), await picture('#33a'), 'swimsuit')
  put(soul(1), await picture('#aa3')); put(soul(2), await picture('#3aa'), 'spring'); put(soul(2), await picture('#a3a'), 'spring'); put(soul(90), await picture('#777'), 'spring')
  library.set('uma-farm/group-1/base-art/board-index.json', new TextEncoder().encode(JSON.stringify(catalog(assets))))
  readLibrary = async (path) => library.get(path)
})
afterAll(() => rmSync(folder, { recursive: true, force: true }))
const shelf = () => { const files = new Map<string, Uint8Array>(); return { files, store: { read: async (path) => files.get(path), add: async (more) => { for (const [path, bytes] of more) files.set(path, bytes) }, point: async (path, bytes) => { files.set(path, bytes) }, list: async () => new Set(files.keys()) } satisfies Store } }
const withPictures = async (): Promise<Sources> => {
  const sources = read('farm', homes), { approved } = await readShelf('farm', readLibrary)
  return { ...sources, pictures: await makePictures('farm', approved, readLibrary) }
}

describe('the library', () => {
  it('gives a slot to a picture that says its outfit, and never guesses for one that doesn’t', async () => {
    const { approved, unnamed, spare } = await readShelf('farm', readLibrary)
    expect(approved.map(({ slot }) => `${slot.subject} ${slot.look}`)).toEqual([`${soul(1)} spring`, `${soul(1)} workwear`, `${soul(1)} swimwear`, `${soul(2)} spring`, `${soul(90)} spring`])
    expect([unnamed, spare]).toEqual([1, 1])
  })
  it('stops at a catalog that points outside its own album', async () => {
    const bytes = await picture('#111')
    for (const path of [`uma-farm/group-1/${soul(2)}/base-art/${sha(bytes)}.png`, `uma-farm/group-1/${soul(1)}/base-art/../../x.png`, `other/${sha(bytes)}.png`]) expect(() => readCatalog(catalog([asset(soul(1), bytes, 'spring', { path })]), 'farm', 'group-1', 'base-art'), path).toThrow('outside its own album')
    expect(() => readCatalog({ ...catalog([]), world: 'uma-quest' }, 'farm', 'group-1', 'base-art')).toThrow("isn't a catalog")
  })
})

describe('the copies a phone loads', () => {
  it('are her approved picture made smaller, in her frame, with her head in it', async () => {
    const { index, files } = await withPictures().then(({ pictures }) => pictures!), spring = index.files[`portrait/${soul(1)}/spring/-`]!
    expect(Object.keys(index.files)).toEqual([`portrait/${soul(1)}/spring/-`, `portrait/${soul(1)}/swimwear/-`, `portrait/${soul(1)}/workwear/-`, `portrait/${soul(2)}/spring/-`, `portrait/${soul(90)}/spring/-`])
    expect([spring.width / spring.height, spring.small!.width / spring.small!.height]).toEqual([0.75, 0.75])
    expect(spring).toMatchObject({ cutout: true, small: { width: 264, height: 352 } })
    expect(spring.width).toBeLessThanOrEqual(1024)
    // One on a wall isn't a cut-out.
    expect(index.files[`portrait/${soul(1)}/workwear/-`]!.cutout).toBeUndefined()
    expect(files.get(spring.path)!.byteLength).toBeLessThan(120_000)
    const top = await sharp(files.get(spring.path)!).extract({ left: Math.round(spring.width / 2) - 5, top: Math.round(spring.height * 0.14) - 5, width: 10, height: 10 }).raw().toBuffer({ resolveWithObject: true })
    expect(top.data[0]).toBeGreaterThan(120)
    expect(library.has(`uma-farm/group-1/${soul(1)}/base-art/${spring.from}.png`)).toBe(true)
  })
  it('are never made from a picture that isn’t the approved one', async () => {
    const { approved } = await readShelf('farm', readLibrary)
    await expect(makePictures('farm', approved.slice(0, 1), async () => picture('#000'))).rejects.toThrow("isn't the picture that was approved")
    await expect(makePictures('farm', approved.slice(0, 1), async () => undefined)).rejects.toThrow('not in the library')
  })
})

describe('in a release', () => {
  it('pass the checks, arrive with the pack, and are what the game shows', async () => {
    const sources = await withPictures(), { files, store } = shelf()
    expect(await check(sources, OWNERS)).toEqual([])
    const done = await release(sources, store)
    expect(done.map(({ source }) => source)).toEqual(['stand-in', 'authored'])
    const layer = await openLayer((await live(store)).authored!, memoryFiles(files), 'farm'), art = artResolver([{ source: 'stand-in', find: (key) => ({ url: `drawn:${key}`, width: 3, height: 4 }) }, indexLayer((await layer.art())!, (path) => path)])
    const shown = art.resolve({ kind: 'portrait', subject: soul(1), look: 'winter', mood: 'happy' })
    expect(shown).toMatchObject({ source: 'authored', key: `portrait/${soul(1)}/spring/-`, signed: true })
    expect(files.has(shown.url) && files.has(shown.small!.url)).toBe(true)
    expect(art.resolve({ kind: 'portrait', subject: soul(3) })).toMatchObject({ source: 'stand-in' })
  })
  it('stay when the next release brings none, and go to production with the rest', async () => {
    const dev = shelf(), prod = shelf()
    await release(await withPictures(), dev.store)
    const before = (await live(dev.store)).authored
    await release(read('farm', homes), dev.store)
    expect((await live(dev.store)).authored).toEqual(before)
    await promote('farm', dev.store, prod.store, (await live(dev.store)).standIn!.release)
    expect([...prod.files.keys()].filter((path) => path.endsWith('.webp'))).toHaveLength(10)
  })
  it('already in production aren’t read from dev again when the next stand-in goes', async () => {
    const dev = shelf(), prod = shelf(), sources = read('farm', homes)
    await release(await withPictures(), dev.store)
    await promote('farm', dev.store, prod.store, (await live(dev.store)).standIn!.release)
    sources.standIn.push({ id: 'place/new', kind: 'place', source: 'stand-in', data: { name: 'Somewhere new' } })
    await release(sources, dev.store)
    const asked: string[] = [], counted: Store = { ...dev.store, read: async (path) => { asked.push(path); return dev.store.read(path) } }
    const done = await promote('farm', counted, prod.store, (await live(dev.store)).standIn!.release)
    expect(done.map(({ source, done: how }) => `${source} ${how}`)).toEqual(['stand-in released', 'authored already there'])
    expect(asked.filter((path) => path.endsWith('.webp'))).toEqual([])
    expect((await live(prod.store))).toEqual(await live(dev.store))
  })
  it('don’t go live when one is lost on the way', async () => {
    const { store, files } = shelf()
    await expect(release(await withPictures(), { ...store, add: async (more) => { const [lost] = [...more.keys()].filter((path) => path.endsWith('.webp')); await store.add(new Map([...more].filter(([path]) => path !== lost))) } })).rejects.toThrow("didn't arrive")
    expect(files.has('authored.json')).toBe(false)
  })
  it('are refused for somebody else, or in another shape', async () => {
    const sources = await withPictures(), [key, file] = Object.entries(sources.pictures!.index.files)[0]!
    const wrong = async (entry: Record<string, typeof file>) => (await check({ ...sources, pictures: { ...sources.pictures!, index: { ...sources.pictures!.index, files: entry } } }, OWNERS)).map(({ says }) => says)
    expect(await wrong({ 'portrait/somebody/spring/-': file })).toEqual(['is of nobody in this game'])
    expect((await wrong({ [key]: { ...file, width: 1024, height: 1536 } }))[0]).toContain('its frame is 525 × 700')
  })
})

describe('the coverage report', () => {
  it('counts the first release’s ten and their foes, and what no stand-in may fill', async () => {
    const { registers } = read('farm', homes), first = firstRelease(registers), library = await readShelf('farm', readLibrary), { rows, left, held, unnamed } = coverage('farm', first, library)
    expect([first.heroines.length, first.foes.length]).toEqual([10, 6])
    const portraits = rows.find(({ kind }) => kind === 'Portrait')!
    expect(portraits.approved).toBe(4)
    expect(rows.reduce((sum, { need, approved }) => sum + need - approved, 0)).toBe(left.length)
    expect(held).toContain('splash/title/-/-')
    expect(held).toContain(`splash/${soul(1)}/opening-2/-`)
    expect(unnamed).toBe(1)
    // Her whole road is asked for, dates and all.
    expect(left.some((key) => key.includes('date-1'))).toBe(true)
  })
})
