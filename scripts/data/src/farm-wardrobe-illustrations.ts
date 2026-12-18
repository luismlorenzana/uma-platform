import type { IllustrationPlan } from './illustrations'

const OUTFITS = ['spring', 'summer', 'fall', 'winter', 'farm-work', 'garden-party', 'kimono', 'dinner', 'swimsuit', 'wedding']
const digest = /^[a-f0-9]{64}$/
const id = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

type Image = { sha256: string; path: string; width: number; height: number; approvedOn: string }
type Row = { slot: string; outfit: string; base: Image; splash?: Image & { scene: string; sourceBaseSha256: string } }
type Actor = { actorId: string; storyId: string; name: string; outfits: Row[] }

export function planStandardFarmWardrobe(value: unknown): IllustrationPlan[] {
  const catalog = value as { kind?: string; schemaVersion?: number; actors?: Actor[] } | null
  if (catalog?.kind !== 'farm-wardrobe' || catalog.schemaVersion !== 1 || !Array.isArray(catalog.actors)) {
    throw new Error('Expected the standard Farm wardrobe catalog.')
  }
  const actors = new Set<string>(), residents = new Set<string>()
  return catalog.actors.map(actor => {
    if (typeof actor.actorId !== 'string' || !id.test(actor.actorId) || actors.has(actor.actorId) ||
        typeof actor.storyId !== 'string' || !/^\d+$/.test(actor.storyId) || !Number.isSafeInteger(Number(actor.storyId)) ||
        residents.has(actor.storyId) || !Array.isArray(actor.outfits) || actor.outfits.length !== OUTFITS.length) {
      throw new Error('Invalid or repeated Farm wardrobe resident.')
    }
    actors.add(actor.actorId)
    residents.add(actor.storyId)
    const scenes = actor.outfits.flatMap((row, i) => {
      const outfit = OUTFITS[i]!, slot = 'BASE' + String(i + 1).padStart(2, '0')
      const folder = `characters/${actor.actorId}/${slot}-${outfit}`
      if (row.outfit !== outfit || row.slot !== slot || !digest.test(row.base?.sha256 ?? '') ||
          row.base.path !== `${folder}/base.${row.base.sha256.slice(0, 16)}.png`) {
        throw new Error('The selected Farm base is outside its standard outfit slot.')
      }
      const splash = row.splash
      if (!splash) return []
      const scene = 'date-look-' + outfit
      if (splash.scene !== scene || splash.sourceBaseSha256 !== row.base.sha256 || !digest.test(splash.sha256) ||
          splash.path !== `${folder}/splash.${splash.sha256.slice(0, 16)}.png` ||
          !/^\d{4}-\d{2}-\d{2}$/.test(splash.approvedOn) ||
          !Number.isSafeInteger(splash.width) || splash.width < 1 || !Number.isSafeInteger(splash.height) || splash.height < 1) {
        throw new Error('The selected Farm splash is outside its approved outfit slot.')
      }
      return [{ id: scene, universeId: actor.actorId + '/' + slot, title: outfit.replaceAll('-', ' '),
        outfit, moment: scene, approvedOn: splash.approvedOn, path: splash.path, sha256: splash.sha256,
        width: splash.width,height: splash.height }]
    })
    return { characterId: Number(actor.storyId), name: actor.name, scenes }
  }).filter(actor => actor.scenes.length > 0)
}
