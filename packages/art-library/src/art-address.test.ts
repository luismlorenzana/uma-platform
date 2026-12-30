import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ART_UNIVERSES, ART_LABELS, DATE_LOOKS, artId, artObjectKey, parseArtId, parseArtObjectKey, verifyArtPair, type ArtAddress } from './index.js'

const base = { game: 'uma-farm', section: 'date', slot: 'day-out', subject: 'demo-1', form: 'base' } as const
const sha = 'a'.repeat(64)

describe('shared art addresses', () => {
  it('keeps the five choices in display order', () => {
    expect(DATE_LOOKS.map(key => ART_LABELS.date[key])).toEqual(['Pajama', 'Swimsuit', 'Work', 'Day Out', 'Night Out'])
    expect(Object.keys(ART_LABELS.date)).toEqual([...DATE_LOOKS])
  })

  it('round trips every pair across games and albums without collisions', () => {
    const keys = new Set<string>()
    for (const { id: game } of ART_UNIVERSES) for (const subject of ['demo-1', 'demo-2']) {
      for (const [section, slots] of Object.entries({ ...ART_LABELS, other: { pilot: 'Pilot' } })) {
        for (const slot of Object.keys(slots)) {
          const look = { game, subject, section, slot, form: 'base' } as ArtAddress
          const splash = { ...look, form: 'splash' } as ArtAddress
          verifyArtPair(look, splash)
          for (const address of [look, splash]) {
            expect(parseArtId(artId(address))).toEqual(address)
            const key = artObjectKey(address, sha, 'png')
            expect(parseArtObjectKey(key)).toEqual({ address, sha256: sha, format: 'png' })
            keys.add(key)
          }
        }
      }
    }
    expect(keys.size).toBe(3 * 2 * 12 * 2)
  })

  it('retains the approved association even when ordinal slots change', () => {
    const splash = { ...base, form: 'splash' } as const
    expect(artId(splash)).toBe('uma-farm_date_day-out_demo-1_splash')
    for (const change of [{ subject: 'demo-2' }, { game: 'uma-quest' }, { slot: 'night-out' }]) {
      expect(() => verifyArtPair(base, { ...splash, ...change } as ArtAddress)).toThrow()
    }
  })

  it('keeps a face and a motion independent of look numbering', () => {
    for (const id of ['uma-quest_expression_happy_demo-2_face', 'uma-cyberpunk_sprite_combat-idle_demo-1_sheet']) {
      expect(artId(parseArtId(id))).toBe(id)
    }
  })

  it('rejects stale or unsafe input and object names that disagree with the folder', () => {
    for (const id of ['uma-farm_other_wedding_demo-1_base', 'uma-farm_date_04_demo-1_splash',
      'uma-farm_other_work_demo-1_base', 'uma-farm_sprite_walk_demo-1_face', 'uma-farm_date_day-out_../x_base',
      'uma-quest_date_night-out_demo-1_base_extra']) expect(() => parseArtId(id)).toThrow()
    const key = artObjectKey(base, sha, 'webp')
    for (const bad of [key.replace('/date/', '/other/'), key.replace(sha, 'abc'), key + '.png', key.replace('webp', 'json')]) {
      expect(() => parseArtObjectKey(bad)).toThrow()
    }
  })
})

it('ships reproducible synthetic pairs to each reader', () => {
  const fixture = JSON.parse(readFileSync(new URL('../test-fixtures.json', import.meta.url), 'utf8'))
  expect(fixture.synthetic).toBe(true)
  expect(fixture.rows).toHaveLength(40)
  const seen = new Set<string>()
  for (const row of fixture.rows) {
    const { address } = parseArtObjectKey(row.exampleKey)
    expect(artId(address)).toBe(row.splash ?? row.id)
    if (row.base) verifyArtPair(parseArtId(row.base), address)
    for (const id of [row.base, row.splash, row.id].filter(Boolean)) {
      expect(seen.has(id)).toBe(false)
      seen.add(id)
    }
  }
  expect(seen.size).toBe(73)
})