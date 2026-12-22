import { describe, expect, it } from 'vitest'
import { ART_FRAMES, artKey, artResolver, type ArtLayer } from '@luismlorenzana/uma-engine'
import { artQueue, createStandIns, GAMES, LOOKS, MOODS, PLACES, needs, queueMarkdown, saysPlace, SLOT_KINDS, standIn, type ArtSlot, type Game, type StandInOptions } from '../src/index.js'
import { glyphOf } from '../src/draw/icon.js'
import { momentOf } from '../src/draw/splash.js'
import { dress } from '../src/sprites/wardrobe.js'
import { placeKind } from '../src/draw/place.js'
import { whole } from './every-slot.js'
import { CLEARED, HELD } from './roster.js'

const url = (slot: ArtSlot & Partial<StandInOptions>): string => standIn({ game: 'farm', ...slot }).url

describe('standIn', () => {
  it('uses the engine’s frames', () => expect(Object.fromEntries(SLOT_KINDS.map((k) => [k.kind, k.frame]))).toEqual(ART_FRAMES))
  it('is an engine art layer as it is', () => {
    const layer: ArtLayer = createStandIns({ game: 'quest' }), slot: ArtSlot = { kind: 'portrait', subject: 'someone', look: 'winter', mood: 'shy' }
    const art = layer.find(artKey(slot), slot)
    expect(art).toMatchObject({ width: 525, height: 700 }); expect(layer.find(artKey(slot), slot)).toEqual(art); expect(art).not.toHaveProperty('source')
  })
  it('answers through the engine’s own resolver, under anything authored', () => {
    const real = { url: 'real.webp', width: 1024, height: 1365 }, authored: ArtLayer = { source: 'authored', find: (key) => key === 'portrait/her/spring/neutral' ? real : undefined }
    const { resolve, wanted } = artResolver([createStandIns({ game: 'farm' }), authored])
    // Her real picture wins, even for a look and mood that haven't been drawn yet. Everyone else has a stand-in.
    expect(resolve({ kind: 'portrait', subject: 'her', look: 'winter', mood: 'shy' })).toMatchObject({ ...real, source: 'authored' })
    const other: ArtSlot = { kind: 'portrait', subject: CLEARED[0], look: 'winter', mood: 'shy' }, art = resolve(other)
    expect(art).toMatchObject({ source: 'stand-in', cutout: true, key: artKey(other) }); expect(decodeURIComponent(art.url)).toContain("viewBox='0 0 525 700'")
    // What the engine counts is what the art queue reads.
    expect(artQueue('farm', { heroines: [CLEARED[0]] }, [], wanted()).rows[0]).toMatchObject({ key: artKey(other), slot: other, seen: 1, artist: 'character' })
    resolve({ kind: 'splash', subject: CLEARED[0], look: 'date-1/night' }); resolve({ kind: 'splash', subject: CLEARED[0], look: 'date-1/night' })
    expect(artQueue('farm', { heroines: [CLEARED[0]] }, [], wanted()).rows[0]).toMatchObject({ key: `splash/${CLEARED[0]}/date-1/night/-`, seen: 2 })
  })
  it('shows a different face for every mood, look and Heroine', () => {
    expect(new Set(MOODS.map((mood) => url({ kind: 'expression', subject: CLEARED[0], mood }))).size).toBe(MOODS.length)
    expect(new Set(Array.from({ length: 200 }, (_, i) => url({ kind: 'expression', subject: `heroine-${i}`, mark: false }))).size).toBe(200)
  })
  it('uses her own colours, given once for everyone', () => {
    const known = (id: string) => id === 'someone' ? { theme: { main: '3F7BD0', sub: 'FFFFFF' } } : undefined
    expect(url({ kind: 'portrait', subject: 'someone', known })).toBe(url({ kind: 'portrait', subject: 'someone', theme: { main: '#3f7bd0', sub: '#ffffff' } }))
    expect(url({ kind: 'portrait', subject: 'someone', known })).not.toBe(url({ kind: 'portrait', subject: 'someone' }))
  })
  it('carries the mark until a game hides it', () => {
    for (const kind of ['portrait', 'splash', 'place', 'map'] as const) { expect(url({ kind, subject: 'x' })).toContain('stand-in'); expect(url({ kind, subject: 'x', mark: false })).not.toContain('stand-in') }
  })
  it('knows a place by its id, at any hour', () => {
    expect([placeKind('farm', 'seagate-ferry-hall'), placeKind('quest', 'alder-inn'), placeKind('quest', 'bath-house'), placeKind('cyberpunk', 'bridge'), placeKind('quest', 'west-bridge'), placeKind('cyberpunk', 'private-cabin'), placeKind('quest', 'riverbank'), placeKind('farm', 'the-lift')]).toEqual(['harbour', 'tavern', 'bath', 'bridge-deck', 'river', 'bedroom', 'river', 'street'])
    for (const game of ['farm', 'quest'] as const) for (const id of [...PLACES[game], 'ring', 'lark', 'star-road', 'cargo-dock', 'moon-gate']) expect(['colony', 'orbit', 'bridge-deck', 'hangar', 'corridor'], `${game} ${id}`).not.toContain(placeKind(game, id))
    expect(new Set(['morning', 'day', 'evening', 'night', 'hollow', 'rain'].map((look) => url({ kind: 'place', subject: 'plaza', look }))).size).toBe(6)
  })
  it('knows the live places whose ids say nothing', () => {
    const told = { 'upper-fork': 'river', 'reed-grid': 'marsh', 'long-noon': 'harbour', 'lark-holding-mark': 'harbour', 'half-shadow': 'station', 'outer-lamps': 'station', 'char-line': 'workshop', 'seed-cut': 'mine', 'hush-heart': 'dungeon', 'hush-approach': 'orbit', 'hush-open-water': 'orbit' } as const
    const drawn = Object.entries(told).map(([id, as]) => { const slot = { kind: 'place', subject: id, game: 'cyberpunk' } as const, url = standIn(slot).url; expect(saysPlace(id), id).toBe(true); expect(url, id).toBe(standIn({ ...slot, as }).url); return url })
    expect(new Set(drawn).size).toBe(drawn.length)
  })
  it('takes a book’s own word for a place, but only when the id says nothing', () => {
    const drawn = (id: string, word?: string) => standIn({ kind: 'place', subject: id, game: 'farm', mark: false, ...(word ? { placeOf: () => word } : {}) }).url
    const as = (id: string, kind: 'workshop' | 'cafe') => standIn({ kind: 'place', subject: id, game: 'farm', mark: false, as: kind }).url
    expect(drawn('amber-glass', 'work')).toBe(as('amber-glass', 'workshop'))
    expect(drawn('amber-glass', 'cafe')).toBe(as('amber-glass', 'cafe'))
    expect(drawn('gull-market', 'work')).toBe(drawn('gull-market'))
  })
  it('lets a game say what a place is when its id doesn’t', () => { const layer = createStandIns({ game: 'farm', mark: false, placeOf: (id) => id === 'the-blue-door' ? 'tavern' : undefined }); expect(layer.find('k', { kind: 'place', subject: 'the-blue-door' }).url).toBe(url({ kind: 'place', subject: 'the-blue-door', as: 'tavern', mark: false })) })
  it('finds a picture for a thing by its words', () => {
    expect(['tool/watering-can', 'seed-turnip', 'tome-fire', 'armor-break', 'back-thruster', 'heirloom/necklace', 'who-knows'].map(glyphOf)).toEqual(['can', 'seeds', 'tome', 'broken', 'ship', 'necklace', 'parcel'])
  })
  it('gives True Love each world’s own rite', () => {
    const rite = (game: Game) => momentOf(game, 'true-love', 'her')
    expect(GAMES.map((g) => [rite(g).kind, rite(g).look])).toEqual([['chapel', 'wedding'], ['hall', 'outing'], ['lounge', 'outing']])
  })
  it('puts nothing at a Cyberpunk throat, where a band is a Collar', () => { for (const look of LOOKS) expect(dress('cyberpunk', look).outfit.scarf ?? false, look).toBe(false) })
  it('knows the story’s townsfolk, and that a loudspeaker isn’t a person', () => {
    expect(new Set(['ockley', 'bristow', 'teacher', 'harpy', 'thrupp', 'steward'].map((subject) => url({ kind: 'portrait', subject, theme: { main: '808080' } }))).size).toBe(6)
    const desk = standIn({ game: 'cyberpunk', kind: 'portrait', subject: 'desk' }); expect([desk.width, desk.height, desk.cutout]).toEqual([525, 700, true]); whole(desk.url)
  })
  it('puts nobody in the picture when the door closes', () => {
    for (const game of GAMES) { const night = decodeURIComponent(url({ game, kind: 'splash', subject: CLEARED[0], look: 'date-3/night' })); expect(night).toBe(decodeURIComponent(url({ game, kind: 'splash', subject: CLEARED[0], look: 'date-5/invite' }))) }
  })
})

describe('the art queue', () => {
  const roster = { heroines: ['one', 'two'] }
  it('lists what is still a stand-in, most met first', () => {
    const all = artQueue('farm', roster), made = 'portrait/one/spring/-', met = 'place/cafe/night/-'
    expect(all.rows).toHaveLength(all.total); expect(all.rows[0]!.key).toBe(made)
    const q = artQueue('farm', roster, [made], [{ key: met, count: 9 }])
    expect(q.done).toBe(1); expect(q.rows).toHaveLength(all.total - 1); expect(q.rows[0]).toMatchObject({ key: met, seen: 9, artist: 'code' }); expect(q.rows.some((r) => r.key === made)).toBe(false)
  })
  it('counts a neutral face drawn without naming the mood', () => expect(artQueue('quest', roster, ['expression/one/spring/-']).done).toBe(1))
  it('writes itself out for each artist', () => { const text = queueMarkdown('cyberpunk', artQueue('cyberpunk', roster)); expect(text).toContain('## Character art'); expect(text).toContain('| Place | 135 | 1672 × 941 |') })
  it('asks for every kind', () => { for (const game of GAMES) expect(new Set([...needs(game, roster)].map((n) => n.slot.kind)).size).toBe(SLOT_KINDS.length) })
})
