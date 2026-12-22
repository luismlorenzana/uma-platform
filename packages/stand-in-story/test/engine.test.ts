// The packs against the engine they're made for: its loader opens them, its checker reads them, and its player plays them.
import { checkPieces, memoryFiles, MOODS as ENGINE_MOODS, openLayer, openLibrary, readPointer, readScene, SOUND_KINDS, TOKENS as ENGINE_TOKENS, type Answers } from '@luismlorenzana/uma-engine'
import { describe, expect, it } from 'vitest'
import { beats, friendBeats } from '../src/beats.ts'
import { compile, packPieces, roadFor, type RosterEntry } from '../src/compile.ts'
import { GAMES, MOODS, SOUND, type Hold, type Piece, type Scene } from '../src/contracts.ts'
import { DAY_MOODS, NEWS } from '../src/days.ts'
import { CLEARED, HOLD, isFriend, isRomance } from '../src/hold.ts'
import { loadRoad } from '../src/load.ts'
import { walk } from '../src/parse.ts'
import type { Temper } from '../src/tempers.ts'
import { ALLIES, TOKENS } from '../src/tokens.ts'

const held = HOLD.heroines[0]!
const roster: RosterEntry[] = [...Array.from({ length: 5 }, (_, i) => ({ id: `trial-${i}`, name: `Invented ${i}`, party: 1 })), { id: held, name: 'Held', party: 2 }]

it('uses the engine’s own moods, tokens and kinds of sound', () => {
  expect(MOODS).toEqual(ENGINE_MOODS)
  expect(TOKENS.filter((token) => !(ALLIES as readonly string[]).includes(token)).sort()).toEqual([...ENGINE_TOKENS].sort())
  expect(SOUND_KINDS.every((kind) => SOUND.test(`${kind}/a-name`))).toBe(true)
})

