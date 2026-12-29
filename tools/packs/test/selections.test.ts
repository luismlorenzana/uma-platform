import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { soul, writeHomes } from './homes.ts'
import type { Homes } from '../src/homes.ts'
import { menuLabels, dateSelections, selections, type SourceSlot } from '../src/selections.ts'

function acceptInvented(
  homes: Homes, game: typeof games[number], files: Readonly<Record<string, unknown>>, status = 'accepted',
): void {
  const book = join(homes.story, 'books', game, 'book')
  const pieces = Object.entries(files).map(([path, data]) => {
    const bytes = JSON.stringify(data), file = join(book, path)
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, bytes)
    return { id: path, path, sha256: createHash('sha256').update(bytes).digest('hex') }
  })
  const slices = join(book, 'kit/slices')
  mkdirSync(slices, { recursive: true })
  writeFileSync(join(slices, 'invented.json'), JSON.stringify({ status, pieces }))
}

const games = ["farm","quest","cyberpunk"] as const
const party = [1, 2, 3, 4, 5].map(soul)
const blob = { scenes: { beta: { answers: [{ id: 'later', way: 'b', reply: 4 }, { id: 'soon', way: 'a', reply: 2 }], flags: ['marker'] } } }
const sha256 = createHash('sha256').update(JSON.stringify(blob)).digest('hex')
const file = 'supplement/scene.json'

