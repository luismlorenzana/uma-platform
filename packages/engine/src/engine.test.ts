import { describe, expect, it } from 'vitest'
import { ANYONE, artResolver, asFriends, askStory, buildPack, checkPieces, checkScene, comingArt, compareSaves, createRules, hasPlayed, indexLayer, JOURNAL_LIMIT, LOOKS, memoryFiles, MOODS,
  lend, nearest, openLayer, openLibrary, parseCloudSave, parseSave, perkPiece, randomFrom, readPointer, readScene, refuse, Refusal, SaveTrouble, skipTo, story, tiersEarned,
  type ArtIndex, type CloudSave, type Hold, type Module, type Piece, type Save, type Scene, type StoryState } from './index.js'

const REF = { release: 'r1', sha256: 'a'.repeat(64) }
const player = { name: 'Rook', pronouns: 'they' } as const

const bridge: Scene = {
  title: 'The bridge', place: 'bridge', cast: ['mara', 'odo'], look: 'summer', steps: [
    { narrate: 'Lamps come on.' },
    { say: 'her', line: 'You walked, {name}.', mood: 'happy' },
    { say: 'odo', line: 'Evening.' },
    { choice: 'answer', options: [
      { id: 'yes', label: 'I wanted to.', then: [{ say: 'her', line: 'Good.', mood: 'shy' }, { earn: 'tier/friend' }] },
      { id: 'no', label: 'The tram was full.' }] },
    { when: 'party/1/strike#side', is: 'left', then: [{ say: 'odo', line: 'You took the left road.' }] },
    { move: 'odo', to: 'away' },
    { battle: 'alley', won: [{ narrate: 'Quiet again.' }], lost: [{ narrate: 'You run.' }] },
    { place: 'mill', time: 'night' },
    { show: { kind: 'splash', subject: 'her', look: 'mill' } },
    { say: 'her', line: 'Home.' },
    { earn: 'fact/walked-home' },
  ],
}

// As the tracks that use it do.
declare module './index.js' {
  interface PieceKinds { hold: Hold }
}

