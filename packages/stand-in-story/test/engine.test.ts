// The packs against the engine they're made for.
import { LOOKS, MOODS as ENGINE_MOODS, partOf, TOKENS as ENGINE_TOKENS, unknownTokens } from '@luismlorenzana/uma-engine'
import { describe, expect, it } from 'vitest'
import { beats } from '../src/beats.ts'
import { compile, packPieces, roadFor, type RosterEntry } from '../src/compile.ts'
import { GAMES, MOODS, SOUND, soundOf, type Scene, type Step } from '../src/contracts.ts'
import { HOLD } from '../src/hold.ts'
import { loadRoad } from '../src/load.ts'
import { walk } from '../src/parse.ts'
import { ALLIES, TOKENS } from '../src/tokens.ts'

const ID = /^[a-z0-9]+(?:[._-][a-z0-9]+)*$/
const roster: RosterEntry[] = [...Array.from({ length: 5 }, (_, i) => ({ id: `actor-${i}`, name: `Invented ${i}`, party: 1 })), { id: HOLD.heroines[0]!, name: 'Held', party: 2 }]
const linesOf = (steps: readonly Step[]) => [...walk(steps)].flatMap((step) => ('say' in step ? [step.line] : 'narrate' in step ? [step.narrate] : 'choice' in step ? step.options.map((option) => option.label) : []))

it('uses the engine’s own moods and tokens', () => {
  expect(MOODS).toEqual(ENGINE_MOODS)
  expect(TOKENS.filter((token) => !(ALLIES as readonly string[]).includes(token)).sort()).toEqual([...ENGINE_TOKENS].sort())
  expect(LOOKS.length).toBeGreaterThan(0)
})

describe.each(GAMES)('%s', (game) => {
  const road = loadRoad(game)
  const { pack, files, ref } = compile(road, roster)
  const pieces = packPieces(road, roster)

  it('builds the same bytes every time, in the layout a game serves', () => {
    expect(compile(road, roster).ref).toEqual(ref)
    const pointer = JSON.parse(files.get('stand-in.json')!) as { pack: { release: string; sha256: string } }
    expect(JSON.parse(files.get(`packs/${pointer.pack.release}.${pointer.pack.sha256}.json`)!)).toEqual(pack)
    for (const part of Object.values(pack.parts)) expect(files.has(part.path)).toBe(true)
    expect(partOf('heroine/actor-0/date/1/night', pack.parts)).toBe('heroine/actor-0')
  })
  it('has only ids the engine accepts, each once', () => {
    expect(pieces.filter((piece) => !piece.id.split('/').every((part) => ID.test(part))).map((piece) => piece.id)).toEqual([])
    expect(new Set(pieces.map((piece) => piece.id)).size).toBe(pieces.length)
  })
  it('leaves no token the engine can’t fill, and names everyone who speaks', () => {
    const people = new Set(pieces.filter((piece) => piece.kind === 'person').map((piece) => piece.id.slice(7)))
    const places = new Set(pieces.filter((piece) => piece.kind === 'place').map((piece) => piece.id.slice(6)))
    for (const piece of pieces) if (piece.kind === 'scene') {
      const scene = piece.data as Scene
      expect(linesOf(scene.steps).flatMap(unknownTokens)).toEqual([])
      for (const id of scene.cast) expect(people.has(id), `${piece.id} casts ${id}`).toBe(true)
      expect(scene.place === 'here' || places.has(scene.place), `${piece.id} is at ${scene.place}`).toBe(true)
    }
  })
  it('makes her road out to her: her four friends, and facts of her own', () => {
    const gathering = pieces.find((piece) => piece.id === 'heroine/actor-0/gathering')!.data as Scene
    expect(gathering.cast).toEqual(expect.arrayContaining(['actor-0', 'actor-1', 'actor-2', 'actor-3', 'actor-4']))
    expect(JSON.stringify(gathering)).not.toMatch(/ally\d/)
    expect(JSON.stringify(pieces.filter((piece) => piece.id.startsWith('heroine/actor-0/')))).not.toContain('fact/anyone')
  })
  it('gives a held Heroine her opening and nothing after', () => {
    expect(roadFor(road, { id: HOLD.heroines[0]! }).map((piece) => piece.id.split('/').slice(2).join('/')).filter((id) => !id.startsWith('battle/'))).toEqual(HOLD.serves.filter((id) => !id.endsWith('*')))
    expect(roadFor(road)).toHaveLength(beats(game).length)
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
  it('asks for sounds the engine can look up', () => {
    const sounds = pieces.flatMap((piece) => (piece.kind === 'scene' ? [...walk((piece.data as Scene).steps)].flatMap((step) => soundOf(step) ?? []) : []))
    expect(sounds.length).toBeGreaterThan(20)
    expect(sounds.filter((sound) => !SOUND.test(sound))).toEqual([])
  })
  it('opens a date on its day, and asks at the end of it', () => {
    const invite = roadFor(road).find((piece) => piece.id === 'heroine/anyone/date/1/invite')!.data as Scene
    const last = invite.steps.at(-1)!
    expect('choice' in last && last.options.map((option) => option.id)).toEqual(['stay', 'not-tonight'])
    expect(invite.steps.length).toBeGreaterThan(8)
  })
})
