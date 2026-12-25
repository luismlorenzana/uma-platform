// The packs against the engine they're made for: its loader opens them, its checker reads them, and its player plays them.
import { checkPieces, memoryFiles, MOODS as ENGINE_MOODS, openLayer, openLibrary, readPointer, readScene, SOUND_KINDS, TOKENS as ENGINE_TOKENS, type Answers } from '@luismlorenzana/uma-engine'
import { describe, expect, it } from 'vitest'
import { beats } from '../src/beats.ts'
import { compile, packPieces, roadFor, type RosterEntry } from '../src/compile.ts'
import { GAMES, MOODS, SOUND, type Scene } from '../src/contracts.ts'
import { DAY_MOODS, NEWS } from '../src/days.ts'
import { hasGolden, loadRoad } from '../src/load.ts'
import { walk } from '../src/parse.ts'
import { ALLIES, TOKENS } from '../src/tokens.ts'

const roster: RosterEntry[] = Array.from({ length: 5 }, (_, i) => ({ id: 'actor-' + i, name: 'Invented ' + i, party: 1 }))

it('uses the engine’s own moods, tokens and kinds of sound', () => {
  expect(MOODS).toEqual(ENGINE_MOODS)
  expect(TOKENS.filter((token) => !(ALLIES as readonly string[]).includes(token)).sort()).toEqual([...ENGINE_TOKENS].sort())
  expect(SOUND_KINDS.every((kind) => SOUND.test(`${kind}/a-name`))).toBe(true)
})

// The golden roads are private, so these run where the story home is (never in CI).
if (!hasGolden()) it.skip('plays the golden roads (they live in uma-story/golden, not on this machine)', () => {})
else describe.each(GAMES)('%s', (game) => {
  const road = loadRoad(game)
  const pieces = packPieces(road, roster)

  it('has nothing wrong with it, by the engine’s own check', () => { expect(checkPieces(pieces)).toEqual([]) })

  it('opens in the engine, the same bytes every time', async () => {
    const { ref, files } = await compile(road, roster)
    expect((await compile(road, roster)).ref).toEqual(ref)
    const read = memoryFiles(files)
    expect(await readPointer(read, 'stand-in')).toEqual(ref)
    const library = openLibrary(await openLayer(ref, read, game), undefined)
    expect(await library.find('heroine/actor-0/date/1/night', 'scene')).toBeUndefined()
    expect(await library.find('heroine/actor-0/perk/true-love', 'line')).toBeUndefined()
    expect(await library.find('heroine/actor-0/opening-1', 'scene')).toBeDefined()
    expect((await library.person('actor-0'))?.name).toBe('Invented 0')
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
    for (const her of ['anyone', 'actor-0']) {
      ends = 0
      for (const piece of roadFor(road, { id: her })) if (piece.kind === 'scene') play(piece.data as Scene, her, {})
      expect(ends).toBeGreaterThan(150)
    }
  })
  it('makes her road out to her: her four friends, and facts of her own', () => {
    const gathering = pieces.find((piece) => piece.id === 'heroine/actor-0/gathering')!.data as Scene
    expect(gathering.cast).toEqual(expect.arrayContaining(['actor-0', 'actor-1', 'actor-2', 'actor-3', 'actor-4']))
    expect(JSON.stringify(gathering)).not.toMatch(/ally\d/)
    expect(JSON.stringify(pieces.filter((piece) => piece.id.startsWith('heroine/actor-0/')))).not.toContain('fact/anyone')
  })
  it('limits named packs to shared scenes with or without personalized allies', async () => {
    const shared = packPieces(road, roster, false)
    expect(shared.filter((piece) => piece.kind === 'person' && 'party' in piece.data)).toHaveLength(roster.length)
    expect(shared.some(({ id }) => id.startsWith('heroine/anyone/'))).toBe(false)
    const { ref, files } = await compile(road, roster, false)
    const library = openLibrary(await openLayer(ref, memoryFiles(files), game), undefined)
    expect((await library.find('heroine/actor-0/opening-1', 'scene'))?.data.cast).toContain('actor-0')
    expect(await library.find('heroine/actor-0/courtship', 'scene')).toBeUndefined()
    expect(await library.find('heroine/unlisted/courtship', 'scene')).toBeUndefined()
    await library.meet()
    expect(library.restrictsCourtship('actor-0')).toBe(true)
    expect(library.restrictsCourtship('unlisted')).toBe(true)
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
  it('keeps date scenes in the anonymous sample and does not lend them to named characters', async () => {
    const { ref, files } = await compile(road)
    const library = openLibrary(await openLayer(ref, memoryFiles(files), game), undefined)
    expect(await library.find('heroine/anyone/date/1/night', 'scene')).toBeDefined()
    expect(await library.find('heroine/unlisted/date/1/night', 'scene')).toBeUndefined()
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
