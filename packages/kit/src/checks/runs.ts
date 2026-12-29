import { expectedPack } from './opening.js'
import { checkPlaythrough, type PlayOptions } from './playthrough.js'

/** One local check or three independent phone runs against one pinned manifest. */
export async function* playRuns(options: PlayOptions, three = false) {
  if (three && !options.packs) throw new Error('Three timed runs require --packs <folder>')
  const expected = three && options.packs ? expectedPack(options.packs) : undefined
  for (let run = 1; run <= (three ? 3 : 1); run++) {
    const played = await checkPlaythrough({ ...options, startsAt: 'first-day' })
    if (expected && played.verifiedPack !== expected) {
      throw new Error(`Run ${run} did not verify the original pack: ${played.faults.join(', ')}`)
    }
    yield played
    if (played.faults.length) return
  }
}
