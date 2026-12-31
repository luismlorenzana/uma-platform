/// <reference types="node" />
// What the playthrough says when something's wrong, and a small game made by hand that it plays to the end. A real one that's right is
// played by the template's own test (tools/game-template), in all its parts, with a fight.
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, describe, expect, it } from 'vitest'
import { findChrome } from './chrome.js'
import { checkPlaythrough, judge, sayPlayed, type BarId } from './playthrough.js'
import { SMALL_GAME } from './small-game.fixtures.js'

const met = (all: Partial<Record<BarId, number>>) => new Map(Object.entries(all) as [BarId, number][])
describe('the first ten minutes', () => {
  it('are kept, or they fail', () => {
    expect(judge(met({ scene: 1.2, fight: 4.8, her: 6, calendar: 14 })).faults).toEqual([])
    expect(judge(met({ scene: 2.4, her: 6 })).faults).toEqual([
      'too late: a scene with a face, a place and a choice that’s answered, at minute 2.4 and not by 2',
      'never came: a fight won that could have been lost, by minute 5',
      'never came: the calendar open, and something to do with her today, by minute 20',
    ])
  })
  it('can wait for a packet, and only until they’re met', () => {
    const waiting = { fight: 'a-game#1' }
    expect(judge(met({ scene: 1, her: 6, calendar: 14 }), waiting)).toMatchObject({ faults: [], bars: [{ minute: 1 }, { notYet: 'a-game#1' }, { minute: 6 }, { minute: 14 }] })
    expect(judge(met({ scene: 1, fight: 4, her: 6, calendar: 14 }), waiting).faults).toEqual(['fight is met now, at minute 4, so take it out of `notYet`'])
  })
})

const made: string[] = []
afterAll(() => { for (const folder of made) rmSync(folder, { recursive: true, force: true }) })
const folder = () => { const f = mkdtempSync(join(tmpdir(), 'uma-play-test-')); made.push(f); return f }
const title = (more = '') => `<!doctype html><meta charset="utf-8"><style>button{height:48px}</style><div class="ue-root"><nav class="ue-title"><h1>A game</h1><button>New game</button></nav>${more}</div>`

describe.skipIf(!findChrome() && !process.env.CI)('a game that can’t be played', { timeout: 60_000 }, () => {
  it('says what a thumb couldn’t reach, and still leaves the atlas its run', async () => {
    const dist = folder(), record = join(folder(), 'run')
    writeFileSync(join(dist, 'index.html'), title('<div style="position:fixed;inset:0;background:#0008"></div>'))
    const played = await checkPlaythrough({ dist, record })
    expect(played.faults[0]).toMatch(/^A button that says .*New game.* is there, but a thumb can’t reach it, at minute 0/)
    expect(played.routes.map(({ id, did }) => [id, did])).toEqual([['title', false]])
    expect(sayPlayed(played).at(-1)).toMatch(/^Play: 1 screens, \d+ words, 0 minutes for a person, 5 faults$/)
    expect(JSON.parse(readFileSync(join(record, 'run.json'), 'utf8'))).toMatchObject({ schema: 1, bars: [{ id: 'scene' }, { id: 'fight' }, { id: 'her' }, { id: 'calendar' }] })
    expect(existsSync(join(record, 'title.webp'))).toBe(true)
  })
  it('says what broke', async () => {
    const dist = folder()
    writeFileSync(join(dist, 'index.html'), title().replace('<button>New game</button>', '<button onclick="throw new Error(\'No pack\')">New game</button>'))
    expect((await checkPlaythrough({ dist })).faults.join('\n')).toMatch(/input never came.*It broke: Error: No pack/s)
  })
})

describe.skipIf(!findChrome() && !process.env.CI)('a game that can', { timeout: 120_000 }, () => {
  it('is played to the end, through a scene and a festival that open on the way to the evening that was promised', async () => {
    const dist = folder(), record = join(folder(), 'run'), pressed: string[] = []
    writeFileSync(join(dist, 'index.html'), SMALL_GAME)
    const played = await checkPlaythrough({ dist, record, notYet: { fight: 'a-game#1' }, tell: (line) => pressed.push(line.trim()) })
    expect(played.faults, [...pressed, ...sayPlayed(played)].join('\n')).toEqual([])
    expect(played.routes.filter(({ did }) => did).map(({ id }) => id)).toEqual(['title', 'new-game', 'scene', 'her', 'day', 'menu', 'calendar', 'journal', 'settings', 'evening', 'messages', 'road'])
    // Life's shared screens, after the minutes: the festival the run met, and the messages and her road the morning after, each with its picture.
    expect(played.routes.map(({ id }) => id)).toContain('festival')
    for (const id of ['festival', 'messages', 'road']) expect(existsSync(join(record, `${id}.webp`)), id).toBe(true)
    expect(played.routes.find(({ id }) => id === 'messages')).toMatchObject({ path: '/life/messages', kept: true })
    // She was found in the place, though it wasn't drawn yet when the check first came back to it.
    expect(pressed.some((line) => line.endsWith('Something to do with her today'))).toBe(true)
    // Everything was the same once it had been closed, the evening too, though the place took a different while to be ready each time.
    expect(played.routes.filter(({ kept }) => kept === false)).toEqual([])
  })
})
