import { expect, it } from 'vitest'
import { askForAll } from './every-slot.js'

it('answers every slot of quest (foes) with a whole picture in its own frame', () => {
  const { asked, biggest } = askForAll('quest', 'foes')
  expect(asked).toBeGreaterThan(500)
  expect(biggest).toBeLessThan(260_000)
})
