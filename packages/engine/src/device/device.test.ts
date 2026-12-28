import 'fake-indexeddb/auto'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { buildPack, createRules, memoryFiles, SaveTrouble, story, tiersEarned, type CloudSave, type Module, type Piece, type StoryState } from '../index.js'
import { apiCloud, apiFiles, createSession, deviceId, GameDatabase, GUEST, openContent, openDatabase, openStore, type Cloud, type PackChoice, type Session, type SessionOptions } from './index.js'

const player = { name: 'Rook' } as const
const met = (source: Piece['source'], last: string): Piece<'scene'> => ({
  id: 'heroine/mara/met', kind: 'scene', source, heroine: 'mara', data: { title: 'The bridge', place: 'here', cast: ['mara'], steps: [
    { say: 'her', line: 'One.' }, { say: 'her', line: 'Two.' },
    { choice: 'stay', options: [{ id: 'yes', label: 'Stay.', then: [{ earn: 'tier/met' }, { say: 'her', line: last }] }, { id: 'no', label: 'Go.' }] }] },
})
const fight: Piece<'scene'> = { id: 'heroine/mara/fight', kind: 'scene', source: 'stand-in', heroine: 'mara', data: { title: 'Fight', place: 'here', cast: ['mara'], steps: [
  { battle: 'alley', won: [{ narrate: 'Quiet.' }] }] } }
const mara: Piece = { id: 'person/mara', kind: 'person', source: 'stand-in', data: { name: 'Mara' } }
const days: Module<{ day: number }, { type: 'days/sleep' }> = { id: 'days', version: 1, start: () => ({ day: 1 }), apply: (s) => ({ state: { day: s.day + 1 } }), tell: (s) => `Day ${s.day}` }
const rules = createRules('farm', [story, days])
const sleep = { type: 'days/sleep' }

const standIn = await buildPack({ game: 'farm', source: 'stand-in', release: 's1', pieces: [mara, met('stand-in', 'Stand-in end.'), fight] })
const authored = await buildPack({ game: 'farm', source: 'authored', release: 'a1', pieces: [met('authored', 'Real end.')] })
const sample = { ref: standIn.ref, read: memoryFiles(standIn.files) }
const content = async (real = false) => openContent('farm', memoryFiles(standIn.files, ...(real ? [authored.files] : [])), sample)

let made = 0
const open: { close(): void }[] = []
afterEach(() => { for (const s of open.splice(0)) s.close() })
async function phone(o: Partial<SessionOptions> & { db?: GameDatabase; real?: boolean } = {}) {
  const db = o.db ?? new GameDatabase('farm', `test-${made++}`)
  const { library, pins } = await content(o.real)
  const session = createSession({ rules, store: openStore(db, 'me'), owner: 'me', device: `phone-${made}`, library, pins, quiet: 1_000_000, ...o })
  open.push(session)
  await session.open()
  return { session, db }
}
/** A server that keeps one save, like the real route. */
function server() {
  let now: CloudSave = { revision: 0, device: '', save: null }
  const cloud = {
    offline: false, puts: 0,
    get: async () => { if (cloud.offline) throw new Error('offline'); return structuredClone(now) },
    put: async (next: CloudSave) => {
      if (cloud.offline) throw new Error('offline')
      cloud.puts++
      if (next.revision !== now.revision) return null
      now = structuredClone({ ...next, revision: now.revision + 1 })
      return structuredClone(now)
    },
  }
  return cloud satisfies Cloud & Record<string, unknown>
}
const day = (s: Session) => (s.view().save!.state.days as { day: number }).day
const storyOf = (s: Session) => s.view().save!.state.story as StoryState

