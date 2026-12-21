import { describe, expect, it } from 'vitest'
import { beats } from '../src/beats.ts'
import { BOOKS } from '../src/books.ts'
import { checkRoad, sharedLines } from '../src/check.ts'
import { ANY, compile } from '../src/compile.ts'
import { GAMES } from '../src/contracts.ts'
import { HOLD, isHeld } from '../src/hold.ts'
import { loadRoad, loadRoads } from '../src/load.ts'
import { flatRuns, longest, measure } from '../src/measure.ts'
import { parseRoad } from '../src/parse.ts'
import { fill } from '../src/tokens.ts'

const cast = new Set(BOOKS.farm.cast.map((entry) => entry.id))
const parse = (text: string) => parseRoad(text, 'test.road', cast)
const rulesOf = (text: string, id: string) =>
  checkRoad({ game: 'farm', book: BOOKS.farm, pieces: parse(text) }).findings.filter((finding) => finding.piece === id).map((finding) => finding.rule)

describe('the roads', () => {
  it.each(GAMES)('%s has every piece and breaks no rule', (game) => {
    const road = loadRoad(game)
    expect(checkRoad(road).findings).toEqual([])
    expect(road.pieces.map((piece) => piece.id).sort()).toEqual(beats(game).map((beat) => beat.id).sort())
  })
  it('share the beats and not a line', () => { expect(sharedLines(loadRoads())).toEqual([]) })
})

describe('the format', () => {
  it('reads narration, lines, moods, choices and conditions', () => {
    const [piece] = parse('# met | A title\n@place assembly\nIt rains.\nher [shy]: Oh.\n? lamp\n- hold | Hold it.\n  her: Thanks.\n- drop | Drop it.\n  It breaks.\n@if tier = dating\n  her: Love.\n@else\n  her: Friend.\n@earn tier/met')
    expect(piece!.scene).toEqual({
      id: 'met', title: 'A title', place: 'assembly', cast: ['her'],
      steps: [
        { narrate: 'It rains.' }, { say: 'her', line: 'Oh.', mood: 'shy' },
        { choice: 'lamp', options: [{ id: 'hold', label: 'Hold it.', then: [{ say: 'her', line: 'Thanks.' }] }, { id: 'drop', label: 'Drop it.', then: [{ narrate: 'It breaks.' }] }] },
        { when: 'tier', is: 'dating', then: [{ say: 'her', line: 'Love.' }], else: [{ say: 'her', line: 'Friend.' }] },
        { earn: 'tier/met' },
      ],
    })
  })
  it('says where a mistake is', () => {
    expect(() => parse('# met | A title\nnobody: Hello.')).toThrow('test.road:2 "nobody" isn\'t in this book\'s cast')
    expect(() => parse('# met | A title\nher [cross]: Hello.')).toThrow('no mood called "cross"')
    expect(() => parse('# met | A title\nIt rains.\n    Too deep.')).toThrow('indented under nothing')
  })
})

