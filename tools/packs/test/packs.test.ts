// The whole way, on an invented canon and story home: read, compile, check, release to a bucket that's a map, and play offline.
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ContentTrouble, GAMES, openLayer, openLibrary, type Game, type Piece } from '@luismlorenzana/uma-engine'
import { openContent, type PackChoice } from '@luismlorenzana/uma-engine/device'
import { MAPS, type Calendar } from '@luismlorenzana/uma-life'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { authoredPieces, releasedText } from '../src/books.ts'
import { calendarFrom } from '../src/calendar.ts'
import { check } from '../src/check.ts'
import { build, counts, read, type Sources } from '../src/compile.ts'
import type { Homes } from '../src/homes.ts'
import { readRegisters } from '../src/registers.ts'
import { live, promote, readBack, release, type Store } from '../src/release.ts'
import { secret, soul, writeHomes } from './homes.ts'

const folder = mkdtempSync(join(tmpdir(), 'packs-'))
let homes: Homes
beforeAll(() => { homes = writeHomes(join(folder, 'one')) })
afterAll(() => rmSync(folder, { recursive: true, force: true }))
const OWNERS = { farm: ['Farmish'], quest: ['Questish'], cyber: ['Neonish'] }
const put = (file: string, value: unknown) => { mkdirSync(join(file, '..'), { recursive: true }); writeFileSync(file, typeof value === 'string' ? value : JSON.stringify(value)) }

/** A bucket in memory. Files named by their hash are never written twice, as on the real one. */
function shelf() {
  const files = new Map<string, Uint8Array>(), wrote: string[] = []
  const store: Store = {
    read: async (path) => files.get(path),
    add: async (more) => { for (const [path, bytes] of more) if (!files.has(path)) { files.set(path, bytes); wrote.push(path) } },
    point: async (path, bytes) => { files.set(path, bytes); wrote.push(path) },
    list: async () => new Set(files.keys()),
  }
  return { store, files, wrote }
}

