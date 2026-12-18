import { describe, expect, it } from 'vitest'
import { planStandardFarmWardrobe } from './farm-wardrobe-illustrations'

const outfits = ['spring', 'summer', 'fall', 'winter', 'farm-work', 'garden-party', 'kimono', 'dinner', 'swimsuit', 'wedding']
const base = 'a'.repeat(64)
const painting = 'b'.repeat(64)

function selection() {
  return {
    kind: 'farm-wardrobe', schemaVersion: 1, actors: [{
      actorId: 'sample-person', storyId: '600001', name: 'Sample',
      outfits: outfits.map((outfit, index) => {
        const slot = 'BASE' + String(index + 1).padStart(2, '0')
        const folder = 'characters/sample-person/' + slot + '-' + outfit
        return { slot, outfit, base: { path: folder + '/base.' + base.slice(0, 16) + '.png', sha256: base },
          ...(outfit === 'wedding' ? {
            splash: { scene: 'date-look-wedding', sourceBaseSha256: base, sha256: painting,
              path: folder + '/splash.' + painting.slice(0, 16) + '.png', approvedOn: '2026-01-02', width: 24, height: 16 },
          } : {}),
        }
      }),
    }],
  }
}

describe('the standard Farm illustration adapter', () => {
  it('uses stable story IDs and exactly the selected outfit scene', () => {
    const [plan] = planStandardFarmWardrobe(selection())
    expect(plan?.characterId).toBe(600001)
    expect(plan?.scenes).toEqual([expect.objectContaining({
      id: 'date-look-wedding', outfit: 'wedding', universeId: 'sample-person/BASE10', sha256: painting,
    })])
  })

  it('rejects a painting from a different or older base', () => {
    const catalog = selection()
    catalog.actors[0]!.outfits[9]!.splash!.sourceBaseSha256 = 'c'.repeat(64)
    expect(() => planStandardFarmWardrobe(catalog)).toThrow(/approved outfit slot/)
  })
})
