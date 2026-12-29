import { afterEach, expect, it, vi } from 'vitest'
import { checkPlaythrough, type Played } from './playthrough.js'
import { playRuns } from './runs.js'

vi.mock('./playthrough.js', () => ({ checkPlaythrough: vi.fn() }))
vi.mock('node:fs', () => ({ readFileSync: () => JSON.stringify({ pack: { sha256: 'a'.repeat(64) } }) }))

const run = vi.mocked(checkPlaythrough)
const good: Played = { verifiedPack: 'a'.repeat(64), faults: [], words: 0, bars: [], routes: [], minutes: 0 }
const options = { dist: 'dist', packs: 'packs' }

afterEach(() => { run.mockReset() })

it('keeps a local smoke test but refuses a timed set without packs', async () => {
  await expect(playRuns({ dist: 'dist' }, true).next()).rejects.toThrow('--packs')
  expect(run).not.toHaveBeenCalled()
  run.mockResolvedValue(good)
  const smoke = playRuns({ dist: 'dist' })
  expect((await smoke.next()).done).toBe(false)
  expect((await smoke.next()).done).toBe(true)
})

it('checks all three saves serially', async () => {
  run.mockResolvedValue(good)
  const runs = playRuns(options, true)
  await runs.next()
  expect(run).toHaveBeenCalledTimes(1)
  expect((await runs.next()).done).toBe(false)
  expect((await runs.next()).done).toBe(false)
  expect((await runs.next()).done).toBe(true)
  expect(run).toHaveBeenCalledTimes(3)
})

it('rejects a second save on a different pack and never counts a third', async () => {
  run.mockResolvedValueOnce(good).mockResolvedValueOnce({ ...good, verifiedPack: 'b'.repeat(64) })
  const runs = playRuns(options, true)
  await runs.next()
  await expect(runs.next()).rejects.toThrow('Run 2')
  expect(run).toHaveBeenCalledTimes(2)
})