describe.each(GAMES)('%s', (game) => {
  it('puts one shape on three books’ registers, and takes nothing else from them', () => {
    const { people, parties, pairs, homes: places, foes, last } = readRegisters(game, homes)
    expect([people.length, parties.length, pairs.length, places.length, foes.length, last!.length]).toEqual([200, 40, 20, 5, 90, 5])
    expect(parties[0]).toMatchObject({ n: 1, pair: 1, wave: 1, members: [soul(3), soul(1), soul(2), soul(4), soul(5)], lieutenant: 'first.outer.lieutenant-1' })
    expect(parties[1]).toMatchObject({ n: 2, pair: 1, lieutenant: 'first.inner.lieutenant-1' })
    expect(pairs.every(({ herald }) => herald?.includes('herald'))).toBe(true)
    expect(places.every(({ herald, queens }) => herald?.endsWith('inner.herald-3') && queens!.length === 2)).toBe(true)
    expect(people[0]!.more!.ties).toEqual([soul(9)])
    expect(JSON.stringify([people, parties, pairs, places, foes])).not.toContain(secret)
  })

  it('carries how everybody fights, from the register and from the sheets', () => {
    const { standIn, sheets } = read(game, homes), of = (id: string) => standIn.find((piece) => piece.id === id)
    expect(sheets).toEqual({ problems: [], heroines: 1, foes: { farm: 90, quest: 1, cyberpunk: 0 }[game] })
    expect(of(`sheet/${soul(1)}`)).toMatchObject({ kind: 'sheet', data: { farm: { habit: 'held' }, quest: { manner: 'sly' }, cyberpunk: { signature: { twist: 'mend' } } }[game] })
    if (game === 'farm') expect([of('foe/first.outer.queen/sheet'), of('foe/first.outer.herald-1/sheet')]).toMatchObject([{ kind: 'lead', data: { coven: 'wind', rank: 'queen', other: 'wind' } }, { data: { twist: 'double' } }])
    if (game === 'quest') expect(of('foe-sheet/first.outer.queen')).toMatchObject({ kind: 'foe-sheet', data: { fate: 'waits' } })
  })

  it('compiles and passes every check, the same bytes every time', async () => {
    const sources = read(game, homes)
    expect(await check(sources, OWNERS)).toEqual([])
    const { standIn, authored } = await build(sources)
    expect(authored).toBeUndefined()
    expect((await build(read(game, homes))).standIn.ref).toEqual(standIn.ref)
    expect([...standIn.files.values()].some((bytes) => new TextDecoder().decode(bytes).includes(secret))).toBe(false)
    expect(counts(sources)).toMatchObject({ heroines: 200, parties: 40, foes: 90, authored: 0, festivals: { have: 1 } })
    expect(counts(sources).golden.filter(({ have, of }) => have < of)).toEqual([])
  })

  it('releases to dev, reads it back, and a game plays all of it offline after one launch', async () => {
    const { store, files, wrote } = shelf(), sources = read(game, homes)
    const [done] = await release(sources, store)
    expect(done).toMatchObject({ source: 'stand-in', done: 'released' })
    // The pointer moved last.
    expect(wrote.at(-1)).toBe('stand-in.json')
    expect((await readBack(store, game, done!.ref)).parts).toBeGreaterThan(40)
    // The same words again send nothing.
    const before = wrote.length
    expect((await release(sources, store))[0]).toMatchObject({ done: 'already there' })
    expect(wrote).toHaveLength(before)

    // One launch with a signal, then none.
    const phone = new Map<string, Uint8Array>(); let online = true
    const memory = { packs: undefined as PackChoice | undefined, get: async () => memory.packs, put: async (packs: PackChoice) => { memory.packs = packs } }
    const file = async (path: string) => { const kept = phone.get(path) ?? (online ? files.get(path) : undefined); if (!kept) throw new ContentTrouble(path, online ? 'missing' : 'offline'); phone.set(path, kept); return kept }
    const none = { ref: { release: 'none', sha256: '0'.repeat(64) }, read: async () => { throw new Error('the invented pack was opened') } }
    await (await openContent(game, file, none, { memory })).keep()
    online = false
    const { library, sample } = await openContent(game, file, none, { memory })
    expect(sample).toBe(false)
    expect(library.heroines()).toHaveLength(200)
    // A new game starts with any of the first two parties, and the other hundred and ninety are there to meet.
    expect([...library.released()].sort()).toEqual(Array.from({ length: 10 }, (_, i) => soul(i + 1)))
    expect(await library.find(`heroine/${soul(200)}/opening-1`, 'scene')).toBeDefined()
    expect(await library.find('party/40/chat/five/1', 'scene')).toBeDefined()
    const calendar = (await library.find('calendar/year', 'calendar'))?.data
    expect(calendar?.festivals.filter((f) => !f.small)).toHaveLength(4)
    expect(calendar?.years).toEqual({
      farm: { before: 'the Nuv', after: '', offset: 2, format: 'since' },
      quest: { before: 'the Wex', after: 'the Hurn', offset: 4, afterWhen: 'two lamps meet, and both stay lit' },
      cyberpunk: { before: 'Zelm Year', after: '', offset: 1, format: 'prefix' },
    }[game])
  })
})

describe('her road', () => {
  it.each(['farm', 'quest', 'cyberpunk'] as const)('%s: is whole for every one of the two hundred, with nothing to open it', async (game) => {
    const sources = read(game, homes), { standIn } = await build(sources), library = openLibrary(await openLayer(standIn.ref, async (path) => standIn.files.get(path)!, game), undefined)
    await library.meet()
    const whole = sources.standIn.filter(({ id }) => id.startsWith('heroine/anyone/')).map(({ id }) => id.slice('heroine/anyone/'.length)).sort()
    expect(whole).toEqual(expect.arrayContaining(['met', 'courtship', 'date/1/night', 'date/7/morning', 'true-love', 'ending', 'after/1']))
    expect(library.heroines()).toHaveLength(200)
    for (const her of library.heroines()) expect((await library.list(`heroine/${her}`)).map(({ id }) => id.slice(`heroine/${her}/`.length)).sort(), her).toEqual(whole)
    expect(await library.find(`heroine/${soul(200)}/true-love`, 'scene')).toMatchObject({ heroine: soul(200) })
  })
  it('stops the release when any of it is missing', async () => {
    const sources = read('farm', homes)
    sources.standIn = sources.standIn.filter(({ id }) => !/^heroine\/anyone[^/]*\/courtship$/.test(id))
    const found = (await check(sources, OWNERS)).filter(({ rule }) => rule === 'road')
    expect(found).toHaveLength(200); expect(found[0]!.says).toBe('has no courtship')
  })
})

