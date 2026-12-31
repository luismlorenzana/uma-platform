import { createHash } from 'node:crypto'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { releasedText } from '../src/books.ts'
import { describe, expect, it } from 'vitest'
import { milestone } from '../src/books/milestones.ts'
import { DATE_LOOKS, readScene, type DateCard, type Piece } from '@luismlorenzana/uma-engine'
import { reviewedRoad, activityOutcomes, invitation, meeting, cut, relationship, completeDates } from '../src/relationships.ts'

const cast = new Set(['guest', 'other'])
const ask = [
  '# date/1/invite | Ask', '? choose',
  '- not-tonight | Go', '  her: Next time.',
  '- stay | Stay', '  her: Sure.',
].join('\n')

function preview(...roads: string[]) {
  return relationship({ owner: 'guest', roads, lines: [] }, cast)
}

describe('review reader', () => {
  it('keeps the first reply on the chosen arm even with reversed options', () => {
    const p = preview(ask).get('date/1/invite') as Piece<'scene'>
    expect(p.id).toBe('heroine/guest/date/1/invite')
    if (p.kind !== 'scene') throw Error('missing scene')
    const prompt = invitation(p.data)
    expect(prompt.options.map(o => o.id)).toEqual(['not-tonight', 'stay'])
    expect(readScene(p.data, {}, 'guest').whole).toBe(false)
    for (const [id, line] of [['stay', 'Sure.'], ['not-tonight', 'Next time.']] as const) {
      const play = readScene(p.data, { choose: id }, 'guest')
      expect(play.whole).toBe(true)
      expect(play.beats.filter(b => b.kind === 'say')).toMatchObject([{ who: 'guest', line }])
    }
  })
  it('rejects a missing immediate answer, a second prompt and an owner mismatch', () => {
    expect(() => preview(ask.replace('  her: Sure.', ''))).toThrow()
    expect(() => preview(ask + '\n? another\n- yes | OK\n- no | Wait')).toThrow()
    expect(() => preview(ask.replace('her:', 'other:'))).toThrow()
    expect(() => preview(ask, ask)).toThrow()
    expect(() => relationship({ owner: 'absent', roads: [ask], lines: [] }, cast)).toThrow()
  })
  it('never fills a missing morning or inherits another partner’s ending', () => {
    const nodes = preview(ask)
    const card = { title: 'A stop', place: 'here', dateLook: 'work', kind: 'walk' } as DateCard
    const cards = new Map(Array.from({ length: 7 }, (_, i) => [i + 1, card] as const))
    expect(() => completeDates('guest', nodes, cards)).toThrow()
    expect(() => preview('# date/1/night | Night\nher: Wait.')).toThrow()
    expect(() => preview('# date/1/morning | Morning\n@door')).toThrow()
    expect(() => preview('# date/8/morning | Morning\nher: Hello.')).toThrow()
  })
  it('makes the activity from the exact source slice, away from the invitation', () => {
    const bundle = { body: { events: [{ steps: [
      { op: 'speak', speaker: 'guest', text: 'First.' }, { op: 'narrate', text: 'Next.' }, { op: 'choice' },
    ] }] } }
    const root = '/body/events/0/steps/'
    const rows = cut(bundle, [root + '0', root + '1'])
    expect(meeting(rows, 'guest', 'Trip').steps).toEqual([{ say: 'her', line: 'First.' }, { narrate: 'Next.' }])
    expect(() => meeting(rows, 'other', 'Trip')).toThrow()
    expect(() => cut(bundle, [root + '1', root + '0'])).toThrow()
    expect(() => cut(bundle, [root + '0', root + '2'])).toThrow()
    expect(() => cut(bundle, [root + '__proto__'])).toThrow()
    expect(() => meeting(cut(bundle, [root + '2']), 'guest', 'Trip')).toThrow()
    expect(() => meeting([{ op: 'action', command: 'play' }], 'guest', 'Trip')).toThrow()
  })
  it('retains both sides of the native result, never guessing that a skipped game was won', () => {
    const steps = [{ op: 'narrate', text: 'Ready.' }, { op: 'action', command: 'play', args: {
      play: { game: 'aim', prompt: 'Ready?', good: [{ say: 'her', line: 'A hit.' }], miss: [{ say: 'guest', line: 'Next time.' }] },
    } }, { op: 'speak', speaker: 'guest', text: 'Onward.' }]
    const { together, play } = activityOutcomes(steps, 'guest', 'Practice')
    expect(together.steps).toHaveLength(1)
    expect(play?.good.steps).toEqual([{ say: 'her', line: 'A hit.' }, { say: 'her', line: 'Onward.' }])
    expect(play?.miss.steps).toEqual([{ say: 'her', line: 'Next time.' }, { say: 'her', line: 'Onward.' }])
    expect(() => meeting(steps, 'guest', 'Practice')).toThrow()
    expect(() => activityOutcomes([...steps, steps[1]], 'guest', 'Practice')).toThrow()
    expect(() => activityOutcomes(steps, 'other', 'Practice')).toThrow()
  })
  it('opens only the complete reviewed set for this game and register entry', () => {
    const roads = Array.from({ length: 7 }, (_, i) => [
      '# date/1/together | Game', 'her: Ready.',
      ask, '# date/1/night | End', 'her: Later.', '@door',
      '# date/1/morning | Day', 'her: Hi.',
      '# date/1/not-tonight | Bye', 'her: Bye.',
    ].join('\n').replaceAll('date/1/', 'date/' + (i + 1) + '/'))
    const dates = Array.from({ length: 7 }, (_, i) => ({
      n: i + 1, activity: 'plan-' + i, card: { title: 'Plan ' + i, dateLook: DATE_LOOKS[i % DATE_LOOKS.length], kind: 'walk', place: 'here', anyDay: true },
    }))
    const body = { owner: 'guest', game: 'quest', roads, dates, lines: [], agreements: [] }
    const header = { owner: 'guest', party: 1, id: 'sample', status: 'current', kind: 'relationship', act: 'bonds' }
    const path = 'text/relationships/guest.json'
    const file = { id: 'sample', text: JSON.stringify({ header, schemaVersion: 1, body }), sha256: 'a'.repeat(64), path, physical: 'quest/book/' + path }
    const cast = new Map([['guest', 1]])
    expect(reviewedRoad(file, 'quest', cast)).toHaveLength(42)
    const folder = mkdtempSync(join(tmpdir(), 'kit-episode-'))
    try {
      const home = join(folder, 'books/quest/book'), slices = join(home, 'kit/slices')
      mkdirSync(slices, { recursive: true })
      mkdirSync(join(home, 'text/relationships'), { recursive: true })
      writeFileSync(join(home, path), file.text)
      const release = (status: string, review?: { decision: string; path: string }) =>
        writeFileSync(join(slices, 'test.json'), JSON.stringify({ status, review, pieces: [
          { id: file.id, path, sha256: createHash('sha256').update(file.text).digest('hex') },
        ] }))
      const rows = () => releasedText('quest', { story: folder, canon: folder })
      release('draft', { decision: 'accepted', path: 'review.md' })
      expect(rows()).toEqual([])
      release('accepted')
      expect(rows).toThrow()
      release('accepted', { decision: 'accepted', path: 'review.md' })
      writeFileSync(join(home, 'review.md'), 'Independent synthetic review.')
      expect(reviewedRoad(rows()[0]!, 'quest', cast)).toHaveLength(42)
      writeFileSync(join(home, path), file.text + ' ')
      expect(rows).toThrow()
    } finally { rmSync(folder, { recursive: true, force: true }) }
    expect(() => reviewedRoad(file, 'farm', cast)).toThrow()
    expect(() => reviewedRoad(file, 'quest', new Map([['guest', 2]]))).toThrow()
    expect(() => reviewedRoad({ ...file, selector: '/body' }, 'quest', cast)).toThrow()
    expect(() => reviewedRoad({ ...file, text: file.text.replace('current', 'draft') }, 'quest', cast)).toThrow()
    expect(() => reviewedRoad({ ...file, text: file.text.replace('plan-0', 'plan-1') }, 'quest', cast)).toThrow()
    expect(() => reviewedRoad({ ...file, text: file.text.replace('date/1/morning', 'date/2/morning') }, 'quest', cast)).toThrow()
  })

  it('keeps trust after friendship and assigns only the reviewed affirmative decision', () => {
    const base = preview(ask).get('date/1/invite') as Piece<'scene'>
    const earn = (at: string, option: string) => readScene(milestone(at, base.data), { choose: option }).earned
    expect(earn('friend-3', 'stay')).toEqual([])
    expect(earn('trusted', 'stay')).toEqual(['tier/trusted'])
    expect(earn('trusted', 'not-tonight')).toEqual(['tier/trusted'])
    const branch = { choice: 'choose', yes: 'stay', later: 'not-tonight' }
    const promise = milestone('true-love', base.data, branch)
    expect(readScene(promise, { choose: 'not-tonight' }).earned).toEqual([])
    expect(readScene(promise, { choose: 'stay' }).earned).toEqual(['tier/true-love'])
    expect(() => milestone('courtship', base.data)).toThrow()
    expect(() => milestone('true-love', base.data, { ...branch, yes: 'lost' })).toThrow()
  })
})