describe('opening the device', () => {

  it('keeps progress and only the name when an earlier save comes from the phone or the cloud', async () => {
    const { session, db } = await phone()
    session.begin(player)
    session.send(sleep)
    await session.settled()
    const good = session.view().save!
    session.close()
    const old = { ...good, player: { ...player, pronouns: 'she' } }
    const store = openStore(db, 'me')
    await store.write(good, old)
    const { session: local } = await phone({ db })
    expect(local.view().save).toEqual(good)
    local.send(sleep)
    await local.settled()
    expect((await store.load())!.save.player).toEqual(player)
    expect(day(local)).toBe(3)

    const cloud = server()
    await cloud.put({ revision: 0, device: 'tablet', save: old })
    const { session: restored, db: second } = await phone({ cloud })
    await restored.sync()
    expect(restored.view().save?.player).toEqual(player)
    expect(day(restored)).toBe(2)
    restored.send(sleep)
    await restored.settled()
    await restored.sync()
    expect((await openStore(second, 'me').load())!.save.player).toEqual(player)
    expect((await cloud.get()).save!.player).toEqual(player)
    expect(day(restored)).toBe(3)
  })
  afterEach(() => vi.unstubAllGlobals())
  it('listens and says it’s there while it opens, so a page that was frozen half-way is thrown away and never keeps the next one waiting', async () => {
    const said: string[] = []
    vi.stubGlobal('BroadcastChannel', class {
      onmessage: unknown = null
      constructor(readonly name: string) { said.push(`on ${name}`) }
      postMessage(what: string) { said.push(this.onmessage ? `says ${what}, and listens` : `says ${what}`) }
      close() { said.push('off') }
    })
    const db = new GameDatabase('farm', `test-${made++}`)
    await openDatabase(db)
    expect(db.isOpen()).toBe(true)
    expect(said.filter((s) => !s.includes('dexie'))).toEqual([`on ${db.name}:opening`, 'says opening, and listens', 'off'])
  })
  it('opens where there are no channels, and says so when it never opens', async () => {
    vi.stubGlobal('BroadcastChannel', undefined)
    const db = new GameDatabase('farm', `test-${made++}`)
    await openDatabase(db); expect(db.isOpen()).toBe(true)
    await expect(openDatabase({ name: 'uma-farm-v1', open: () => new Promise(() => {}) } as never, 20)).rejects.toThrow('uma-farm-v1 didn’t open in 0.02 seconds')
  })
})