describe.each(games)('%s: native binding audit', game => {
  it('refuses a review or a changed file, and attributes every selected part independently', () => {
    const folder = mkdtempSync(join(tmpdir(), 'reader-rehearsal-'))
    try {
      const homes = writeHomes(folder)
      const binding: SourceSlot = { game, owner: party[0]!, key: `heroine/${party[0]}/talk/met/1`, piece: file,
        path: file, sha256, selector: '/scenes/beta', part: 'personal' }
      const pick = (changes: Partial<SourceSlot> = {}) => selections(homes, game, party, [{ ...binding, ...changes }])[0]!
      acceptInvented(homes, game, { [file]: blob }, 'draft')
      expect(pick()).toMatchObject({ origin: 'golden', reason: 'no-accepted-receipt' })
      acceptInvented(homes, game, { [file]: blob })
      expect(pick()).toMatchObject({ origin: 'accepted', value: blob.scenes.beta })
      // Each layer has its own binding. The same label in a different part proves nothing.
      const positions = ['chapter', 'profile', 'seat', 'shared'] as const
      const fixtures = Object.fromEntries(positions.map(role => ['roles/' + role + '.json', { [role]: { stamp: role } }]))
      acceptInvented(homes, game, { [file]: blob, ...fixtures })
      const sources = positions.map((part, i) => {
        const name = 'roles/' + part + '.json'
        return { ...binding, owner: party[i + 1]!, part, key: 'item/' + part, selector: '/' + part, piece: name, path: name,
          sha256: createHash('sha256').update(JSON.stringify(fixtures[name])).digest('hex') }
      })
      const rows = selections(homes, game, party, [binding, ...sources])
      expect(rows.map(r => r.trace.owner)).toEqual(party)
      expect(rows.map(r => r.trace.part)).toEqual(['personal', ...positions])
      expect(new Set(rows.map(r => r.trace.path)).size).toBe(5)
      for (const [i, part] of positions.entries()) {
        const item = rows[i + 1]!
        expect(item).toMatchObject({ origin: 'accepted', trace: { sha256: sources[i]!.sha256 }, value: { stamp: part } })
      }
      const missing = selections(homes, game, party, sources.map((b, i) => i === 1 ? { ...b, selector: '/missing' } : b))
      expect(missing.map(r => r.origin)).toEqual(['accepted', 'golden', 'accepted', 'accepted'])
      expect(missing[1]!.trace.path).toEqual(sources[1]!.path)
      expect(pick({ path: 'unapproved.json' })).toMatchObject({ origin: 'golden', reason: 'unapproved-file' })
      expect(pick({ selector: '/scenes/omitted' })).toMatchObject({ origin: 'golden', reason: 'selector-missing' })
      expect(() => pick({ selector: '/scenes/beta/answers/0' })).toThrow()
      expect(() => pick({ game: games.find(code => code !== game)! })).toThrow()
      expect(() => pick({ selector: '/scenes/~5' })).toThrow()
      expect(pick({ selector: '/scenes/toString' })).toMatchObject({ reason: 'selector-missing' })
      expect(() => pick({ owner: party[1]! })).toThrow()
      expect(() => pick({ sha256: '0'.repeat(64) })).toThrow()
      expect(() => pick({ path: '../outside.json' })).toThrow()
      expect(() => selections(homes, game, party, [binding, binding])).toThrow()
      expect(() => selections(homes, game, party.slice(1), [binding])).toThrow()
      writeFileSync(join(homes.story, 'books', game, 'book', file), '{}')
      expect(() => pick()).toThrow()
    } finally { rmSync(folder, { recursive: true, force: true }) }
  })
  it('takes a personal supplement without renumbering the old road or borrowing a locked tier', () => {
    const tmp = mkdtempSync(join(tmpdir(), 'supplement-'))
    try {
      const homes = writeHomes(tmp)
      const owner = party[1]!, root = `heroine/${owner}/`
      const moods = ['sunny', 'fired-up', 'worn-out', 'elsewhere', 'restless', 'soft'] as const
      const first = Array.from({ length: 6 }, (_, n) => 'talk/met/' + (n + 1))
      const later = first.map(key => key.replace('/met/', '/trusted/'))
      const visits = ['out/1', 'out/2', 'out/3']
      const supplement = Object.fromEntries([...first, ...later, ...visits].map(k => [k, blob.scenes.beta]))
      const voices = Object.fromEntries(moods.map(key => [key, { see: ['x', 'y'], why: key, told: 'z' }]))
      const original = 'old/road.json', source = 'supplement/visits.json', daily = 'supplement/voice.json'
      const old = { base: 1 }
      acceptInvented(homes, game, { [original]: old, [source]: supplement, [daily]: voices })
      const bind = (keys: readonly string[], path: string, object: unknown, part: SourceSlot['part']): SourceSlot[] =>
        keys.map(key => ({ game, owner, piece: path, path, part, key: root + key,
          selector: '/' + key.replaceAll('/', '~1'), sha256: createHash('sha256').update(JSON.stringify(object)).digest('hex') }))
      const trace = selections(homes, game, party, [
        ...bind([...first, ...later, ...visits], source, supplement, 'personal'),
        ...bind(moods, daily, voices, 'tell').map(b => ({ ...b, key: root + 'tell' + b.selector })),
      ])
      expect(trace).toHaveLength(21)
      expect(trace.every(hit => hit.origin === 'accepted' && hit.trace.owner === owner)).toBe(true)
      expect(trace.slice(0, 6).map(hit => hit.trace.key)).toEqual(first.map(key => root + key))
      expect(trace.slice(6, 12).map(hit => hit.trace.key)).toEqual(later.map(key => root + key))
      expect(trace.slice(0, 15).map(hit => hit.origin === 'accepted' && hit.value))
        .toEqual(Array.from({ length: 15 }, () => blob.scenes.beta))
      expect(trace.at(-1)).toMatchObject({ value: { why: moods.at(-1), see: ['x', 'y'], told: 'z' } })
      expect(createHash('sha256').update(readFileSync(join(homes.story, 'books', game, 'book', original))).digest('hex'))
        .toBe(createHash('sha256').update(JSON.stringify(old)).digest('hex'))
    } finally { rmSync(tmp, { recursive: true, force: true }) }
  })

  it('keeps the reviewed card binding across a reordered nineteen-row menu and an omitted personal key', () => {
    const temp = mkdtempSync(join(tmpdir(), 'reader-cards-'))
    try {
      const homes = writeHomes(temp)
      const activity = { choice: 'start', options: [{ id: 'blue', label: 'One two three four five six seven eight nine', shortLabel: 'Blue', way: 'b' }, { id: 'red', label: 'Red', way: 'a' }] }
      const consent = { choice: 'ask', options: [{ id: 'not-tonight' }, { id: 'stay' }] }
      const outputs = { card: '', together: '/together', invite: '/invite', goodnight: '/not-tonight', night: '/night', morning: '/morning' }
      const records = Object.fromEntries(Array.from({ length: 19 }, (_, mark) => ['slot-' + mark,
        { card: { mark }, together: activity, invite: consent, goodnight: {}, night: {}, morning: { mark } }]).reverse())
      const approved = [16, 4, 2, 10, 9, 0, 12]
      const owner = party[2]!, physical = 'supplement/dates.json'
      const input = { records }
      acceptInvented(homes, game, { [physical]: input })
      const sha256 = createHash('sha256').update(JSON.stringify(input)).digest('hex')
      const map = approved.flatMap((n, i) => Object.entries(outputs).map(([part, suffix]): SourceSlot => ({
        owner, game, path: physical, piece: physical, part: 'date', sha256,
        key: `heroine/${owner}/date/${i + 1}${suffix}`, selector: `/records/slot-${n}/${part}`,
      })))
      const proof = 'supplement/approved.json'
      const cards = Object.fromEntries(approved.map((n, i) => [i + 1, {
        native: 'slot-' + n, path: physical, piece: physical, sha256,
        selectors: Object.fromEntries(Object.entries(outputs).map(([key, suffix]) =>
          [suffix || 'card', `/records/slot-${n}/${key}`])),
      }]))
      const run = (chosen: typeof cards, who = owner, phase = 'accepted') => {
        const document = { bindings: { owner, game, cards: chosen } }
        acceptInvented(homes, game, { [physical]: input, [proof]: document }, phase)
        const hash = createHash('sha256').update(JSON.stringify(document)).digest('hex')
        return dateSelections(homes, game, party, who, { piece: proof, path: proof, sha256: hash })
      }
      expect(() => run(cards, owner, 'draft')).toThrow()
      expect(() => run(cards, party[0]!)).toThrow()
      expect(() => run({ ...cards, 2: cards[1]! })).toThrow()
      const first = cards[1]!
      expect(() => run({ ...cards, 1: { ...first, selectors: { ...first.selectors, '/invite': cards[2]!.selectors['/invite']! } } })).toThrow()
      const held = run({ ...cards, 1: { ...first, selectors: { ...first.selectors, '/invite': '/records/' + first.native + '/missing' } } })
      expect(held[0]).toMatchObject({ origin: 'golden', missing: `heroine/${owner}/date/1/invite` })
      expect(held.filter(h => h.origin === 'accepted')).toHaveLength(6)
      const approvedRows = run(cards)
      if (game === 'farm') {
        expect(approvedRows[0]).toMatchObject({ native: first.native, menu: { blue: 'Blue', red: 'Red' } })
        const heldActivity = { ...activity, options: activity.options.map(({ shortLabel: _, ...rest }) => rest) }
        expect(menuLabels(heldActivity)).toBeUndefined()
        expect(menuLabels({ options: [{ id: 'blue', label: 'same' }, { id: 'red', label: 'Same' }] })).toBeUndefined()
        expect(Object.keys(menuLabels(activity)!)).toEqual(['blue', 'red'])
      }
      expect(approvedRows.map(c => c.origin === 'accepted' && c.pieces[0]!.value)).toEqual(approved.map(n => ({ mark: n })))
      const rows = selections(homes, game, party, map)
      expect(rows).toHaveLength(42)
      for (const [i, mark] of approved.entries()) {
        const group = rows.slice(i * 6, (i + 1) * 6)
        expect(group.map(r => r.origin === 'accepted' && r.value)).toEqual([{ mark }, activity, consent, {}, {}, { mark }])
      }
      const partial = selections(homes, game, party, map.map((v, n) => n < 18 ? v : { ...v, selector: '/omitted' }))
      expect(partial.filter(row => row.origin === 'accepted')).toHaveLength(18)
      expect(partial.slice(18).map(row => row.trace.key)).toEqual(map.slice(18).map(b => b.key))
      expect(partial[36]).toMatchObject({ origin: 'golden', reason: 'selector-missing' })
    } finally { rmSync(temp, { recursive: true, force: true }) }
  })
})