describe('what stops a release', () => {
  const wrong = async (game: Game, change: (sources: Sources) => void) => { const sources = read(game, homes); change(sources); return (await check(sources, OWNERS)).map(({ rule, piece }) => `${rule} ${piece}`) }
  const add = (piece: Partial<Piece> & { id: string }) => (sources: Sources) => { sources.standIn.push({ kind: 'place', source: 'stand-in', data: { name: 'A place' }, ...piece } as Piece) }
  it('another game’s name', async () => {
    expect(await wrong('farm', add({ id: 'place/odd', data: { name: 'The Neonish bar' } }))).toEqual(['name place/odd'])
    expect(await wrong('farm', add({ id: 'place/odd', data: { name: 'The Farmish bar' } }))).toEqual([])
  })
  it('and never a Heroine’s own, whoever says it', async () => {
    const sources = read('farm', homes), [first] = sources.registers.people[0]!.name.split(' ')
    add({ id: 'place/odd', data: { name: `${first}’s bar` } })(sources)
    expect(await check(sources, { ...OWNERS, cyber: [...OWNERS.cyber, first!] })).toEqual([])
  })
  it('words nobody in the game would say, and never a pack of cards', async () => {
    for (const name of ['Go to heroine/mara/met now', 'A TODO for later', 'The stand-in bar', 'A visitsLeft sort of day']) expect(await wrong('farm', add({ id: 'place/odd', data: { name } }))).toEqual(['words place/odd'])
    expect(await wrong('farm', add({ id: 'place/odd', data: { name: 'A pack of cards in the coin slot' } }))).toEqual([])
  })
  it('a fair for a festival nobody keeps', async () => {
    const [fair] = read('farm', homes).standIn.filter(({ kind }) => kind === 'fair')
    expect(fair?.id).toBe('fair/lantern-night')
    expect(await wrong('farm', (sources) => { sources.standIn.push({ ...fair!, id: 'fair/no-such-day' } as Piece) })).toEqual(['fair fair/no-such-day'])
  })
  it('a private field, even in a kind that has one of that name', async () => {
    const [fair] = read('farm', homes).standIn.filter(({ kind }) => kind === 'fair')
    expect(await wrong('farm', (sources) => { sources.standIn = sources.standIn.map((piece) => (piece.id === fair!.id ? { ...piece, data: { ...(piece.data as object), board: 'x' } } as never : piece)) })).toEqual(['private fair/lantern-night'])
    expect(await wrong('farm', add({ id: 'place/odd', data: { name: 'A place', picks: ['x'] } as never }))).toEqual(['private place/odd'])
  })
  it('a field no pack may have', async () => { expect(await wrong('farm', add({ id: 'place/odd', data: { name: 'A place', board: 'x' } as never }))).toEqual(['private place/odd']) })
  it('a reference that leads nowhere', async () => {
    expect(await wrong('farm', (sources) => { sources.standIn = sources.standIn.filter(({ id }) => id !== 'party/1/strike/hook') })).toEqual(['reference party/1/strike'])
  })
  it('a Heroine with no road', async () => {
    const found = await wrong('farm', (sources) => { sources.standIn = sources.standIn.filter(({ id }) => id !== 'heroine/anyone/gathering') })
    expect(found).toHaveLength(200)
    expect(found[0]).toMatch(/^road /)
  })
  it('a battle sheet of nobody, with a hole in it, or with more than the rules read', async () => {
    const there = writeHomes(join(folder, 'sheets')), file = join(there.story, 'books/quest/book/registers/sheets.json'), whole = { way: 'a', arm: 'b', art: 'c', gift: 'd', manner: 'e', lean: 'f' }
    put(file, { sheets: { somebody: whole, [soul(2)]: { ...whole, lean: undefined }, [soul(3)]: { ...whole, pick: secret } } })
    const sources = read('quest', there)
    expect((await check(sources, OWNERS)).map(({ rule, piece, says }) => `${rule} ${piece} ${says}`)).toEqual(['sheet sheet/somebody is of nobody in this game', `sheet sheet/${soul(2)} has no lean`, `sheet sheet/${soul(3)} says pick, which no rule reads`])
    expect(JSON.stringify(sources.standIn)).not.toContain(secret)
  })
  it('a golden text that breaks a rule', async () => {
    expect(await wrong('farm', (sources) => { const met = sources.road.pieces.find(({ id }) => id === 'met')!; met.scene.steps.push({ narrate: 'That girl is here.' }) })).toContain('golden met')
  })
})