describe('a playthrough on one device', () => {
  it('starts, saves and opens again in the middle of a scene', async () => {
    const { session, db } = await phone()
    expect(session.view()).toMatchObject({ ready: true, cloud: 'off' })
    expect(session.send(sleep)).toMatchObject({ ok: false, code: 'closed' })
    session.begin(player)
    expect(await session.play('heroine/mara/met')).toEqual({ ok: true })
    const scene = (await session.running())!
    scene.next()
    session.remember('scene')
    await session.settled()

    const { session: again } = await phone({ db })
    expect(again.view().save).toMatchObject({ player, where: 'scene' })
    const back = (await again.running())!
    expect(storyOf(again).run!.at).toBe(1)
    expect(back.next()).toEqual({ ok: true })
    expect(back.next()).toMatchObject({ ok: false, code: 'waiting' })
    expect(back.answer('maybe')).toMatchObject({ ok: false })
    expect(back.answer('yes')).toEqual({ ok: true })
    expect(back.next()).toEqual({ ok: true })
    expect(storyOf(again).run).toBeUndefined()
    expect([...tiersEarned(storyOf(again), 'mara')]).toEqual(['met'])
    expect(back.next()).toMatchObject({ ok: false, code: 'closed' })
  })
  it('ends a scene whose last answer has nothing after it, and skips no further than a choice', async () => {
    const { session } = await phone()
    session.begin(player)
    await session.play('heroine/mara/met')
    const scene = (await session.running())!
    scene.skip(true)
    expect(scene.reading()!.beats[storyOf(session).run!.at]!.kind).toBe('choice')
    expect(scene.skip(true)).toMatchObject({ ok: false })
    scene.back()
    expect(storyOf(session).run!.at).toBe(1)
    scene.next()
    scene.answer('no')
    expect(storyOf(session)).toMatchObject({ played: [{ answers: { stay: 'no' }, earned: [] }] })
  })
  it('waits for a battle and takes only its own report', async () => {
    const { session } = await phone()
    session.begin(player)
    await session.play('heroine/mara/fight')
    const scene = (await session.running())!
    const report = { encounter: 'alley', won: true, fought: ['mara'], barSpent: {}, moments: [] }
    expect(scene.next()).toMatchObject({ code: 'waiting' })
    expect(scene.fought({ ...report, encounter: 'other' })).toMatchObject({ ok: false })
    expect(scene.fought(report)).toEqual({ ok: true })
    expect(scene.next()).toEqual({ ok: true })
    expect(storyOf(session).played[0]!.answers).toEqual({ 'battle:alley': 'won' })
  })
  it('swaps a stand-in for the authored scene without losing progress', async () => {
    const { session, db } = await phone()
    session.begin(player)
    await session.play('heroine/mara/met')
    ;(await session.running())!.next()
    await session.settled()

    // Her real scene is published while she's mid-scene. This one finishes as it started.
    const { session: later } = await phone({ db, real: true })
    const scene = (await later.running())!
    expect(scene.piece.source).toBe('stand-in')
    scene.next(); scene.answer('yes')
    expect(scene.reading()!.beats.at(-1)).toMatchObject({ line: 'Stand-in end.' })
    scene.next()
    expect([...tiersEarned(storyOf(later), 'mara')]).toEqual(['met'])
    // The Journal replays what was played, and a new visit plays the real one.
    const first = storyOf(later).played[0]!
    expect(await later.played(first)).toMatchObject({ same: true, piece: { source: 'stand-in' } })
    await later.play('heroine/mara/met')
    expect((await later.running())!.piece.source).toBe('authored')
    expect([...tiersEarned(storyOf(later), 'mara')]).toEqual(['met'])
  })
  it('gives everything a scene earns', async () => {
    const giving: Piece<'scene'> = { ...met('authored', ''), id: 'heroine/mara/friend-2', data: { title: 'T', place: 'here', cast: ['mara'], steps: [{ say: 'her', line: 'Hi.' }, { earn: 'tier/trusted' }, { earn: 'tier/dating' }] } }
    const low = await buildPack({ game: 'farm', source: 'stand-in', release: 's5', pieces: [mara] })
    const high = await buildPack({ game: 'farm', source: 'authored', release: 'a5', pieces: [giving] })
    const { library, pins } = await openContent('farm', memoryFiles(low.files, high.files), sample)
    const { session } = await phone({ library, pins })
    session.begin(player)
    await session.play('heroine/mara/friend-2')
    ;(await session.running())!.next()
    expect([...tiersEarned(storyOf(session), 'mara')]).toEqual(['trusted', 'dating'])
  })
  it('keeps the whole story on the device, and takes a newer one on the next launch', async () => {
    const memory = { packs: undefined as PackChoice | undefined, get: async () => memory.packs, put: async (packs: PackChoice) => { memory.packs = packs } }
    const files = new Map([...standIn.files]), asked: string[] = [], online = memoryFiles(files)
    const cache = new Map<string, Response>(), { read } = apiFiles({
      fetch: (async (url: string) => { const path = url.replace('/api/content/', ''); asked.push(path); if (offline) throw new Error('offline'); try { return new Response(await online(path) as Uint8Array<ArrayBuffer>) } catch { return new Response('', { status: 404 }) } }) as unknown as typeof fetch,
      cache: Promise.resolve({ match: async (key: string) => cache.get(key)?.clone(), put: async (key: string, answer: Response) => { cache.set(key, answer) } }),
    })
    let offline = false
    const launch = () => openContent('farm', read, sample, { memory })
    // The first launch opens on the newest, then brings all of it.
    const first = await launch()
    expect(first.pins).toEqual({ standIn: standIn.ref })
    expect(await first.keep()).toBe(false)
    expect(memory.packs).toEqual({ standIn: standIn.ref })
    // With no signal, every word is here.
    offline = true
    const away = await launch()
    expect(await away.library.find('heroine/mara/met', 'scene')).toBeDefined()
    expect((await away.library.person('mara'))?.name).toBe('Mara')
    expect(await away.keep()).toBe(false)
    // A newer story waits for the launch after the one that brings it.
    offline = false
    const next = await buildPack({ game: 'farm', source: 'stand-in', release: 's2', previous: standIn.ref, pieces: [mara, met('stand-in', 'Newer.'), fight] })
    for (const [path, bytes] of [...next.files, ...authored.files]) files.set(path, bytes)
    const reading = await launch()
    expect(reading.pins).toEqual({ standIn: standIn.ref })
    expect(await reading.keep()).toBe(true)
    offline = true
    expect((await launch()).pins).toEqual({ standIn: next.ref, authored: authored.ref })
  })
  it('opens a new device on the packs its build was made with, and on the newest when it can’t', async () => {
    const next = await buildPack({ game: 'farm', source: 'stand-in', release: 's2', pieces: [mara, met('stand-in', 'Newer.')] })
    const read = memoryFiles(next.files, standIn.files)
    expect((await openContent('farm', read, sample, { built: { standIn: standIn.ref } })).pins.standIn).toEqual(standIn.ref)
    expect((await openContent('farm', read, sample, { built: { standIn: { release: 'gone', sha256: '0'.repeat(64) } } })).pins.standIn).toEqual(next.ref)
    // Half of what was kept isn't the story that was kept.
    expect((await openContent('farm', read, sample, { built: { standIn: standIn.ref, authored: authored.ref } })).pins.standIn).toEqual(next.ref)
  })
  it('starts a scene again when its words are gone everywhere', async () => {
    const { session, db } = await phone()
    session.begin(player)
    await session.play('heroine/mara/met')
    ;(await session.running())!.next()
    await session.settled()
    await db.pieces.clear()
    const only = await buildPack({ game: 'farm', source: 'stand-in', release: 's2', pieces: [mara, met('stand-in', 'Rewritten.')] })
    const { library, pins } = await openContent('farm', memoryFiles(only.files), sample)
    const { session: later } = await phone({ db, library, pins })
    expect((await later.running())!.piece.data.steps).toHaveLength(3)
    expect(storyOf(later).run!.at).toBe(0)
    expect(later.view().note).toMatch(/rewritten/)
  })
  it('skips what’s been read and stops at the first line that hasn’t', async () => {
    const { session } = await phone(), at = () => storyOf(session).run!.at, open = async () => { await session.play('heroine/mara/met'); return (await session.running())! }
    session.begin(player)
    let scene = await open()
    expect(scene.maySkip()).toBe(false)
    // Unread, so it's no more than a tap.
    scene.skip(); expect(at()).toBe(1)
    // Gone back over, so it's read.
    scene.back(); expect(scene.maySkip()).toBe(true)
    scene.next(); scene.next(); scene.answer('no')
    // A second time, up to the choice in one go. The other answer's line is new.
    scene = await open()
    expect(scene.maySkip()).toBe(true)
    scene.skip(); expect(scene.reading()!.beats[at()]!.kind).toBe('choice')
    scene.answer('yes'); expect(at()).toBe(3)
    expect(scene.maySkip()).toBe(false)
    // Put down before it ended, it still counts.
    session.send({ type: 'story/leave' })
    expect(storyOf(session).left).toMatchObject({ 'heroine/mara/met': { most: 3, answers: { stay: 'yes' } } })
    scene = await open()
    scene.skip(); scene.answer('yes')
    scene.next()
    expect(storyOf(session)).toMatchObject({ played: [{}, { earned: ['tier/met'] }] })
    expect(storyOf(session).left).toBeUndefined()
  })
  it('keeps the old game when a new one starts, and can bring it back', async () => {
    const { session } = await phone()
    session.begin(player); session.send(sleep)
    await session.settled()
    session.begin({ name: 'Vale' })
    await session.settled()
    const [copy] = await session.copies()
    expect(copy).toMatchObject({ why: 'new-game', save: { player } })
    await session.restore(copy!)
    expect(day(session)).toBe(2)
    expect((await session.copies()).map((c) => c.save.player.name)).toContain('Vale')
  })
})

