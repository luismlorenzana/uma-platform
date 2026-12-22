import { expect, it } from 'vitest'
import { askForAll } from './every-slot.js'

it('answers every slot of cyberpunk (foes) with a whole picture in its own frame', () => {
  const { asked, biggest } = askForAll('cyberpunk', 'foes')
  expect(asked).toBeGreaterThan(500)
  expect(biggest).toBeLessThan(260_000)
})