describe('a book’s accepted text', () => {
  const text = '{"words":"invented"}', sha256 = createHash('sha256').update(text).digest('hex')
  const accepted = (where: string, receipt: object, words = text) => {
    const there = writeHomes(join(folder, where)), book = join(there.story, 'books/farm/book')
    put(join(book, 'text/one.json'), words); put(join(book, 'text/two.json'), text)
    put(join(book, 'kit/slices/first.json'), { status: 'accepted', pieces: [{ id: 'one', path: 'text/one.json', sha256 }], ...receipt })
    return there
  }
  it('is what a receipt accepts, and nothing beside it', () => {
    expect(releasedText('farm', homes)).toEqual([])
    expect(releasedText('farm', accepted('receipt', {})).map(({ id }) => id)).toEqual(['one'])
    expect(releasedText('farm', accepted('old', { status: 'superseded' }))).toEqual([])
  })
  it('is refused once it’s changed, or once it isn’t there', () => {
    expect(() => releasedText('farm', accepted('changed', {}, 'other words'))).toThrow('has changed since')
    expect(() => releasedText('farm', accepted('gone', { pieces: [{ id: 'x', path: 'text/none.json', sha256 }] }))).toThrow("isn't there")
    expect(() => releasedText('farm', accepted('outside', { pieces: [{ id: 'x', path: '../../../../canon/registers/heroines.json', sha256 }] }))).toThrow("isn't there")
  })
  it('cannot widen a field receipt to the rest of the file', () => {
    const there = accepted('field', { pieces: [{ id: 'one', path: 'text/one.json', sha256, selector: '/words' }] })
    expect(releasedText('farm', there)[0]).toMatchObject({ selector: '/words' })
    expect(() => authoredPieces('farm', there, { farm: () => [] })).toThrow('Field approvals')
  })
  it('never waits quietly for a reader, and is its own layer once it has one', async () => {
    const there = accepted('reader', {})
    expect(() => authoredPieces('farm', there, {})).toThrow("can't read this book's format yet")
    const pieces = authoredPieces('farm', there, { farm: (released) => released.map(({ id }): Piece => ({ id: `party/1/${id}`, kind: 'scene', source: 'authored', data: { title: 'T', place: 'here', cast: [], steps: [{ narrate: 'Accepted.' }] } })) })
    const sources = { ...read('farm', homes), authored: pieces }, { store } = shelf()
    expect(await check(sources, OWNERS)).toEqual([])
    const held = { ...sources, unread: [{ kind: 'Unbound scene', count: 1 }] }
    await expect(release(held, store)).rejects.toThrow('Resolve held book mappings')
    await expect(release({ ...held, authored: [] }, store)).rejects.toThrow('Resolve held book mappings')
    expect((await release(sources, store)).map(({ source }) => source)).toEqual(['stand-in', 'authored'])
    await expect(release({ ...sources, authored: [] }, store)).rejects.toThrow('Taking a layer away')
  })
})

describe('going live', () => {
  it('names the release before it, so a save can follow', async () => {
    const { store } = shelf(), sources = read('farm', homes)
    await release(sources, store)
    const first = (await live(store)).standIn!
    sources.standIn.push({ id: 'place/new', kind: 'place', source: 'stand-in', data: { name: 'Somewhere new' } })
    await release(sources, store)
    const now = (await live(store)).standIn!, manifest = JSON.parse(new TextDecoder().decode(await store.read(`packs/${now.release}.${now.sha256}.json`)))
    expect(now.release).not.toBe(first.release)
    expect(manifest.previous).toEqual(first)
  })
  it('never points at a pack that didn’t arrive whole', async () => {
    const { store, files } = shelf()
    const lossy: Store = { ...store, add: async (more) => { const [lost] = [...more.keys()].filter((path) => path.startsWith('files/')); await store.add(new Map([...more].filter(([path]) => path !== lost))) } }
    await expect(release(read('farm', homes), lossy)).rejects.toThrow("isn't there")
    expect(files.has('stand-in.json')).toBe(false)
  })
  it('gives production what dev has, once it’s the one that was looked at', async () => {
    const dev = shelf(), prod = shelf()
    await expect(promote('farm', dev.store, prod.store, 'x')).rejects.toThrow('nothing on dev')
    const [{ ref } = { ref: undefined! }] = await release(read('farm', homes), dev.store)
    await expect(promote('farm', dev.store, prod.store, 'another')).rejects.toThrow('Look at that one first')
    expect(await promote('farm', dev.store, prod.store, ref.release)).toMatchObject([{ ref, done: 'released' }])
    expect([...prod.files.keys()].sort()).toEqual([...dev.files.keys()].sort())
  })
})

