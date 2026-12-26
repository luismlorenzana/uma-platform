// The packs against the engine they're made for: its loader opens them, its checker reads them, and its player plays them.
import { ALLIES as ENGINE_ALLIES, checkPieces, memoryFiles, MOODS as ENGINE_MOODS, openLayer, openLibrary, readPointer, readScene, SOUND_KINDS, TOKENS as ENGINE_TOKENS, type Answers } from '@luismlorenzana/uma-engine'
import { describe, expect, it } from 'vitest'
import { beats } from '../src/beats.ts'
import { compile, packPieces, roadFor } from '../src/compile.ts'
import { GAMES, MOODS, SOUND, type Scene } from '../src/contracts.ts'
import { DAY_MOODS, NEWS } from '../src/days.ts'
import { hasGolden, loadRoad } from '../src/load.ts'
import { ALLIES, TOKENS } from '../src/tokens.ts'
import { inventedRegisters } from './golden.ts'

const registers = inventedRegisters(), cast = { registers, approved: ['actor-1-1'] }

it('uses the engine’s own moods, tokens and kinds of sound', () => {
  expect(MOODS).toEqual(ENGINE_MOODS)
  expect(ALLIES).toEqual(ENGINE_ALLIES)
  expect(TOKENS.filter((token) => !(ALLIES as readonly string[]).includes(token)).sort()).toEqual([...ENGINE_TOKENS].sort())
  expect(SOUND_KINDS.every((kind) => SOUND.test(`${kind}/a-name`))).toBe(true)
})

// The golden roads are private, so these run where the story home is (never in CI).
if (!hasGolden()) it.skip('plays the golden roads (they live in uma-story/golden, not on this machine)', () => {})
else describe.each(GAMES)('%s', (game) => {
  const road = loadRoad(game)
  const pieces = packPieces(road, cast)
  const open = async (who?: typeof cast) => { const { ref, files } = await compile(road, who), library = openLibrary(await openLayer(ref, memoryFiles(files), game), undefined); await library.meet(); return library }

  it('has nothing wrong with it, by the engine’s own check', () => { expect(checkPieces(pieces)).toEqual([]) })

  it('opens in the engine, the same bytes every time', async () => {
    const { ref, files } = await compile(road, cast)
    expect((await compile(road, cast)).ref).toEqual(ref)
    expect(await readPointer(memoryFiles(files), 'stand-in')).toEqual(ref)
    const library = await open(cast)
    expect(library.heroines()).toHaveLength(200)
    expect((await library.person('actor-1-1'))?.name).toBe('Invented 1 1')
  })

  it('reaches an end down every branch of every scene', () => {
    let ends = 0
    const play = (scene: Scene, answers: Answers) => {
      const { whole, beats: read } = readScene(scene, answers, 'anyone')
      const last = read.at(-1)!
      if (whole) { ends++; expect(read.length).toBeGreaterThan(1) }
      else if (last.kind === 'choice') for (const option of last.options) play(scene, { ...answers, [last.id]: option.id })
      else if (last.kind === 'battle') play(scene, { ...answers, [`battle:${last.encounter}`]: 'won' })
      else throw new Error('stuck')
    }
    for (const piece of roadFor(road)) if (piece.kind === 'scene') play(piece.data as Scene, {})
    expect(ends).toBeGreaterThan(150)
  })
  it('makes her road out to her: her four friends, and facts of her own', async () => {
    const library = await open(cast), gathering = (await library.find('heroine/actor-1-1/gathering', 'scene'))!.data
    expect(gathering.cast).toEqual(expect.arrayContaining(['actor-1-1', 'actor-1-2', 'actor-1-3', 'actor-1-4', 'actor-1-5']))
    expect(JSON.stringify(gathering)).not.toMatch(/ally\d/)
    for (const { id, kind } of await library.list('heroine/actor-1-1')) expect(JSON.stringify(await library.find(id, kind)), id).not.toMatch(/(?:fact|heroine)\/anyone|"anyone"|ally\d/)
  })
  it('gives the whole road to whoever’s been reviewed, and only the shared scenes to everybody else', async () => {
    const library = await open(cast)
    expect(await library.find('heroine/actor-1-1/courtship', 'scene')).toBeDefined()
    expect(await library.find('heroine/actor-1-1/date/1/night', 'scene')).toBeDefined()
    expect(library.restrictsCourtship('actor-1-1')).toBe(false)
    expect(await library.find('heroine/actor-1-2/opening-1', 'scene')).toBeDefined()
    for (const piece of ['met', 'courtship', 'date/1/night', 'out/1']) expect(await library.find(`heroine/actor-1-2/${piece}`, 'scene'), piece).toBeUndefined()
    expect(library.restrictsCourtship('actor-1-2')).toBe(true)
    expect(() => packPieces(road, { registers, approved: ['somebody'] })).toThrow('nobody in this game')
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
  it('hands the opening to the fight and picks it up again', () => {
    const opening = roadFor(road).find((piece) => piece.id === 'heroine/anyone/opening-2')!.data as Scene
    const at = opening.steps.findIndex((step) => 'battle' in step)
    expect(opening.steps[at]).toEqual({ battle: 'opening' })
    expect(opening.steps.length - at).toBeGreaterThan(4)
  })
  it('keeps the road in the anonymous sample, and lends it to nobody', async () => {
    const library = await open()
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