describe('a save that is never lost', () => {
  it('is on the device after every step, with nothing to press', async () => {
    const { session, db } = await phone()
    const stored = async () => (await openStore(db, 'me').load())?.save
    session.begin(player); await session.settled()
    expect((await stored())!.seq).toBe(0)
    for (const step of [() => session.play('heroine/mara/met'), async () => (await session.running())!.next(), async () => (await session.running())!.next(), async () => (await session.running())!.answer('no'), async () => session.send(sleep)]) {
      expect(await step()).toEqual({ ok: true })
      await session.settled()
      expect(await stored()).toEqual(session.view().save)
    }
    expect(session.view().save).toMatchObject({ device: expect.stringMatching(/^phone-/), state: { days: { day: 2 } } })
  })
  it('is the last good one when the tab closes in the middle of a write', async () => {
    const { session, db } = await phone()
    session.begin(player); session.send(sleep); await session.settled()
    const good = session.view().save!
    const store = openStore(db, 'me'), next = { ...good, id: 'save-9999', seq: 0 }
    // The copy is already in when the tab goes: the whole write goes with it, or none of it would be safe.
    db.saves.hook('updating', () => { db.saves.db.close(); throw new Error('closed') })
    await expect(store.write(good, next, { keep: 'new-game' })).rejects.toThrow()
    session.close()
    const again = new GameDatabase('farm', db.name)
    const { session: reopened } = await phone({ db: again })
    expect(reopened.view().save).toEqual(good)
    expect(await reopened.copies()).toEqual([])
  })
  it('comes through a file, on another account, and keeps the game it replaces', async () => {
    const { session: a } = await phone()
    a.begin(player); a.send(sleep); a.send(sleep)
    const { name, text } = a.toFile()!
    expect(name).toMatch(/^uma-farm-\d{4}-\d\d-\d\d\.json$/)
    expect(text).not.toContain('"owner"')
    const db = new GameDatabase('farm', `test-${made++}`)
    const { session: b } = await phone({ db, store: openStore(db, 'you'), owner: 'you' })
    b.begin({ name: 'Wren' }); await b.settled()
    expect(await b.fromFile(text)).toEqual({ ok: true })
    expect(b.view().save).toMatchObject({ owner: 'you', player, state: { days: { day: 3 } } })
    expect((await openStore(db, 'you').load())!.save).toEqual(b.view().save)
    expect(await b.copies()).toMatchObject([{ why: 'file', save: { player: { name: 'Wren' } } }])
    expect(b.send(sleep)).toEqual({ ok: true })
  })
  it('refuses a file it can’t play, and changes nothing', async () => {
    const { session } = await phone()
    session.begin(player); session.send(sleep)
    const before = session.view().save, { text } = session.toFile()!, file = JSON.parse(text) as { save: object }
    const other = (change: object) => JSON.stringify({ ...file, save: { ...file.save, ...change } })
    for (const [bad, words] of [['{', /isn't a saved game/], ['{"kind":"other"}', /isn't a saved game/], [other({ game: 'quest', family: 'quest-v1' }), /another game/], [other({ state: [] }), /can't be read/], [other({ rules: { story: 1, days: 7 } }), /newer version/], [other({ schema: 2 }), /newer version/]] as const) {
      expect(await session.fromFile(bad)).toMatchObject({ ok: false, reason: expect.stringMatching(words) })
      expect(session.view().save).toBe(before)
    }
  })
  it('becomes the account’s when the player signs in', async () => {
    const db = new GameDatabase('farm', `test-${made++}`), cloud = server()
    const { session: guest } = await phone({ db, store: openStore(db, GUEST), owner: GUEST, guest: GUEST })
    guest.begin(player); guest.send(sleep); await guest.settled(); guest.close()
    const { session } = await phone({ db, guest: GUEST, cloud })
    expect(session.view()).toMatchObject({ cloud: 'saved', save: { owner: 'me', state: { days: { day: 2 } } } })
    expect((await cloud.get()).save).toMatchObject({ owner: 'me', state: { days: { day: 2 } } })
    expect(await openStore(db, GUEST).load()).toBeUndefined()
  })
  it('asks when the account has a game online already, and sets it aside when this device does', async () => {
    const cloud = server(), { session: other } = await phone({ cloud })
    other.begin(player); await other.sync()
    const db = new GameDatabase('farm', `test-${made++}`)
    const play = async () => { const { session: guest } = await phone({ db, store: openStore(db, GUEST), owner: GUEST, guest: GUEST }); guest.begin({ name: 'Wren' }); await guest.settled(); guest.close() }
    await play()
    const { session } = await phone({ db, guest: GUEST, cloud })
    expect(session.view()).toMatchObject({ cloud: 'ask', ask: { here: { player: { name: 'Wren' } }, there: { player: { name: 'Rook' } } } })
    await session.choose('there')
    session.close()
    await play()
    const { session: again } = await phone({ db, guest: GUEST, cloud })
    expect(again.view()).toMatchObject({ save: { player: { name: 'Rook' } }, note: expect.stringContaining('kept under Saves') })
    expect((await again.copies()).map((c) => c.why)).toContain('signed-in')
  })
})

describe('when it goes online', () => {
  afterEach(() => { vi.useRealTimers() })
  it('goes as the player leaves, without asking what is there first', async () => {
    const cloud = server(), { session } = await phone({ cloud })
    session.begin(player); await session.sync()
    const get = vi.spyOn(cloud, 'get')
    session.send(sleep)
    await session.leave()
    expect(get).not.toHaveBeenCalled()
    expect((await cloud.get()).save).toMatchObject({ seq: 1 })
    expect(session.view().cloud).toBe('saved')
    const { puts } = cloud
    await session.leave()
    expect(cloud.puts).toBe(puts)
  })
  it('never lands a stale send over another device’s game', async () => {
    const cloud = server(), { session: a } = await phone({ cloud })
    a.begin(player); await a.sync()
    const { session: b } = await phone({ cloud })
    b.send(sleep); b.send(sleep); await b.leave()
    a.send(sleep)
    await a.leave()
    expect(a.view()).toMatchObject({ cloud: 'ask', ask: { here: { state: { days: { day: 2 } } }, there: { state: { days: { day: 3 } } } } })
    expect((await cloud.get()).save).toMatchObject({ state: { days: { day: 3 } } })
  })
  it('waits while a scene is being read, and goes soon after it ends', async () => {
    const cloud = server(), { session } = await phone({ cloud, quiet: 20, reading: 400 })
    session.begin(player); await session.sync()
    await session.play('heroine/mara/met'); await session.leave()
    const { puts } = cloud, pause = (ms: number) => new Promise((r) => setTimeout(r, ms))
    const run = (await session.running())!
    run.next(); await session.settled(); await pause(60)
    run.next(); await session.settled(); await pause(60)
    expect(cloud.puts).toBe(puts)
    run.answer('no'); await session.settled(); await pause(80)
    expect(cloud.puts).toBe(puts + 1)
    expect(session.view().cloud).toBe('saved')
  })
  it('waits for its update when the other device plays a newer version', async () => {
    const cloud = server(), { session: a } = await phone({ cloud })
    a.begin(player); await a.sync()
    const { session: b } = await phone({ cloud: { ...cloud, get: async () => { throw new SaveTrouble('newer', 'newer') } } })
    expect(b.view().cloud).toBe('newer')
  })
})

describe('two tabs', () => {
  it("never writes over the other one's game", async () => {
    const { session: a, db } = await phone()
    a.begin(player)
    await a.settled()
    const { session: b } = await phone({ db })
    a.send(sleep); a.send(sleep)
    await a.settled()
    b.send(sleep)
    await b.settled()
    expect(day(b)).toBe(3)
    expect(b.view().note).toMatch(/another tab/)
    expect(b.send(sleep)).toEqual({ ok: true })
    await b.settled()
    expect((await openStore(db, 'me').load())!.save.state.days).toEqual({ day: 4 })
  })
})

describe('two phones', () => {
  it('carries a game across, and back', async () => {
    const cloud = server()
    const { session: a } = await phone({ cloud })
    a.begin(player); a.send(sleep)
    await a.sync()
    expect(a.view().cloud).toBe('saved')
    const { session: b } = await phone({ cloud })
    expect(day(b)).toBe(2)
    b.send(sleep)
    await b.sync()
    await a.sync()
    expect(day(a)).toBe(3)
    const puts = cloud.puts
    await a.sync(); await b.sync()
    expect(cloud.puts).toBe(puts)
  })
  it('asks when both moved, keeps the one not picked, and settles on the other', async () => {
    const cloud = server()
    const { session: a } = await phone({ cloud })
    a.begin(player)
    await a.sync()
    const { session: b } = await phone({ cloud })
    a.send(sleep)
    await a.sync()
    b.send(sleep)
    await b.play('heroine/mara/met')
    await b.sync()
    expect(b.view()).toMatchObject({ cloud: 'ask', ask: { here: { seq: 2 }, there: { seq: 1 } } })
    expect(b.send(sleep)).toMatchObject({ ok: false })
    await b.choose('here')
    expect(b.view()).toMatchObject({ cloud: 'saved' })
    expect(b.view().ask).toBeUndefined()
    expect((await b.copies())[0]).toMatchObject({ why: 'other-device', save: { seq: 1 } })
    await a.sync()
    expect(storyOf(a).run?.scene).toBe('heroine/mara/met')
    // Its words weren't on this phone. They came from the pack.
    expect((await a.running())!.piece.data.title).toBe('The bridge')
  })
  it('sends its own game even when both took the same number of steps', async () => {
    const cloud = server()
    const { session: a } = await phone({ cloud })
    a.begin(player)
    await a.sync()
    const { session: b } = await phone({ cloud })
    a.send(sleep); await a.sync()
    await b.play('heroine/mara/met')
    await b.sync()
    expect(b.view().cloud).toBe('ask')
    await b.choose('here')
    expect((await cloud.get()).save!.state.story).toMatchObject({ run: { scene: 'heroine/mara/met' } })
    expect((await cloud.get()).save!.state.days).toEqual({ day: 1 })
  })
  it('takes the other one when that is the pick', async () => {
    const cloud = server()
    const { session: a } = await phone({ cloud })
    a.begin(player)
    await a.sync()
    const { session: b } = await phone({ cloud })
    a.send(sleep); a.send(sleep); await a.sync()
    b.send(sleep); await b.sync()
    await b.choose('there')
    expect(day(b)).toBe(3)
    expect((await b.copies())[0]).toMatchObject({ save: { seq: 1 } })
  })
  it('plays on offline, and catches up', async () => {
    const cloud = server()
    cloud.offline = true
    const { session } = await phone({ cloud })
    session.begin(player); session.send(sleep)
    await session.sync()
    expect(session.view().cloud).toBe('offline')
    cloud.offline = false
    await session.sync()
    expect(session.view().cloud).toBe('saved')
  })
  it('sends a heavy save without its journal, and it plays the same', async () => {
    const cloud = server()
    const bulk: Module<{ words: string }, { type: 'bulk/add'; words: string }> = { id: 'bulk', version: 1, start: () => ({ words: '' }), apply: (_, c) => ({ state: { words: c.words } }) }
    const heavy = createRules('farm', [story, days, bulk])
    const { session: a } = await phone({ cloud, rules: heavy })
    a.begin(player)
    for (let i = 0; i < 4; i++) a.send({ type: 'bulk/add', words: String(i).repeat(200_000) } as never)
    await a.sync()
    expect(JSON.stringify((await cloud.get()).save).length).toBeLessThan(900_000)
    const { session: b } = await phone({ cloud, rules: heavy })
    expect(b.view().save!.state).toEqual(a.view().save!.state)
    b.send(sleep)
    await b.sync(); await a.sync()
    expect(day(a)).toBe(2)
  })
  it('stops at a save from a newer version, and says so', async () => {
    const cloud = server()
    const { session: a } = await phone({ cloud, rules: createRules('farm', [story, { ...days, version: 9 }]) })
    a.begin(player)
    await a.sync()
    const { session: b } = await phone({ cloud })
    expect(b.view().trouble).toBeInstanceOf(SaveTrouble)
    expect(b.view().trouble!.kind).toBe('newer')
    expect(b.send(sleep)).toMatchObject({ ok: false })
  })
})

describe('content and cloud over the network', () => {
  const answer = (files: Map<string, Uint8Array>, log: string[]) => (async (url: string | URL | Request) => {
    const path = String(url).replace('/api/content/', '')
    log.push(path)
    const bytes = files.get(path)
    return bytes ? new Response(bytes as Uint8Array<ArrayBuffer>) : new Response('', { status: 404 })
  }) as typeof fetch
  it('refuses a missing release before making a save when no development sample was supplied', async () => {
    await expect(openContent('farm', apiFiles({ fetch: answer(new Map(), []) }).read, undefined)).rejects.toThrow('released opening')
    const loaded = await openContent('farm', apiFiles({ fetch: answer(standIn.files, []) }).read, undefined)
    expect(loaded.sample).toBe(false)
    expect(loaded.pins.standIn.sha256).toBe(standIn.ref.sha256)
  })
  it('uses the invented pack until a stand-in is published, and keeps files for offline', async () => {
    const log: string[] = []
    const kept = new Map<string, Response>()
    const cache = Promise.resolve({ match: async (k: string) => kept.get(k)?.clone(), put: async (k: string, r: Response) => { kept.set(k, r) } })
    const none = await openContent('farm', apiFiles({ fetch: answer(new Map(), log), cache }).read, sample)
    expect(none).toMatchObject({ sample: true, pins: { standIn: sample.ref } })
    const online = await openContent('farm', apiFiles({ fetch: answer(standIn.files, log), cache }).read, sample)
    expect(online.sample).toBe(false)
    expect(await online.library.person('mara')).toEqual({ name: 'Mara' })
    const down = (async () => { throw new TypeError('offline') }) as typeof fetch
    const offline = await openContent('farm', apiFiles({ fetch: down, cache }).read, sample)
    expect(offline.sample).toBe(false)
    expect(await offline.library.person('mara')).toEqual({ name: 'Mara' })
    await expect(offline.library.find('heroine/mara/met', 'scene')).rejects.toThrow(/offline/)
  })
  it('reads a changed revision as a reason to look again', async () => {
    const go = vi.fn(async () => new Response('{}', { status: 409 }))
    expect(await apiCloud({ game: 'farm', owner: 'me', fetch: go as typeof fetch }).put({ revision: 1, device: 'x', save: null })).toBeNull()
  })
  it('names a device once', async () => {
    const db = new GameDatabase('farm', 'ids')
    expect(await deviceId(db)).toBe(await deviceId(db))
  })
})