describe('map place names', () => {
  it('packs the names of the five Farm walks and four city destinations', async () => {
    const there = writeHomes(join(folder, 'farm-map-names'))
    const register = join(there.story, 'books/farm/book/registers/places.json')
    put(register, { places: [] })
    const without = counts(read('farm', there)).unnamed
    const ids = [...MAPS.farm.areas.map(({ id }) => `${id}-farm`), 'city-house', 'city-upstairs', 'city-yard', 'city-radio']
    const places = ids.map((id, i) => ({ id, name: `Velkin ${i + 1}` }))
    put(register, { places: [...places, { id: 'vrelt-farm', name: 'Vrelt' }] })
    const sources = read('farm', there), { standIn } = await build(sources)
    expect(counts(sources).unnamed).toBe(without - 9)
    const library = openLibrary(await openLayer(standIn.ref, async (path) => standIn.files.get(path)!, 'farm'), undefined)
    for (const { id, name } of places) expect(await library.place(id)).toEqual({ name })
    expect(await library.place('vrelt-farm')).toBeUndefined()
  })

  it.each(['quest', 'cyberpunk'] as const)('reads only map IDs named by the %s register', async (game) => {
    const there = writeHomes(join(folder, `${game}-map-names`))
    const id = MAPS[game].areas[0]!.spots[0]!.id, before = read(game, there)
    expect(before.standIn.find((piece) => piece.id === `place/${id}`)).toBeUndefined()
    put(join(there.story, 'books', game, 'book/registers/places.json'), {
      places: [{ id, name: 'Nelmor' }, { id: 'vrelt', name: 'Vrelt' }],
    })
    const sources = read(game, there), { standIn } = await build(sources)
    expect(counts(sources).unnamed).toBe(counts(before).unnamed - 1)
    const library = openLibrary(await openLayer(standIn.ref, async (path) => standIn.files.get(path)!, game), undefined)
    expect(await library.place(id)).toEqual({ name: 'Nelmor' })
    expect(await library.place('vrelt')).toBeUndefined()
  })
})

describe('the canon’s calendar', () => {
  it('gives each game its own words, and its festivals their days', () => {
    const quest = read('quest', homes).standIn.find(({ id }) => id === 'calendar/year')!.data
    expect(quest).toMatchObject({ seasons: ['Bud', 'Leaf', 'Seed', 'Frost'], parts: { first: 'Early', second: 'Midday', evening: 'Late' } })
    expect((quest as Calendar).festivals).toEqual([
      { id: 'crown-day', name: 'Somebody’s Hat Day', season: 0, day: 2 }, { id: 'tourney-of-five', name: 'The Race of Five', season: 1, day: 9 },
      { id: 'harvest-oath', name: 'The Big Lunch', season: 2, day: 11 }, { id: 'veilnight', name: 'Sockmas', season: 3, day: 30 },
      // One of the homes' days is a big one already.
      { id: 'nobodys-hat-day', name: 'Nobody’s Hat Day', season: 1, day: 6, small: true }, { id: 'the-middles-hat-day', name: 'The Middle’s Hat Day', season: 3, day: 12, small: true }])
    expect((read('farm', homes).standIn.find(({ id }) => id === 'calendar/year')!.data as Calendar).festivals.slice(4).map((f) => [f.name, f.season, f.day, f.small])).toEqual([
      ['The Spoon Table', 1, 26, true], ['The Sock and Button Show', 2, 8, true], ['Here Day', 0, 9, true], ['There Day', 1, 4, true], ['Yonder Day', 2, 16, true]])
    expect(read('farm', homes).standIn.find(({ id }) => id === 'place/observatory')?.data).toEqual({ name: 'The looking tower' })
  })
  it('stops when the canon’s table says something else', () => {
    expect(() => calendarFrom('quest', '| **The seasons** | **A**, **B**, **C** and **D** |\n| **The big festivals** | One Day (A 2) |')).toThrow('one big festival a season')
    expect(() => calendarFrom('quest', '| **The seasons** | **A**, **B**, **C** and **D** |\n| **The big festivals** | One (A 2), Two (B 2), Three (C 2) and Four (D 2) |\n| **The smaller ones** | Five (E 2) |')).toThrow('Five is in a season')
  })
  it('names the unreadable or missing year row without quoting it', () => {
    const festivals = '| **The big festivals** | One (Spring 2), Two (Summer 2), Three (Autumn 2) and Four (Winter 2) |'
    for (const years of ['', '\n| **The years** | A Zare ticks twice |']) {
      expect(() => calendarFrom('farm', festivals + years)).toThrow('cannot read the years row in games/farm/hub.md')
    }
  })
})
