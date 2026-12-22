import { expect, it } from 'vitest'
import { askForAll } from './every-slot.js'

it('answers every slot of farm (the rest) with a whole picture in its own frame', () => {
  const { asked, biggest } = askForAll('farm', 'the rest')
  expect(asked).toBeGreaterThan(290)
  expect(biggest).toBeLessThan(260_000)
})