describe.each(GAMES)('%s', (game) => {
  const road = loadRoad(game)
  const pieces = packPieces(road, roster)

  it('has nothing wrong with it, by the engine’s own check', () => { expect(checkPieces(pieces)).toEqual([]) })

  it('opens in the engine, the same bytes every time', async () => {
    const { ref, files } = await compile(road, roster)
    expect((await compile(road, roster)).ref).toEqual(ref)
    const read = memoryFiles(files)
    expect(await readPointer(read, 'stand-in')).toEqual(ref)
    const library = openLibrary(await openLayer(ref, read, game), undefined)
    expect((await library.find('heroine/trial-0/date/1/night', 'scene'))?.source).toBe('stand-in')
    expect(await library.find('heroine/trial-0/perk/true-love', 'line')).toBeDefined()
    expect((await library.person('trial-0'))?.name).toBe('Invented 0')
    expect((await library.find(`heroine/${held}/met`, 'scene'))?.data).toEqual(roadFor(road, { id: held, allies: {} }).find((piece) => piece.id === `heroine/${held}/met`)!.data)
    expect(await library.find(`heroine/${held}/courtship`, 'scene')).toBeUndefined()
    expect(await library.find(`heroine/${held}/opening-2`, 'scene')).toBeDefined()
  })

  it('reaches an end down every branch of every scene', () => {
    let ends = 0
    const play = (scene: Scene, her: string, answers: Answers) => {
      const { whole, beats: read } = readScene(scene, answers, her)
      const last = read.at(-1)!
      if (whole) { ends++; expect(read.length).toBeGreaterThan(1) }
      else if (last.kind === 'choice') for (const option of last.options) play(scene, her, { ...answers, [last.id]: option.id })
      else if (last.kind === 'battle') play(scene, her, { ...answers, [`battle:${last.encounter}`]: 'won' })
      else throw new Error('stuck')
    }
    for (const her of ['anyone', held]) {
      ends = 0
      for (const piece of roadFor(road, { id: her })) if (piece.kind === 'scene') play(piece.data as Scene, her, {})
      expect(ends).toBeGreaterThan(her === held ? 90 : 150)
    }
  })
  it('makes her road out to her: her four friends, and facts of her own', () => {
    const gathering = pieces.find((piece) => piece.id === 'heroine/trial-0/gathering')!.data as Scene
    expect(gathering.cast).toEqual(expect.arrayContaining(['trial-0', 'trial-1', 'trial-2', 'trial-3', 'trial-4']))
    expect(JSON.stringify(gathering)).not.toMatch(/ally\d/)
    expect(JSON.stringify(pieces.filter((piece) => piece.id.startsWith('heroine/trial-0/')))).not.toContain('fact/anyone')
  })
  it('can carry everyone’s name and one road between them', () => {
    const shared = packPieces(road, roster, false)
    expect(shared.filter((piece) => piece.kind === 'person' && 'party' in piece.data)).toHaveLength(roster.length)
    expect(new Set(shared.filter((piece) => piece.id.startsWith('heroine/')).map((piece) => piece.id.split('/')[1]))).toEqual(new Set(['anyone', held]))
  })
  it('asks the engine about her tier, so her real story’s tiers count as well', () => {
    const season = roadFor(road).filter((piece) => piece.kind === 'scene' && JSON.stringify(piece.data).includes('"when":"tier/dating"'))
    expect(season.length).toBeGreaterThan(0)
    const lines = (tier?: string, answers: Answers = {}): unknown[] => {
      const { whole, beats: read } = readScene(season[0]!.data as Scene, answers, 'anyone', (question) => (question === tier ? 'yes' : undefined)), last = read.at(-1)!
      return whole || last.kind !== 'choice' ? read : lines(tier, { ...answers, [last.id]: last.options[0]!.id })
    }
    expect(lines('tier/dating')).not.toEqual(lines())
    expect(JSON.stringify(roadFor(road)).includes('fact/anyone.dating')).toBe(false)
  })
  it('gives a held Heroine her opening and the friendship road, and nothing of the romance', () => {
    const hers = roadFor(road, { id: held }), ids = hers.map((piece) => piece.id.split('/').slice(2).join('/'))
    expect(ids.filter((id) => !id.startsWith('battle/'))).toEqual([...HOLD.serves.filter((id) => !id.endsWith('*')), ...friendBeats(game).map(({ id }) => id), ...DAY_MOODS.map((mood) => `tell/${mood}`)])
    expect(ids.filter((id) => /^(courtship|true-love)$|^date\/|\/(dating|true-love)(\/|$)/.test(id))).toEqual([])
    const earned = hers.flatMap((piece) => (piece.kind === 'scene' ? [...walk((piece.data as Scene).steps)] : [])).flatMap((step) => ('earn' in step ? [step.earn] : []))
    expect(earned.filter((earn) => !earn.startsWith('fact/'))).toEqual(['tier/met', 'tier/friend', 'tier/trusted', 'ending'])
    expect(JSON.stringify(hers)).not.toContain('heroine/anyone')
    expect(roadFor(road)).toHaveLength(beats(game).length + 7 + DAY_MOODS.length)   // each date is a card and an evening
  })
  it('keeps every held Heroine out of the romance, by both ways of building', async () => {
    const everyone: RosterEntry[] = [...HOLD.heroines, ...CLEARED].map((id, i) => ({ id, name: `Invented ${i}`, party: i % 40 }))
    for (const each of [false, true]) {
      const made = packPieces(road, everyone, each), reached = made.filter((piece) => piece.heroine && isFriend(piece.heroine) && isRomance(piece.id.split('/').slice(2).join('/')))
      expect(reached.map((piece) => piece.id)).toEqual([])
      const hold = made.find((piece) => piece.kind === 'hold')!.data as Hold
      expect([hold.heroines, hold.cleared]).toEqual([HOLD.heroines, CLEARED])
      expect(new Set([...hold.heroines, ...hold.cleared]).size).toBe(200)
      // Nor in the background of anybody else's: not by id, and not by name.
      const theirs = JSON.stringify(made.filter((piece) => piece.heroine && isRomance(piece.id.split('/').slice(2).join('/'))))
      expect(HOLD.heroines.filter((id, i) => theirs.includes(`"${id}"`) || new RegExp(`Invented ${i}\\b`).test(theirs))).toEqual([])
      for (const id of HOLD.heroines) expect(made.some((piece) => piece.id === `heroine/${id}/trusted`)).toBe(true)
    }
    const { ref, files } = await compile(road, everyone, false), library = openLibrary(await openLayer(ref, memoryFiles(files), game), undefined)
    await library.meet()
    for (const id of HOLD.heroines) {
      expect(library.friendsOnly(id)).toBe(true)
      for (const name of ['courtship', 'true-love', 'date/1/together', 'date/1/night']) expect(await library.find(`heroine/${id}/${name}`, 'scene')).toBeUndefined()
    }
  }, 30_000)
  it('tells a friendship scene in her temperament, and changes nothing anybody could ask about', () => {
    const plain = new Map(roadFor(road, { id: held }).map((piece) => [piece.id, piece]))
    const asked = (piece?: Piece) => [...walk((piece!.data as Scene).steps)].flatMap((step) => ('choice' in step ? [step.choice, ...step.options.map((option) => option.id)] : 'earn' in step ? [step.earn] : []))
    for (const [temper, pieces] of Object.entries(road.voices ?? {})) {
      const hers = new Map(roadFor(road, { id: held, temper: temper as Temper }).map((piece) => [piece.id, piece]))
      expect([...hers.keys()]).toEqual([...plain.keys()])
      expect([...hers].filter(([id, piece]) => JSON.stringify(piece) !== JSON.stringify(plain.get(id))).map(([id]) => id.split('/').slice(2).join('/')).sort()).toEqual(pieces.map(({ id }) => id).sort())
      for (const { id } of pieces) expect(asked(hers.get(`heroine/${held}/${id}`))).toEqual(asked(plain.get(`heroine/${held}/${id}`)))
      expect(roadFor(road, { id: CLEARED[0]!, temper: temper as Temper })).toEqual(roadFor(road, { id: CLEARED[0]! }))
    }
  })
  it('clears nobody it hasn’t judged, and never the road’s own “anyone”', () => {
    const { cleared } = packPieces(road).find((piece) => piece.kind === 'hold')!.data as Hold
    expect(cleared).toEqual(CLEARED)
    expect(cleared).not.toContain('anyone')
  })
  it('won’t make a pack with somebody nobody has judged', () => {
    expect(() => packPieces(road, [{ id: 'somebody-new', name: 'New', party: 1 }])).toThrow('Nobody has judged somebody-new')
  })
  it('hands the opening to the fight and picks it up again, with its key word named by somebody else', () => {
    const opening = roadFor(road).find((piece) => piece.id === 'heroine/anyone/opening-2')!.data as Scene
    const at = opening.steps.findIndex((step) => 'battle' in step)
    expect(opening.steps[at]).toEqual({ battle: 'opening' })
    expect(opening.steps.length - at).toBeGreaterThan(4)
    const word = { farm: 'Spark', quest: 'Vow', cyberpunk: 'Morale' }[game]
    const named = [...walk(opening.steps)].filter((step) => 'say' in step && step.line.includes(word))
    expect(named.length).toBeGreaterThan(0)
    expect(named.every((step) => 'say' in step && step.say !== 'her')).toBe(true)
  })
  it('keeps a date’s evening and her asking apart, as the calendar plays them', () => {
    const at = (id: string) => roadFor(road).find((piece) => piece.id === `heroine/anyone/date/1${id}`)
    expect(at('')?.kind).toBe('date')
    expect((at('/together')!.data as Scene).steps.length).toBeGreaterThan(8)
    const last = (at('/invite')!.data as Scene).steps.at(-1)!
    expect('choice' in last && last.options.map((option) => option.id)).toEqual(['stay', 'not-tonight'])
  })
  it('has her six moods and forty small stories, about nobody in particular', () => {
    expect(roadFor(road).filter((piece) => piece.kind === 'tell').map((piece) => piece.id.split('/').at(-1))).toEqual([...DAY_MOODS])
    const news = pieces.filter((piece) => piece.kind === 'news')
    expect(news).toHaveLength(NEWS)
    expect(news.every((piece) => piece.id.startsWith('news/') && !piece.heroine)).toBe(true)
  })
})
