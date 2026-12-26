// Every kind of piece, checked and compiled, on a golden folder of invented text. This is what runs in CI.
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { checkPieces, memoryFiles, openLayer, openLibrary, readScene, type Answers } from '@luismlorenzana/uma-engine'
import { afterAll, describe, expect, it } from 'vitest'
import { askedOf, FOE_LINES, worldOf } from '../src/asked.ts'
import { CHAPTERS, CHATS } from '../src/campaign.ts'
import { checkRoad, missing, type Road } from '../src/check.ts'
import { compile, packPieces, roadFor, SHARED } from '../src/compile.ts'
import { GAMES, type Chapter, type Piece, type Scene } from '../src/contracts.ts'
import { campaignPieces } from '../src/fill.ts'
import { loadRoadFrom } from '../src/load.ts'
import { registerProblems } from '../src/registers.ts'
import { TEMPERS } from '../src/tempers.ts'
import { invented, inventedRegisters, writeGolden } from './golden.ts'

const folder = mkdtempSync(join(tmpdir(), 'golden-'))
afterAll(() => rmSync(folder, { recursive: true, force: true }))
const registers = inventedRegisters(), cast = { registers, approved: registers.people.slice(0, 5).map(({ id }) => id) }, OWNERS = { farm: [], cyber: [], quest: [] }

