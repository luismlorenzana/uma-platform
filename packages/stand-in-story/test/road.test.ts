import { describe, expect, it } from 'vitest'
import { beats } from '../src/beats.ts'
import { BOOKS } from '../src/books.ts'
import { checkRoad, sharedLines } from '../src/check.ts'
import { GAMES } from '../src/contracts.ts'
import { parseDays } from '../src/days.ts'
import { CLEARED, HOLD, isHeld, whyHeld } from '../src/hold.ts'
import { loadRoad, loadRoads } from '../src/load.ts'
import { flatRuns, longest, measure } from '../src/measure.ts'
import { parseRoad } from '../src/parse.ts'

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
    expect(() => parse('# met | A title\nShe waits. her: Well?')).toThrow('"her:" is stuck inside a narration')
    expect(parse('# met | A title\nher [tearful-joy]: Oh.')[0]!.scene.steps).toEqual([{ say: 'her', mood: 'tearful-joy', line: 'Oh.' }])
    expect(() => parse('# met | A title\nShe waits. her [tearful-joy]: Oh.')).toThrow('stuck inside a narration')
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
    expect(rulesOf('# met | T\nher: {They|are|is} late.', 'met')).not.toContain('token')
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
  it('wants a choice in the first minute and a fight in the first three', () => {
    const long = Array.from({ length: 300 }, () => 'word').join(' ')
    const both = `# opening-1 | T\n${long}\n? a\n- x | Go.\n  Yes.\n- y | Stay.\n  No.\n# opening-2 | T\n${long} ${long}\n@battle opening\nWon.`
    expect(rulesOf(both, 'opening-1')).toContain('pace')
    expect(rulesOf(both, 'opening-2')).toContain('pace')
  })
  it('finds a sound nobody would hear', () => {
    expect(rulesOf('# met | T\nIt rains.\n@sound effect/door.close', 'met')).toContain('sound')
    expect(() => parse('# met | T\n@sound thunder\nIt rains.')).toThrow('no sound called "thunder"')
  })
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

describe('the small lines', () => {
  const four = '{a} has a hat.\n{b} has seen it.\nIt blew off.\n{b} has a hat.'
  it('read as a mood or a four-day story, and say what is missing', () => {
    expect(parseDays(`# news/1 | A hat\n${four}`, 'x').news[0]!.data.days).toHaveLength(4)
    expect(parseDays('# tell/sunny\n- One.\n- Two.\nwhy: Because.\ntold: Hello.', 'x').tells[0]!.data).toEqual({ see: ['One.', 'Two.'], why: 'Because.', told: 'Hello.' })
    expect(() => parseDays('# news/1 | A hat\nOne day.', 'x')).toThrow('needs a title and 4 days')
    expect(() => parseDays('# tell/sunny\n- One.', 'x')).toThrow('needs two')
  })
  it('are held to the same lines as the scenes', () => {
    const days = parseDays(`# news/1 | A hat\n{a} has met the {mayor}.\nHe waved.\n{b} is jealous.\n${'word '.repeat(30)}`, 'x')
    const rules = checkRoad({ game: 'farm', book: BOOKS.farm, pieces: [], days }).findings.filter((finding) => finding.piece === 'news/1').map((finding) => finding.rule)
    expect(rules).toEqual(expect.arrayContaining(['token', 'lines', 'length']))
  })
})

it('holds the romance from everyone on the list, and never their openings', () => {
  const first = ['hi3-cosmic-expression', 'pc-105901', 'pc-100201', 'gbf-kaguya', 'pc-106401', 'pc-106101', 'pc-104401', 'pc-107001', 'pc-106001', 'gbf-djeeta']
  expect(first.filter((id) => !HOLD.heroines.includes(id))).toEqual([])
  expect(HOLD.heroines.filter((id) => /^\d+$/.test(id))).toHaveLength(32)   // the whole racing cast
  expect(CLEARED.filter((id) => HOLD.heroines.includes(id))).toEqual([])
  expect(HOLD.heroines.length + new Set(CLEARED).size).toBe(200)
  expect(HOLD.heroines.every((id) => whyHeld(id))).toBe(true)
  const held = HOLD.heroines[0]!
  expect(isHeld(held, 'gathering')).toBe(false)
  expect(beats('farm').filter((beat) => beat.part !== 'opening').every((beat) => isHeld(held, beat.id) === (beat.part !== 'battle'))).toBe(true)
  expect(isHeld('somebody-else', 'date/1/night')).toBe(false)
})