describe('the checker', () => {
  it('finds a choice that leads nowhere, and two that answer the same', () => {
    expect(rulesOf('# met | T\n? a\n- x | Go.\n- y | Stay.\n  her: Good.', 'met')).toContain('choice')
    expect(rulesOf('# met | T\n? a\n- x | Go.\n  her: Good.\n- y | Stay.\n  her: Good.', 'met')).toContain('choice')
  })
  it('finds a token nobody fills, and a pronoun whose verb would break', () => {
    expect(rulesOf('# met | T\nHello, {mayor}.', 'met')).toContain('token')
    expect(rulesOf('# met | T\nher: {they} are late.', 'met')).toContain('token')
    expect(rulesOf('# met | T\nher: {they} said so.', 'met')).not.toContain('token')
  })
  it('keeps the lines: youth, the player’s body, an unnamed "he", her family', () => {
    expect(rulesOf('# met | T\nThat girl is here.', 'met')).toContain('lines')
    expect(rulesOf('# met | T\nShe touches your hair.', 'met')).toContain('lines')
    expect(rulesOf('# met | T\nHe waves.', 'met')).toContain('lines')
    expect(rulesOf('# met | T\n% he = a pigeon\nHe waves.', 'met')).not.toContain('lines')
    expect(rulesOf('# met | T\nher: Ask my sister.', 'met')).toContain('claims')
  })
  it('wants a yes that is only earned by saying it', () => {
    const answer = (inside: string, after: string) => `# courtship | T\n? yes\n- yes | Yes.\n  her: Good.\n${inside}- not-yet | Not yet.\n  her: All right.\n${after}`
    expect(rulesOf(answer('  @earn tier/dating\n', ''), 'courtship')).not.toContain('consent')
    expect(rulesOf(answer('', '@earn tier/dating'), 'courtship')).toContain('consent')
  })
  it('wants both answers to an invitation', () => {
    expect(rulesOf('# date/1/invite | T\n? a\n- stay | Stay.\n  her: Good.\n- later | Later.\n  her: Fine.', 'date/1/invite')).toContain('consent')
  })
  it('keeps each book’s names at home', () => { expect(rulesOf('# met | T\nThe Homestretch is here.', 'met')).toContain('name') })
  it('finds a condition that can never be true', () => {
    expect(rulesOf('# met | T\n@if piece/opening-9 = played\n  her: Hello.', 'met')).toContain('when')
  })
})

describe('the counts', () => {
  it('count only the longest path a player reads', () => {
    const [piece] = parse('# met | T\nOne two three.\n? a\n- x | Go.\n  her: One.\n- y | Stay.\n  her: One two three four.')
    expect(longest(piece!.scene.steps)).toBe(7)
    expect(measure([piece!.scene.steps])).toMatchObject({ words: 8, spoken: 2, line: 2.5, short: 1 })
  })
  it('flag three long lines the same length, and let a quick exchange be', () => {
    const line = (count: number) => `her: ${Array.from({ length: count }, () => 'word').join(' ')}`
    expect(flatRuns(parse(`# met | T\n${line(9)}\n${line(10)}\n${line(11)}`)[0]!.scene.steps)).toHaveLength(1)
    expect(flatRuns(parse(`# met | T\n${line(2)}\n${line(3)}\n${line(4)}`)[0]!.scene.steps)).toHaveLength(0)
  })
})

describe('tokens', () => {
  it('fill, and never leave a hole', () => {
    expect(fill('{her} likes {them}, {name}.', { her: 'Marigold', name: 'Robin', pronouns: 'she' })).toBe('Marigold likes her, Robin.')
    expect(() => fill('In {place}.', {})).toThrow('Nothing to say for {place}')
  })
})

describe('the pack', () => {
  it('covers every Heroine with one road, and is the same every time', () => {
    const road = loadRoad('quest')
    const { pack, files } = compile(road)
    expect(compile(road).pack).toEqual(pack)
    expect(Object.keys(pack.parts)).toEqual(['opening', 'tiers', 'talks', 'table', 'dates', 'calendar', 'perks', 'ending', 'guide', 'hold'])
    const opening = JSON.parse(files.find((file) => file.path === pack.parts.opening!.path)!.body) as { id: string; source: string; data: { id: string } }[]
    expect(opening.map((piece) => piece.id)).toEqual(['opening-1', 'opening-2', 'gathering'].map((id) => ANY + id))
    expect(opening.every((piece) => piece.source === 'stand-in' && piece.data.id === piece.id)).toBe(true)
  })
  it('holds the romance from ten Heroines, and never their openings', () => {
    expect(HOLD.heroines).toHaveLength(10)
    const held = HOLD.heroines[0]!
    expect(isHeld(held, 'gathering')).toBe(false)
    expect(beats('farm').filter((beat) => beat.part !== 'opening').every((beat) => isHeld(held, beat.id))).toBe(true)
    expect(isHeld('somebody-else', 'date/1/night')).toBe(false)
  })
})