describe('reading a scene', () => {
  it('stops at the first thing that needs the player, with the stage as it stands', () => {
    const r = readScene(bridge, {}, 'mara')
    expect(r.beats.map((b) => b.kind)).toEqual(['narrate', 'say', 'say', 'choice'])
    expect(r).toMatchObject({ whole: false, earned: [] })
    expect(r.beats[1]).toMatchObject({ who: 'mara', mood: 'happy', stage: { place: 'bridge', cast: [{ id: 'mara', spot: 'center', look: 'summer' }] } })
    expect(r.beats[2]!.stage.cast.map((p) => [p.id, p.spot])).toEqual([['mara', 'left'], ['odo', 'right']])
  })
  it('shares the frame between whoever is there, and keeps a spot the scene gave', () => {
    const cast = ['mara', 'odo', 'ines', 'bo']
    const spots = (...steps: Scene['steps']) => readScene({ title: 't', place: 'here', cast, steps: [...steps, { narrate: '.' }] }, {}).beats.at(-1)!.stage.cast.map((p) => `${p.id} ${p.spot}`)
    const hi = (id: string) => ({ say: id, line: 'Hi.' })
    expect(spots(hi('mara'))).toEqual(['mara center'])
    expect(spots(hi('mara'), hi('odo'))).toEqual(['mara left', 'odo right'])
    expect(spots(hi('mara'), { move: 'odo', to: 'left' })).toEqual(['mara right', 'odo left'])
    expect(spots(hi('mara'), hi('odo'), hi('ines'))).toEqual(['mara left', 'odo center', 'ines right'])
    expect(spots(hi('mara'), hi('odo'), hi('ines'), hi('bo'))).toEqual(['odo left', 'ines center', 'bo right'])
    expect(spots(hi('mara'), hi('odo'), { move: 'mara', to: 'away' })).toEqual(['odo center'])
    expect(spots({ move: 'mara', to: 'left' }, { move: 'odo', to: 'left' })).toEqual(['odo left'])
  })
  it('goes on from each answer, and gives only what was reached and only at the end', () => {
    const half = readScene(bridge, { answer: 'yes' }, 'mara')
    expect(half.beats.map((b) => b.kind)).toEqual(['narrate', 'say', 'say', 'choice', 'say', 'battle'])
    expect(half.earned).toEqual([])
    const all = readScene(bridge, { answer: 'yes', 'battle:alley': 'won' }, 'mara')
    expect(all).toMatchObject({ whole: true, earned: ['tier/friend', 'fact/walked-home'] })
    expect(all.beats.at(-1)!.stage).toEqual({ place: 'mill', time: 'night', show: { kind: 'splash', subject: 'mara', look: 'mill' }, cast: [{ id: 'mara', spot: 'center', mood: 'neutral', look: 'summer' }] })
    expect(readScene(bridge, { answer: 'no', 'battle:alley': 'lost' }, 'mara').earned).toEqual(['fact/walked-home'])
  })
  it('asks about earlier scenes and remembers what it was told', () => {
    const answers = { answer: 'no', 'battle:alley': 'won' }
    const told = readScene(bridge, answers, 'mara', (q) => (q === 'party/1/strike#side' ? 'left' : undefined))
    expect(told.beats.some((b) => b.kind === 'say' && b.line.includes('left road'))).toBe(true)
    expect(told.asked).toEqual({ 'party/1/strike#side': 'left' })
    expect(readScene(bridge, answers, 'mara', (q) => told.asked[q]).beats).toEqual(told.beats)
  })
  it('skips to the next choice or battle, else to the last beat, and never past one', () => {
    const start = readScene(bridge, {}, 'mara')
    expect(skipTo(start, 0)).toBe(3)
    expect(skipTo(start, 3)).toBe(3)
    const done = readScene(bridge, { answer: 'yes', 'battle:alley': 'won' }, 'mara')
    expect(skipTo(done, 0)).toBe(done.beats.length - 1)
  })
  it('names the pictures the next lines need', () => {
    expect(comingArt(readScene(bridge, {}, 'mara'), 0, 1)).toEqual([
      { kind: 'place', subject: 'bridge' }, { kind: 'portrait', subject: 'mara', mood: 'happy', look: 'summer' }])
  })
  it('finds what is wrong before a player does', () => {
    expect(checkScene('x', bridge)).toEqual([])
    const broken = { title: '', place: 'nowhere', cast: ['mara'], steps: [
      { say: 'odo', line: 'Hi {nmae}', mood: 'smug' }, { when: 'later', then: [] }, { choice: 'a', options: [] }, { earn: 'tier/bff' }, { dance: true }] } as unknown as Scene
    expect(checkScene('x', broken, { place: () => false }).map((p) => `${p.at} ${p.says}`)).toEqual([
      'title is missing', 'place no place is called "nowhere"', 'steps[0] "odo" is not in the cast', 'steps[0] nothing fills {nmae}',
      'steps[0] "smug" is not one of the moods', 'steps[1] "later" has not been asked yet', 'steps[2] needs 1 to 4 answers',
      'steps[3] "tier/bff" is not something a scene can give', 'steps[4] is not a step this version knows'])
  })
})

const scene = (title: string): Scene => ({ title, place: 'here', cast: ['mara'], steps: [{ say: 'her', line: title }] })
const piece = (id: string, source: Piece['source'], title = id): Piece => ({ id, kind: 'scene', source, heroine: 'mara', data: scene(title) })
const mara: Piece = { id: 'person/mara', kind: 'person', source: 'stand-in', data: { name: 'Mara' } }