describe.each(GAMES)('an invented %s', (game) => {
  const road = loadRoadFrom(game, writeGolden(join(folder, game), invented(game)))
  const pieces = packPieces(road, cast), byId = new Map(pieces.map((piece) => [piece.id, piece]))
  const of = <K extends Piece['kind']>(kind: K) => pieces.filter((piece): piece is Piece<K> => piece.kind === kind)
  const chapters = new Map(of('chapter').map((piece) => [piece.id, piece.data as Chapter]))

  it('has every kind of piece, breaks no rule and is missing nothing', () => {
    expect(checkRoad(road, OWNERS).findings).toEqual([])
    const rows = missing(road)
    expect(rows.filter(({ have, of }) => have !== of)).toEqual([])
    expect(rows.length).toBeGreaterThan(12)
  })
  it('makes a pack the engine finds nothing wrong with, the same bytes every time', async () => {
    expect(checkPieces(pieces)).toEqual([])
    const { ref, files } = await compile(road, cast)
    expect((await compile(road, cast)).ref).toEqual(ref)
    const library = openLibrary(await openLayer(ref, memoryFiles(files), game), undefined)
    const [first] = CHAPTERS[game].filter(({ per }) => per === 'party')
    expect((await library.find(`party/40/${first!.id}`, 'chapter'))?.data).toEqual(chapters.get(`party/40/${first!.id}`))
    expect(await library.find('party/40/chat/five/1', 'scene')).toBeDefined()
    expect((await library.person('under-7'))?.name).toBe('Under 7')
  })
  it('has every chapter, for all forty parties, twenty pairs and five homes', () => {
    const count = { party: 40, pair: 20, home: 5, game: 1, heroine: 0 }
    expect(chapters.size).toBe(CHAPTERS[game].reduce((sum, { per }) => sum + count[per], 0))
    for (const [id, chapter] of chapters) {
      expect(chapter.steps.every(({ scene }) => byId.get(scene)?.kind === 'scene'), id).toBe(true)
      expect(chapter.cast, id).toHaveLength(5)
      expect(chapter.cast.every((her) => registers.people.some((person) => person.id === her)), id).toBe(true)
    }
    for (const [kind, each] of Object.entries(CHATS[game])) expect(of('scene').filter(({ id }) => new RegExp(`^party/\\d+/chat/${kind}/`).test(id))).toHaveLength(40 * each)
    const two = of('scene').filter(({ id }) => /^party\/1\/chat\/(two|lamp)\//.test(id)).map(({ data }) => [...(data as Scene).cast].sort().join())
    expect(new Set(two).size).toBe(two.length)
  })
  it('plays from its first chapter to its ending and the true ending', () => {
    const done = new Set(registers.people.map(({ id }) => `heroine/${id}/gathering`)), left = new Set(chapters.keys()), order: string[] = []
    for (let open = true; open;) {
      open = false
      for (const id of left) if (chapters.get(id)!.after.every((piece) => done.has(piece))) { done.add(id); left.delete(id); order.push(id); open = true }
    }
    expect([...left]).toEqual([])
    expect(order[0]).toBe('story/first-day')
    expect(order.slice(-2)).toEqual(['story/ending', 'story/true-ending'])
    // Acts come in order: no chapter waits for a later one.
    for (const [id, { after, act }] of chapters) for (const piece of after) if (chapters.has(piece)) expect(chapters.get(piece)!.act, id).toBeLessThanOrEqual(act)
  })
  it('fills a chapter with its own people, its own foe and a fight of its own', () => {
    const { id } = CHAPTERS[game].find(({ per, foes }) => per === 'pair' && foes?.includes('lieutenant'))!
    const all = (n: number) => JSON.stringify(pieces.filter((piece) => piece.id.startsWith(`pair/${n}/${id}`)))
    expect(all(3)).toContain('actor-5-1')
    expect(all(3)).toContain('actor-6-1')
    expect(all(3)).toContain('Party 6')
    expect(all(3)).toContain(`"battle":"pair/3/${id}/objective"`)
    expect(all(3)).not.toMatch(/actor-7-|under-7|"(ally1|sister|lieutenant2?|herald)"|\{(party|home|sisterparty|lieutenant|herald)\}/)
    expect(chapters.get(`pair/3/${id}`)!.foes).toContain('under-5')
  })
  it('writes a chapter in the journal as it ends, and opens a talk with each one', () => {
    for (const [id, { steps, journal, thread }] of chapters) {
      const last = (byId.get(steps.at(-1)!.scene)!.data as Scene).steps
      expect(last.at(-1), id).toEqual({ note: journal, thread })
      for (const { scene } of steps.slice(0, -1)) expect(JSON.stringify(byId.get(scene)!.data), scene).not.toContain('"note"')
    }
    const party = CHAPTERS[game].filter(({ per }) => per === 'party').map(({ id }) => `party/3/${id}`), opens = (kind: string, n: number) => (byId.get(`party/3/chat/${kind}/${n}`)!.data as Scene).opens
    expect(opens('two', 1)).toEqual({ after: [party[0]] })
    expect(opens('five', 1)).toEqual({ after: [party[1]] })
    if (game === 'farm') expect(opens('lamp', 2)).toEqual({ after: [party[1]], at: 'lamp' })
  })
  it('closes the door on every night, and on nothing else', () => {
    const road = roadFor(loadRoadFrom(game, join(folder, game))), shut = road.filter(({ kind, data }) => kind === 'scene' && (data as Scene).steps.some((step) => 'door' in step)).map(({ id }) => id.replace('heroine/anyone/', ''))
    expect(shut).toEqual([1, 2, 3, 4, 5, 6, 7].map((n) => `date/${n}/night`))
  })
  it('reaches an end down every branch of every chapter and chat', () => {
    let ends = 0
    const play = (scene: Scene, answers: Answers) => {
      const { whole, beats } = readScene(scene, answers, 'actor-1-1'), last = beats.at(-1)!
      if (whole) ends++
      else if (last.kind === 'choice') for (const option of last.options) play(scene, { ...answers, [last.id]: option.id })
      else if (last.kind === 'battle') play(scene, { ...answers, [`battle:${last.encounter}`]: 'won' })
      else throw new Error('stuck')
    }
    for (const piece of of('scene')) if (/^(party\/1|pair\/1|home\/home-1|story)\//.test(piece.id)) play(piece.data as Scene, {})
    expect(ends).toBeGreaterThan(50)
  })
  it('reads each Heroine in her own temperament, and the same things happen', async () => {
    // Party 1 has one of each.
    const { ref, files } = await compile(road, cast), library = openLibrary(await openLayer(ref, memoryFiles(files), game), undefined)
    const told = async (name: string) => Promise.all(TEMPERS.map(async (_, i) => { const { data } = (await library.find(`heroine/actor-1-${i + 1}/${name}`, 'scene'))!; return JSON.stringify(data.steps.filter((step) => 'narrate' in step)) }))
    expect(new Set(await told('met')).size).toBe(TEMPERS.length)
    // A piece nobody wrote for her temperament is everyone's.
    expect(new Set(await told('out/1')).size).toBe(1)
    // The road is there once for each temperament, not once for each of the two hundred.
    expect(new Set(pieces.filter(({ id }) => id.startsWith('heroine/')).map(({ id }) => id.split('/')[1]))).toEqual(new Set(['anyone', 'anyone-cool', 'anyone-gentle', 'anyone-grand', 'anyone-sly']))
    expect(SHARED).not.toContain('met')
  })
  it('carries what the battles and Life asked for', () => {
    const ids = new Set(roadFor(road).map(({ id }) => id.replace('heroine/anyone/', '')))
    for (const { id } of askedOf(game)) expect(ids).toContain(id)
    expect(JSON.stringify(roadFor(road).find(({ id }) => id.endsWith('/talk/met/1')))).toContain('"way":"listen"')
    for (const { id } of worldOf(game)) if (!id.startsWith('foe/')) expect(byId.get(id)?.kind, id).toBe('scene')
    const [what] = FOE_LINES[game][0]!
    for (const { slot } of registers.foes) expect(byId.get(`foe/${slot}/${what}/1`)?.data, slot).toMatchObject({ say: slot })
  })
})

describe('what the checker says about the new kinds', () => {
  const files = invented('farm')
  let n = 0
  const rules = (change: (files: Record<string, string>) => void, piece: string) => {
    const mine = { ...files }
    change(mine)
    return checkRoad(loadRoadFrom('farm', writeGolden(join(folder, `case-${n++}`), mine)), OWNERS).findings.filter((finding) => finding.piece === piece).map(({ rule }) => rule)
  }
  const replace = (file: string, from: string | RegExp, to: string) => (all: Record<string, string>) => { const text = all[file]!.replace(from, () => to); if (text === all[file]) throw new Error('nothing changed'); all[file] = text }

  it('a folder without them is only counted', () => {
    const plain = Object.fromEntries(Object.entries(files).filter(([name]) => !name.includes('/')))
    const road = loadRoadFrom('farm', writeGolden(join(folder, 'plain'), plain))
    expect(checkRoad(road, OWNERS).findings).toEqual([])
    const rows = missing(road)
    expect(rows.find(({ kind }) => kind === 'campaign chapters')).toEqual({ kind: 'campaign chapters', have: 0, of: CHAPTERS.farm.length })
    expect(rows.filter(({ needed, have, of }) => needed && have !== of)).toEqual([])
  })
  it('a temperament may not change what happens', () => {
    expect(rules(replace('voices/sly.road', '- other |', '- another |'), 'sly/met')).toContain('shape')
    expect(rules((all) => { all['voices/sly.road'] = all['voices/cool.road']! }, 'sly/met')).toContain('voice')
    expect(rules(replace('voices/sly.road', '# met |', '# elsewhere |'), 'sly/elsewhere')).toContain('unknown')
    expect(() => rules((all) => { all['voices/slyy.road'] = all['voices/sly.road']! }, '')).toThrow('no temperament is called that')
  })
  it('a chapter is whole or not there', () => {
    expect(rules(replace('campaign/chapters.road', /# chapter\/strike\/camp[^#]+/, ''), 'chapter/strike/camp')).toContain('missing')
    expect(rules(replace('campaign/chapters.road', /# chapter\/strike \|[^#]+/, ''), 'chapter/strike')).toContain('missing')
    expect(rules(replace('campaign/chapters.road', '@battle road', '@battle other'), 'chapter/strike/road')).toContain('battle')
    expect(rules(replace('campaign/chapters.road', '# chapter/strike/hook |', '# chapter/strike/extra |'), 'chapter/strike/extra')).toContain('unknown')
  })
  it('a chapter names only who is in it, and asks only what its own people chose', () => {
    expect(rules(replace('campaign/chapters.road', /(?<=# chapter\/strike \|[^#]+)\{home\}/, '{sisterparty}'), 'chapter/strike')).toContain('cast')
    expect(rules(replace('campaign/chapters.road', '@if choice/chapter/strike/choice/answer = one', '@if tier = dating'), 'chapter/strike/end')).toContain('when')
    expect(rules(replace('campaign/chapters.road', '@if choice/chapter/strike/choice/answer = one', '@if choice/chapter/crossing/choice/answer = one'), 'chapter/strike/end')).toContain('when')
  })
  it('nobody names the bar, and a foe’s line is hers', () => {
    expect(rules(replace('campaign/chapters.road', /(?<=# chapter\/strike\/hook \|[^\n]+\n)/, 'Her Spark is low.\n'), 'chapter/strike/hook')).toContain('bar')
    expect(rules(replace('world/lines.road', 'foe: ', ''), 'foe/lieutenant/talk/1')).toContain('line')
    expect(rules(replace('world/lines.road', /(?<=# street\/1 \|[^\n]+\n)/, 'Ask {ally1}. '), 'street/1')).toContain('cast')
  })
  it('nothing is written past a door, or behind one that isn’t a night’s', () => {
    expect(rules(replace('1-road.road', /(?<=# date\/1\/night \|[^\n]+\n)/, 'It is late.\n@door\n'), 'date/1/night')).toContain('door')
    expect(rules(replace('1-road.road', /(?<=# met \|[^\n]+\n)/, '@door\n'), 'met')).toContain('door')
    expect(rules(replace('1-road.road', '@earn tier/met', '@earn tier/met\n@note It went {well}.'), 'met')).toContain('token')
  })
  it('a way is one of the six', () => { expect(() => rules(replace('1-road.road', '[listen]', '[shout]'), '')).toThrow('no way called "shout"') })
})

describe('the registers', () => {
  const road = (): Road => loadRoadFrom('farm', join(folder, 'farm'))
  it('hold together, or fill nothing', () => {
    expect(registerProblems(registers)).toEqual([])
    const [first, ...rest] = registers.parties
    const broken = { ...registers, parties: [{ ...first!, members: first!.members.slice(1), lieutenant: 'nobody' }, ...rest] }
    expect(registerProblems(broken)).toEqual(expect.arrayContaining(['party 1 has 4 members', "party 1's foe isn't in the register", "actor-1-1 isn't in party 1"]))
    expect(() => campaignPieces(road(), broken)).toThrow("The registers can't fill a campaign")
  })
  it('say when a chapter needs somebody they leave out', () => {
    expect(() => campaignPieces(road(), { ...registers, last: [] })).toThrow('needs "queen"')
  })
})
