import { expect, it } from 'vitest'
import { standInSound, TRACKS } from '../src/sound/index.js'

it('plays every piece of cyberpunk: heard, never clipped, and a loop with no seam', () => {
  for (const name of TRACKS.cyberpunk) {
    const { samples: d, loop } = standInSound('music/' + name, 'cyberpunk'); let top = 0, sum = 0, jump = 0
    for (let i = 0; i < d.length; i++) { top = Math.max(top, Math.abs(d[i]!)); sum += d[i]! ** 2; if (i) jump = Math.max(jump, Math.abs(d[i]! - d[i - 1]!)) }
    expect(top, name).toBeLessThan(0.95); expect(Math.sqrt(sum / d.length), name).toBeGreaterThan(0.05)
    // From the last sample to the first is no bigger a step than the music makes anyway.
    if (loop) expect(Math.abs(d[0]! - d[d.length - 1]!), name).toBeLessThanOrEqual(jump)
  }
})