describe('content packs', () => {
  it('builds the same bytes from the same pieces, in any order', async () => {
    const a = await buildPack({ game: 'farm', source: 'stand-in', release: 'r1', pieces: [mara, piece('heroine/mara/met', 'stand-in')] })
    const b = await buildPack({ game: 'farm', source: 'stand-in', release: 'r1', pieces: [piece('heroine/mara/met', 'stand-in'), mara] })
    expect(a.ref).toEqual(b.ref)
    expect(await readPointer(memoryFiles(a.files), 'stand-in')).toEqual(a.ref)
    expect(await readPointer(memoryFiles(a.files), 'authored')).toBeUndefined()
  })
  it('takes the authored piece when there is one, piece by piece', async () => {
    const low = await buildPack({ game: 'farm', source: 'stand-in', release: 's1', pieces: [mara, piece('heroine/mara/met', 'stand-in'), piece('heroine/mara/friend-1', 'stand-in')] })
    const high = await buildPack({ game: 'farm', source: 'authored', release: 'a1', pieces: [piece('heroine/mara/met', 'authored', 'Real')] })
    const read = memoryFiles(low.files, high.files)
    const library = openLibrary(await openLayer(low.ref, read, 'farm'), await openLayer(high.ref, read, 'farm'))
    expect(await library.find('heroine/mara/met', 'scene')).toMatchObject({ source: 'authored', data: { title: 'Real' } })
    expect(await library.find('heroine/mara/friend-1', 'scene')).toMatchObject({ source: 'stand-in' })
    expect(await library.find('heroine/mara/met', 'line')).toBeUndefined()
    expect(await library.person('mara')).toEqual({ name: 'Mara' })
    expect((await library.list('heroine/mara')).map((r) => [r.id, r.source])).toEqual([['heroine/mara/met', 'authored'], ['heroine/mara/friend-1', 'stand-in']])
  })
  it('refuses changed bytes and another game, and keeps her stand-in when an authored part is damaged', async () => {
    const low = await buildPack({ game: 'farm', source: 'stand-in', release: 's1', pieces: [piece('heroine/mara/met', 'stand-in')] })
    const high = await buildPack({ game: 'farm', source: 'authored', release: 'a1', pieces: [piece('heroine/mara/met', 'authored')] })
    await expect(openLayer(low.ref, memoryFiles(low.files), 'quest')).rejects.toThrow(/can't be read/)
    const spoiled = new Map([...high.files].map(([p, b]) => [p, p.startsWith('files/') ? new Uint8Array([1]) : b]))
    const library = openLibrary(await openLayer(low.ref, memoryFiles(low.files), 'farm'), await openLayer(high.ref, memoryFiles(spoiled), 'farm'))
    expect(await library.find('heroine/mara/met', 'scene')).toMatchObject({ source: 'stand-in' })
  })
  it('reports a pack its author can fix', () => {
    const bad = piece('heroine/mara/met', 'stand-in')
    expect(checkPieces([bad, bad]).map((p) => p.says)).toEqual(['is used twice', 'nobody is called "mara"', 'nobody is called "mara"'])
    expect(checkPieces([bad], [mara])).toEqual([])
  })
})

describe('the road anyone can borrow', () => {
  const who = (id: string, party?: number): Piece => ({ id: `person/${id}`, kind: 'person', source: 'stand-in', data: { name: id, ...(party && { party }) } })
  const road = (name: string): Piece => ({ id: `heroine/anyone/${name}`, kind: 'scene', source: 'stand-in', heroine: ANYONE, data: {
    title: name, place: 'here', cast: ['anyone', 'odo'], steps: [
      { say: 'her', line: 'anyone' }, { show: { kind: 'splash', subject: 'anyone', look: 'met' } },
      { when: 'heroine/anyone/met#help', is: 'yes', then: [{ narrate: 'She remembers.' }] }, { when: 'fact/anyone.met', then: [{ earn: 'fact/anyone.twice' }] }, { earn: 'fact/anyone.met' }] } })
  const hold: Piece = { id: 'hold/stand-in', kind: 'hold', source: 'stand-in', data: { heroines: ['ines'], cleared: ['mara'], serves: ['opening-1', 'battle/*'], why: 'Not for her.' } }
  const names = ['opening-1', 'met', 'courtship', 'battle/cry']
  const open = async (pieces: Piece[], authored?: Piece[]) => {
    const low = await buildPack({ game: 'farm', source: 'stand-in', release: 's1', pieces })
    const high = authored && await buildPack({ game: 'farm', source: 'authored', release: 'a1', pieces: authored })
    const library = openLibrary(await openLayer(low.ref, memoryFiles(low.files), 'farm'), high && await openLayer(high.ref, memoryFiles(high.files), 'farm'))
    await library.meet()
    return library
  }
  const people = [who('mara', 1), who('ines', 1), who('odo')]

  it('is made out to whoever walks it, and only where it named somebody', async () => {
    const library = await open([...people, hold, ...names.map(road)])
    expect(library.heroines()).toEqual(['ines', 'mara'])
    const met = (await library.find('heroine/mara/met', 'scene'))!
    expect(met).toMatchObject({ id: 'heroine/mara/met', heroine: 'mara', source: 'stand-in', data: { cast: ['mara', 'odo'], steps: [
      { say: 'her', line: 'anyone' }, { show: { subject: 'mara' } }, { when: 'heroine/mara/met#help' }, { when: 'fact/mara.met', then: [{ earn: 'fact/mara.twice' }] }, { earn: 'fact/mara.met' }] } })
    expect(lend(road('met'), 'mara')).toEqual(met)
    expect((await library.list('heroine/mara')).map((r) => r.id)).toEqual(names.map((n) => `heroine/mara/${n}`).sort())
  })
  it('gives a held Heroine only what the hold serves, however it is asked for', async () => {
    const library = await open([...people, hold, ...names.map(road)])
    expect(await library.find('heroine/ines/courtship', 'scene')).toBeUndefined()
    expect(await library.versions('heroine/ines/met')).toEqual([])
    expect(await library.find('heroine/ines/opening-1', 'scene')).toMatchObject({ heroine: 'ines' })
    expect((await library.list('heroine/ines')).map((r) => r.id)).toEqual(['heroine/ines/battle/cry', 'heroine/ines/opening-1'])
    expect(['ines', 'mara'].map(library.friendsOnly)).toEqual([true, false])
  })
  it('lends to nobody when the pack never says who it is not for, or that part is damaged', async () => {
    const without = await open([...people, road('met')])
    expect(await without.find('heroine/mara/met', 'scene')).toBeUndefined()
    const built = await buildPack({ game: 'farm', source: 'stand-in', release: 's1', pieces: [...people, hold, road('met')] })
    const spoiled = new Map([...built.files].map(([p, b]) => [p, p.startsWith('files/hold') ? new Uint8Array([1]) : b]))
    const library = openLibrary(await openLayer(built.ref, memoryFiles(spoiled), 'farm'), undefined)
    await library.meet()
    await expect(library.find('heroine/mara/met', 'scene')).rejects.toThrow()
    expect(await library.versions('heroine/mara/met')).toEqual([])
    // Nobody can say who may be courted, so nobody is, whoever wrote it.
    expect(library.friendsOnly('mara')).toBe(true)
    const written = await open([...people, road('met')], [piece('heroine/mara/courtship', 'authored'), piece('heroine/mara/trusted', 'authored')])
    expect(written.friendsOnly('mara')).toBe(true)
    expect(await written.find('heroine/mara/courtship', 'scene')).toBeUndefined()
    expect(await written.find('heroine/mara/trusted', 'scene')).toMatchObject({ source: 'authored' })
  })
  it('courts only who has been cleared by name (UC68)', async () => {
    const rule = (data: object): Piece => ({ ...hold, data: { ...hold.data as object, ...data } } as Piece)
    const three = [...people, who('noa', 1)], theirs = ['ines', 'mara', 'noa'].map((id) => piece(`heroine/${id}/date/1/night`, 'authored'))
    const library = await open([...three, rule({ cleared: ['mara', 'ines'] }), ...names.map(road)], theirs)
    // Noa is on neither list: nobody has looked at her yet. Ines is on both, and the friends' list wins.
    expect(['ines', 'mara', 'noa'].map(library.friendsOnly)).toEqual([true, false, true])
    for (const id of ['ines', 'noa']) {
      expect((await library.list(`heroine/${id}`)).map((r) => r.id)).toEqual([`heroine/${id}/battle/cry`, `heroine/${id}/opening-1`])
      expect(await library.find(`heroine/${id}/date/1/night`, 'scene')).toBeUndefined()
    }
    expect(await library.find('heroine/mara/date/1/night', 'scene')).toMatchObject({ source: 'authored' })
    // The road itself, asked for by name, is nobody's until somebody clears `anyone`. Mara still borrows hers from it.
    expect(library.friendsOnly('anyone')).toBe(true)
    expect(await library.find('heroine/anyone/courtship', 'scene')).toBeUndefined()
    expect(await library.versions('heroine/anyone/courtship')).toEqual([])
    expect((await library.list('heroine/anyone')).map((r) => r.id)).not.toContain('heroine/anyone/courtship')
    expect(await library.find('heroine/mara/courtship', 'scene')).toMatchObject({ source: 'stand-in', heroine: 'mara' })
    expect(await (await open([...three, rule({ cleared: ['anyone'] }), ...names.map(road)])).find('heroine/anyone/courtship', 'scene')).toBeDefined()
    // A list that isn't a list clears nobody, and neither does a pack from before there was one.
    for (const cleared of ['everyone', undefined]) {
      const old = await open([...three, rule({ cleared }), ...names.map(road)], theirs)
      expect(['ines', 'mara', 'noa'].map(old.friendsOnly)).toEqual([true, true, true])
      expect((await old.list('heroine/mara')).map((r) => r.id)).toEqual(['heroine/mara/battle/cry', 'heroine/mara/opening-1'])
    }
  })
  it('keeps a held Heroine a friend whoever wrote the scene, and says so to everything that asks', async () => {
    const written = ['courtship', 'true-love', 'date/1/night', 'talk/dating/1', 'perk/true-love', 'trusted', 'ending'].flatMap((n) => ['ines', 'mara'].map((who_) => piece(`heroine/${who_}/${n}`, 'authored')))
    const library = await open([...people, hold, ...names.map(road)], written)
    for (const n of ['courtship', 'true-love', 'date/1/night', 'talk/dating/1', 'perk/true-love']) {
      expect(await library.find(`heroine/ines/${n}`, 'scene'), n).toBeUndefined()
      expect(await library.versions(`heroine/ines/${n}`), n).toEqual([])
      expect(await library.find(`heroine/mara/${n}`, 'scene'), n).toMatchObject({ source: 'authored' })
    }
    expect((await library.list('heroine/ines')).map((r) => r.id.slice(13)).sort()).toEqual(['battle/cry', 'ending', 'opening-1', 'trusted'])
    expect(asFriends(['tier/trusted', 'tier/dating', 'perk/true-love', 'fact/x'])).toEqual(['tier/trusted', 'fact/x'])
  })
  it('steps aside piece by piece as hers is written', async () => {
    const library = await open([...people, hold, ...names.map(road)], [piece('heroine/mara/met', 'authored', 'Real')])
    expect(await library.find('heroine/mara/met', 'scene')).toMatchObject({ source: 'authored', data: { title: 'Real' } })
    expect(await library.find('heroine/mara/courtship', 'scene')).toMatchObject({ source: 'stand-in' })
    expect((await library.versions('heroine/mara/met')).map((p) => p.source)).toEqual(['authored', 'stand-in'])
  })
})

describe('the art resolver', () => {
  const index = (source: ArtIndex['source'], ...keys: string[]): ArtIndex => ({ schema: 1, game: 'farm', source, release: 'r', files: Object.fromEntries(keys.map((k) => [k, { path: `files/${k}`, sha256: '', bytes: 1, width: 525, height: 700 }])) })
  it('goes from exact, to near, to stand-in, to a drawn card, and never throws', () => {
    const art = artResolver([
      indexLayer(index('stand-in', 'portrait/odo/-/-', 'portrait/mara/pajamas/shy'), (p) => p),
      indexLayer(index('authored', 'portrait/mara/spring/shy', 'portrait/mara/summer/neutral', 'place/bridge/day/-'), (p) => p),
      { source: 'authored', find: () => { throw new Error('broken layer') } },
    ])
    const key = (look?: string, mood?: 'shy' | 'sad') => art.resolve({ kind: 'portrait', subject: 'mara', ...(look && { look }), ...(mood && { mood }) }).key
    expect(key('spring', 'shy')).toBe('portrait/mara/spring/shy')
    expect(key('summer', 'shy')).toBe('portrait/mara/summer/neutral')
    expect(key('pajamas', 'shy')).toBe('portrait/mara/spring/shy')
    expect(art.resolve({ kind: 'place', subject: 'bridge', look: 'night' })).toMatchObject({ key: 'place/bridge/day/-', source: 'authored' })
    expect(art.resolve({ kind: 'portrait', subject: 'odo', mood: 'angry' })).toMatchObject({ source: 'stand-in', key: 'portrait/odo/-/-' })
    const card = art.resolve({ kind: 'foe', subject: "a'<b>&c" })
    expect(card).toMatchObject({ source: 'stand-in', width: 512, height: 768 })
    expect(card.url).toMatch(/^data:image\/svg/)
    art.resolve({ kind: 'foe', subject: "a'<b>&c" })
    expect(art.wanted()[0]).toEqual({ key: "foe/a'<b>&c/-/-", count: 2 })
  })
  it('gets no courting, bedroom or beach picture of a held Heroine, from any layer, in any words', () => {
    const wrong = /date|night|morning|wedding|bridal|love|vow|oath|swim|beach|bath|pajama|sleep|outing|garden-party|dress|kimono|dinner|confession|ending|something-new/
    /** Her clothes or her moment, and her face, checked apart: a yawn in her day clothes is fine. */
    const romantic = (key: string) => { const [, , look, mood] = key.split('/'); return wrong.test(look!) || ['tender', 'loving', 'flustered', 'shy'].includes(mood!) }
    const asked: string[] = []
    // Two layers that would answer anything at all, as a full album does.
    const everything = (source: 'authored' | 'stand-in') => ({ source, find: (key: string) => { asked.push(key); return { url: `${source}:${key}`, width: 1, height: 1 } } })
    const art = artResolver([everything('stand-in'), everything('authored')], { friendsOnly: (id) => id === 'ines' })
    const looks = [...LOOKS, undefined, 'date-1', 'date-look-swimsuit', 'date-1/night', 'date-1/morning', 'pajamas-playful', 'night-dress', 'swimsuit', 'garden-party', 'kimono', 'true-love', 'wedding-night', 'confession', 'ending', 'something-new', 'swimwear/hit']
    for (const kind of ['portrait', 'expression', 'splash', 'sprite', 'battle'] as const) for (const look of looks) for (const mood of [...MOODS, undefined]) {
      const slot = { kind, subject: 'ines', ...(look && { look }), ...(mood && { mood }) }
      const got = art.resolve(slot)
      expect(romantic(got.key), `${JSON.stringify(slot)} gave ${got.key}`).toBe(false)
      expect(got.url).toBe(`authored:${got.key}`)
    }
    expect(asked.filter(romantic)).toEqual([])
    // The rest of the wardrobe is hers, and nobody else is touched.
    expect(art.resolve({ kind: 'portrait', subject: 'ines', look: 'winter', mood: 'laughing' }).key).toBe('portrait/ines/winter/laughing')
    expect(art.resolve({ kind: 'splash', subject: 'ines', look: 'festival' }).key).toBe('splash/ines/festival/-')
    expect(art.resolve({ kind: 'battle', subject: 'ines', look: 'hit' }).key).toBe('battle/ines/hit/-')
    expect(art.resolve({ kind: 'splash', subject: 'mara', look: 'date-1' }).key).toBe('splash/mara/date-1/-')
    expect(art.resolve({ kind: 'place', subject: 'ines', look: 'night' }).key).toBe('place/ines/night/-')
  })
  it('never tries the same slot twice', () => {
    const keys = nearest({ kind: 'portrait', subject: 'mara', look: 'spring', mood: 'neutral' })
    expect(new Set(keys.map((k) => JSON.stringify(k))).size).toBe(keys.length)
  })
})

// A module like Life's: a day, and a bar that battles and scenes move.
interface Days { day: number; heard: string[]; rolls: number[] }
const days = (version = 1): Module<Days, { type: 'days/sleep' } | { type: 'days/break' }> => ({
  id: 'days', version,
  start: () => ({ day: 1, heard: [], rolls: [] }),
  apply: (s, c, world) => {
    if (c.type === 'days/break') return refuse('Not tonight.')
    if (world.read<StoryState>('story')?.run) return refuse('Finish the scene first.')
    return { state: { ...s, day: s.day + 1, rolls: [...s.rolls, world.random('dice')()] } }
  },
  hear: (s, e) => (e.type === 'story/done' ? { ...s, heard: [...s.heard, ...e.earned] } : s),
  tell: (s) => `Day ${s.day}`,
  ...(version > 1 && { upgrade: (s: unknown) => ({ ...(s as Days), day: (s as Days).day + 100 }) }),
})
const rules = createRules('farm', [story, days()])
const begin = () => rules.begin({ owner: 'me', player, packs: { standIn: REF }, id: 'save-0001', seed: 7, at: 1000 })
const run = (save: Save, ...commands: { type: string; [k: string]: unknown }[]) => commands.reduce((s, c, i) => rules.send(s, c, 2000 + i), save)
const start = { type: 'story/start', scene: 'heroine/mara/met', heroine: 'mara', source: 'stand-in', pack: REF, piece: 'p1' }
const finish = { type: 'story/finish', earned: ['tier/friend', 'fact/walked-home'], asked: {} }

describe('rules and saves', () => {
  it('plays a scene, and another module hears what it earned', () => {
    const save = run(begin(), start, { type: 'story/go', at: 2 }, { type: 'story/answer', choice: 'answer', option: 'yes', at: 4 }, finish)
    const s = save.state.story as StoryState
    expect(s.run).toBeUndefined()
    expect(s.played[0]).toMatchObject({ scene: 'heroine/mara/met', answers: { answer: 'yes' }, source: 'stand-in', piece: 'p1' })
    expect([...tiersEarned(s, 'mara')]).toEqual(['friend'])
    expect([askStory(s)('heroine/mara/met#answer'), askStory(s)('fact/walked-home'), askStory(s)('fact/other')]).toEqual(['yes', 'yes', undefined])
    expect((save.state.days as Days).heard).toEqual(['tier/friend', 'fact/walked-home'])
    expect(hasPlayed(s, 'heroine/mara/met')).toBe(true)
  })
  it('counts a yes that comes after a not-yet, and gives nothing twice', () => {
    const heard: boolean[] = []
    const ear: Module<null, never> = { id: 'ear', version: 1, start: () => null, apply: () => refuse('no'), hear: (s, e) => { if (e.type === 'story/done') heard.push(e.again); return s } }
    const listening = createRules('farm', [story, ear])
    let save = listening.begin({ owner: 'me', player, packs: { standIn: REF }, id: 'save-0001', seed: 7, at: 1 })
    for (const earned of [[], ['tier/dating'], ['tier/dating'], []]) for (const c of [start, { ...finish, earned }]) save = listening.send(save, c, 1)
    expect(heard).toEqual([false, false, true, true])
  })
  it('answers how close she is, at that tier or past it, and only for her', () => {
    const save = run(begin(), start, finish)
    const ask = (q: string, her?: string) => askStory(save.state.story as StoryState, her)(q)
    expect([ask('tier/met', 'mara'), ask('tier/friend', 'mara'), ask('tier/trusted', 'mara'), ask('tier/met', 'ines'), ask('tier/met'), ask('tier/bff', 'mara')]).toEqual(['yes', 'yes', undefined, undefined, undefined, undefined])
  })
  it('names a perk line so that a pack can hold it', () => {
    expect(perkPiece('mara', 'trueLove')).toBe('heroine/mara/perk/true-love')
    expect(checkScene('x', { ...bridge, steps: [{ narrate: '.' }, { when: 'tier/dating', then: [{ earn: 'perk/true-love' }] }] })).toEqual([])
  })
  it('refuses with a reason and changes nothing', () => {
    const save = run(begin(), start)
    const before = JSON.stringify(save)
    for (const c of [{ type: 'days/break' }, { type: 'days/sleep' }, start, { type: 'nobody/home' }, { type: 'story/go', at: -1 }]) expect(() => rules.send(save, c, 1)).toThrow(Refusal)
    expect(JSON.stringify(save)).toBe(before)
  })
  it('replays its journal to the same state, rolls included, past the fold and with joined steps', () => {
    let save = run(begin(), start)
    for (let i = 1; i < 50; i++) save = run(save, { type: 'story/go', at: i })
    expect(save.journal).toHaveLength(2)
    expect(save.seq).toBe(50)
    save = run(save, finish)
    for (let i = 0; i < JOURNAL_LIMIT * 2; i++) save = run(save, { type: 'days/sleep' })
    expect(save.journal.length).toBeLessThanOrEqual(JOURNAL_LIMIT)
    expect(save.checkpoint.seq).toBeGreaterThan(0)
    expect(rules.replay(save)).toEqual(save.state)
    expect(new Set((save.state.days as Days).rolls).size).toBe(JOURNAL_LIMIT * 2)
    expect(parseSave(JSON.parse(JSON.stringify(save)), 'farm', 'me')).toEqual(save)
    expect(rules.tell(save)).toBe(`Day ${JOURNAL_LIMIT * 2 + 1}`)
  })
  it('opens an older save by upgrading it, adds a new module, and refuses a newer one', () => {
    const old = run(createRules('farm', [days()]).begin({ owner: 'me', player, packs: { standIn: REF }, id: 'save-0001', seed: 7, at: 1 }))
    const next = createRules('farm', [story, days(2)])
    const { save, changed } = next.open(old)
    expect(changed).toBe(true)
    expect(save).toMatchObject({ rules: { story: 1, days: 2 }, journal: [], state: { days: { day: 101 }, story: { played: [] } } })
    expect(next.open(save).changed).toBe(false)
    expect(() => rules.open(save)).toThrow(SaveTrouble)
  })
  it('refuses a save from elsewhere, or a damaged one', () => {
    const save = run(begin(), { type: 'days/sleep' })
    expect(() => parseSave(save, 'quest', 'me')).toThrow(/another game/)
    expect(() => parseSave(save, 'farm', 'you')).toThrow(/another account/)
    for (const bad of [{ seq: 9 }, { state: [] }, { family: 'farm' }, { packs: {} }, { player: {} }, { journal: [{ seq: 0, at: 1, command: { type: 'x' } }] }]) expect(() => parseSave({ ...save, ...bad }, 'farm', 'me')).toThrow(SaveTrouble)
    expect(() => parseCloudSave({ revision: 0, save }, 'farm', 'me')).toThrow(SaveTrouble)
  })
  it('gives the same rolls for the same seed', () => {
    const [a, b, c] = [randomFrom('7:1:x'), randomFrom('7:1:x'), randomFrom('7:2:x')]
    const rolls = [a(), a()]
    expect([b(), b()]).toEqual(rolls)
    expect([c(), c()]).not.toEqual(rolls)
  })
})

describe('two devices', () => {
  const cloud = (save: Save | null, revision = save ? 1 : 0): CloudSave => ({ revision, device: 'phone', save })
  const base = begin()
  const mine = run(base, { type: 'days/sleep' })
  const theirs = run(base, start)
  const synced = { revision: 1, id: base.id, seq: base.seq }
  it.each([
    ['nothing anywhere', undefined, undefined, cloud(null), 'same'],
    ['only here', mine, undefined, cloud(null), 'send'],
    ['only online', undefined, undefined, cloud(theirs), 'take'],
    ['only this one moved', mine, synced, cloud(base), 'send'],
    ['only the other one moved', base, synced, cloud(theirs, 2), 'take'],
    ['neither moved', base, synced, cloud(base), 'same'],
    ['both moved', mine, synced, cloud(theirs, 2), 'ask'],
    ['both moved to the same place', mine, synced, cloud(mine, 2), 'same'],
    ['a new game here, an old one online', { ...mine, id: 'save-0002' }, undefined, cloud(theirs), 'ask'],
  ] as const)('%s', (_, local, agreed, online, step) => { expect(compareSaves(local, agreed, online)).toBe(step) })
  it('knows its own earlier save, whose answer never arrived', () => {
    const further = run(mine, { type: 'days/sleep' })
    expect(compareSaves(further, synced, cloud(mine, 2), 'phone')).toBe('send')
    expect(compareSaves(further, synced, cloud(mine, 2), 'tablet')).toBe('ask')
  })
})

describe('writing a pack', () => {
  it('lays out what the API serves, and refuses to leave the folder', async () => {
    const { mkdtemp, readFile } = await import('node:fs/promises')
    const { tmpdir } = await import('node:os')
    const { join } = await import('node:path')
    const { writePack } = await import('./node.js')
    const dir = await mkdtemp(join(tmpdir(), 'uma-pack-'))
    const built = await buildPack({ game: 'farm', source: 'stand-in', release: 's1', pieces: [mara] })
    await writePack(dir, built.files)
    const read = async (path: string) => new Uint8Array(await readFile(join(dir, path)))
    expect(await readPointer(read, 'stand-in')).toEqual(built.ref)
    expect(await (await openLayer(built.ref, read, 'farm')).find('person/mara')).toEqual(mara)
    await expect(writePack(dir, new Map([['../x', new Uint8Array()]]))).rejects.toThrow(/leaves/)
  })
})

describe('the shared versions', () => {
  it('finds a library that drifted, and lets a package named as behind be behind', async () => {
    const { versionProblems } = await import('./node.js')
    const list = { libraries: { react: '^19.3.0' }, packages: { '@x/kit': '2.0.0' }, behind: { farm: {}, quest: { '@x/kit': 'until the old shell goes' }, cyberpunk: {} } }
    const files = { web: { dependencies: { react: '^19.2.0', '@x/kit': '1.0.0', other: '1' } } }
    expect(versionProblems(files, 'farm', list)).toEqual(['web: react is ^19.2.0, and the list says ^19.3.0', 'web: @x/kit is 1.0.0, and the list says 2.0.0'])
    expect(versionProblems(files, 'quest', list)).toHaveLength(1)
  })
  it('matches the packages in this repo', async () => {
    const { versions } = await import('./node.js')
    const { readFile } = await import('node:fs/promises')
    for (const [name, version] of Object.entries(versions().packages)) {
      const folder = name.replace('@luismlorenzana/uma-', '')
      const here = (JSON.parse(await readFile(new URL(`../../${folder}/package.json`, import.meta.url), 'utf8')) as { version: string }).version.split('.')
      expect(Number(here[0]) * 1000 + Number(here[1]), name).toBeGreaterThanOrEqual(Number(version.split('.')[0]) * 1000 + Number(version.split('.')[1]))
    }
  })
})
