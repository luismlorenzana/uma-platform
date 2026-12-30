// The foes' pictures, from an invented Enemy Art board to a game: who's taken, who isn't, and what a phone gets (uma-farm#352).
import { createHash } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { check } from '../src/check.ts'
import { read, type Sources } from '../src/compile.ts'
import { addFoePictures, plainFoes, readFoeShelf } from '../src/foes.ts'
import type { Homes } from '../src/homes.ts'
import type { Pictures, ReadLibrary } from '../src/pictures.ts'
import { soul, writeHomes } from './homes.ts'

const folder = mkdtempSync(join(tmpdir(), 'foes-')), OWNERS = { farm: [], quest: [], cyber: [] }
let homes: Homes, sources: Sources, board: Map<string, Uint8Array>, slot: string
const readBoard: ReadLibrary = async (path) => board.get(path)
const sha = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex')
/** A battler of nobody: a shape standing on nothing, or on a wall. */
async function battler(colour: string, wall = false) {
  const shape = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="900"><circle cx="300" cy="160" r="110" fill="${colour}"/><rect x="200" y="280" width="200" height="600" fill="${colour}"/></svg>`
  return new Uint8Array(await sharp({ create: { width: 600, height: 900, channels: 4, background: wall ? '#334' : { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([{ input: Buffer.from(shape) }]).png().toBuffer())
}
const asset = (subject: string | undefined, bytes: Uint8Array, name = subject ?? 'nobody') => {
  const path = `uma-farm/base-art/images/${name.replace(/\./g, '-')}.${sha(bytes).slice(0, 16)}.png`
  board.set(path, bytes)
  return { actorId: name.replace(/\./g, '-'), name: 'Nobody', title: 'Base Art 1', ...(subject && { subject }), path, sha256: sha(bytes), bytes: bytes.byteLength, width: 600, height: 900 }
}
const publish = (assets: object[]) => board.set('uma-farm/base-art/index.json', new TextEncoder().encode(JSON.stringify({ schemaVersion: 1, kind: 'uma-art-catalog', assets })))
const empty = (): Pictures => ({ index: { schema: 1, game: 'farm', source: 'authored', files: {} }, files: new Map() })

beforeAll(async () => {
  homes = writeHomes(join(folder, 'homes'))
  sources = read('farm', homes)
  slot = sources.registers.foes[0]!.slot
  board = new Map()
  const [red, blue, gold] = await Promise.all(['#c33', '#36c', '#ca3'].map((colour) => battler(colour)))
  publish([asset('hollowborn-tempo', red!), asset('tide-coven-lieutenant', blue!), asset(slot, gold!), asset(soul(1), await battler('#3c3')), asset('nobody-at-all', await battler('#999')), asset(undefined, await battler('#777')), asset('hollowborn-tempo', await battler('#c63'), 'again')])
})
afterAll(() => rmSync(folder, { recursive: true, force: true }))

describe('the foes a game asks for by what they are', () => {
  it('are the Farm’s nineteen lost things and a coven woman of each rank in all ten covens', () => {
    const plain = plainFoes('farm')
    expect(plain).toHaveLength(19 + 30)
    expect(plain).toEqual(expect.arrayContaining(['hollowborn-leech', 'hollowborn-clock', 'storm-coven-queen', 'thorn-coven-lieutenant', 'radiance-coven-herald']))
    expect([...plainFoes('quest'), ...plainFoes('cyberpunk')]).toEqual([])
  })
})

describe('the Enemy Art board', () => {
  it('gives each foe her published picture by subject, and never one of a Heroine, of nobody, or a second', async () => {
    const shelf = await readFoeShelf('farm', readBoard, sources.registers.foes.map(({ slot }) => slot))
    expect(shelf.approved.map(({ slot }) => slot)).toEqual([{ kind: 'foe', subject: 'hollowborn-tempo' }, { kind: 'foe', subject: 'tide-coven-lieutenant' }, { kind: 'foe', subject: slot }])
    expect([shelf.unnamed, shelf.spare]).toEqual([3, 1])
  })
  it('is nothing until it’s published, and a catalog that isn’t one stops the build', async () => {
    expect(await readFoeShelf('quest', readBoard, [])).toEqual({ approved: [], unnamed: 0, spare: 0 })
    const wrong = (index: object, path = 'uma-farm/base-art/index.json') => readFoeShelf('farm', async (at) => (at === path ? new TextEncoder().encode(JSON.stringify(index)) : undefined), [])
    await expect(wrong({ schemaVersion: 1, kind: 'canon-art-catalog', assets: [] })).rejects.toThrow("isn't a catalog this tool knows")
    const bytes = await battler('#c33'), elsewhere = { ...asset('hollowborn-tempo', bytes), path: `uma-farm/group-1/x/base-art/${sha(bytes)}.png` }
    await expect(wrong({ schemaVersion: 1, kind: 'uma-art-catalog', assets: [elsewhere] })).rejects.toThrow('outside its own board')
  })
})

describe('a phone’s copy', () => {
  it('is the whole of her on nothing, in the battler’s frame, and passes the pack’s checks', async () => {
    const pictures = empty(), { approved } = await readFoeShelf('farm', readBoard, [slot])
    await addFoePictures(pictures, approved, readBoard)
    const files = pictures.index.files
    expect(Object.keys(files)).toEqual(['foe/hollowborn-tempo/-/-', `foe/${slot}/-/-`, 'foe/tide-coven-lieutenant/-/-'].sort())
    for (const [key, file] of Object.entries(files)) {
      expect([file.width, file.height, file.cutout], key).toEqual([600, 900, true])
      expect(file.from, key).toBe(approved.find(({ slot }) => key === `foe/${slot.subject}/-/-`)!.sha256)
      expect(sha(pictures.files.get(file.path)!), key).toBe(file.sha256)
    }
    expect(await check({ ...sources, pictures }, OWNERS)).toEqual([])
  })
  it('is refused on a wall, when it isn’t the approved picture, and in the pack when it’s of a Heroine or of nobody', async () => {
    const wall = await battler('#c33', true), [walled] = (await readFoeShelf('farm', async (path) => (path.endsWith('index.json') ? new TextEncoder().encode(JSON.stringify({ schemaVersion: 1, kind: 'uma-art-catalog', assets: [asset('hollowborn-relay', wall)] })) : board.get(path)), [])).approved
    await expect(addFoePictures(empty(), [walled!], readBoard)).rejects.toThrow('a foe stands on nothing')
    const { approved: [first] } = await readFoeShelf('farm', readBoard, [])
    await expect(addFoePictures(empty(), [{ ...first!, sha256: sha(wall) }], readBoard)).rejects.toThrow("isn't the picture that was approved")
    const pictures = empty()
    await addFoePictures(pictures, [first!], readBoard)
    const file = pictures.index.files['foe/hollowborn-tempo/-/-']!
    const says = async (key: string) => (await check({ ...sources, pictures: { ...pictures, index: { ...pictures.index, files: { [key]: file } } } }, OWNERS)).map(({ says }) => says)
    expect(await says(`foe/${soul(1)}/-/-`)).toEqual(['is a Heroine, and a Heroine is never a foe'])
    expect(await says('foe/nobody-at-all/-/-')).toEqual(['is of nobody in this game'])
  })
})
