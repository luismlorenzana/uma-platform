// Everyone who's a friend and never more (UC68), on the friendship road the games will really play, read through the engine's own library.
import { GAMES, openLayer, openLibrary, type Game, type HeroineId, type Library } from '@luismlorenzana/uma-engine'
import { describe, expect, it } from 'vitest'
import { bondOf, HELD, life, nextWith, STEPS, STRANGER, type Cast, type LifeState } from '../index.js'
import { entryOf, heldIn, piecesOf } from './life.js'

const friends = [...HELD], other = 'al-richelieu'
// The path is worked out as it runs, so this package's own check doesn't read the other one's source.
const story = (file: string) => import(/* @vite-ignore */ new URL(`../../../stand-in-story/src/${file}`, import.meta.url).href)

/** A pack as the games get it: everyone's name, and only the friends with a road of their own. Invented names. */
async function libraryOf(game: Game, change: (pieces: { id: string; kind: string; data: unknown }[]) => unknown[] = (p) => p): Promise<Library> {
  const [{ packPieces }, { loadRoads }, { buildPack, memoryFiles }] = await Promise.all([story('compile.ts'), story('load.ts'), import('@luismlorenzana/uma-engine')])
  const road = loadRoads().find((r: { game: Game }) => r.game === game), roster = [...friends, other].map((id, i) => ({ id, name: `Name ${i}`, party: Math.floor(i / 5) + 1, work: 'somewhere' }))
  const { ref, files } = await buildPack({ game, source: 'stand-in', release: 'friends', pieces: change(packPieces(road, roster, false)) as never })
  return openLibrary(await openLayer(ref, memoryFiles(files), game), undefined)
}

describe.each(GAMES)('%s: the friends, on their own road', (game) => {
  it('can all be met, reach Trusted, and have an ending, with no romance anywhere', async () => {
    const library = await libraryOf(game), held = await heldIn(library, [...friends, other])
    expect(held.has(other)).toBe(false)
    for (const her of friends) {
      expect(held.get(her), her).toBe(true)
      const entry = await entryOf(library, her)
      expect(entry, her).toMatchObject({ unwritten: false, upTo: 'trusted', missing: [] }); expect(entry.dates).toBeUndefined()
      const cast: Cast = { [her]: { ...entry, held: true } }, state = (steps: number, over = {}) => ({ ...start(game), cast, bonds: { [her]: { ...STRANGER, tier: steps ? 'friend' : null, steps, together: 9, evenings: 3, aboard: true, ...over } } }) as LifeState
      // Every step in turn, and never a courtship.
      expect([0, 1, 2, 3, 4].map((n) => nextWith(state(n), game, her)?.step)).toEqual(['met', 'friend-1', 'friend-2', 'friend-3', 'trusted'])
      expect(nextWith(state(5, { tier: 'trusted' }), game, her)?.step).toBe('ending')
      expect(nextWith(state(STEPS.length, { tier: 'trusted' }), game, her)).toBeUndefined()
      expect(bondOf(state(5, { tier: 'trusted' }), her).tier).toBe('trusted')
      const all = (await library.list(`heroine/${her}`)).map((r) => r.id.slice(`heroine/${her}/`.length))
      expect(all.filter((id) => /^(courtship|true-love|date\/|talk\/(dating|true-love)|perk\/(dating|true-love))/.test(id))).toEqual([])
      expect((await piecesOf(library, her, 'after')).length).toBeGreaterThan(0)
    }
  })
  it('gets nothing but her openings from a road with a courtship in it', async () => {
    const [her] = friends as [HeroineId]
    const library = await libraryOf(game, (pieces) => [...pieces, { ...pieces.find((p) => p.id === `heroine/${her}/met`)!, id: `heroine/${her}/courtship` }])
    const held = await heldIn(library, friends)
    expect(held.get(her)).toBe(false); expect(friends.slice(1).every((id) => held.get(id))).toBe(true)
  })
})
const start = (game: Game): LifeState => life.start({ game, player: { name: 'Rook', pronouns: 'they' }, at: 0, seq: 1, random: () => () => 0.5, read: () => undefined })
