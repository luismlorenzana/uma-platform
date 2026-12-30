import { expect, it } from 'vitest'
import { DATE_LOOKS, artKey, type ArtResolver, type ArtSlot } from '@luismlorenzana/uma-engine'
import { dateGroup, dateLook, datePicture, today } from './wardrobe.js'

const resolver = (exact: boolean) => ({
  resolve: (slot: ArtSlot) => ({ key: artKey(exact ? slot : { ...slot, look: 'other' }), source: 'authored', width: 4, height: 3, url: 'synthetic' }),
  wanted: () => [],
}) as ArtResolver

it('uses the approved appearance independently from activity and restores the selected partner only', () => {
  const seen = new Set()
  for (const dateLookId of DATE_LOOKS) {
    const card = { n: 6, kind: 'walk', dateLook: dateLookId } as const
    const evening = { as: 'date', with: ['a'], date: 6, stage: 'play', dateLook: dateLookId }
    const restored = JSON.parse(JSON.stringify({ day: 1, evening }))
    expect(today(restored, 'a')).toBe(dateLook(card))
    expect(today(restored, 'b')).toBe('spring')
    const exact = datePicture(resolver(true), 'a', dateGroup(card), dateLook(card))
    expect(exact).toEqual({ kind: 'splash', subject: 'a', look: dateLookId })
    seen.add(artKey(exact))
    expect(datePicture(resolver(false), 'a', dateLookId, dateLook(card)).kind).toBe('portrait')
  }
  expect(seen.size).toBe(5)
  expect(dateGroup({ n: 4, kind: 'walk', look: 'outing' })).toBeUndefined()
})
