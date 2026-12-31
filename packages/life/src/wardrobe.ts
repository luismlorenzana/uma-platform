import { artKey, DATE_LOOKS, type ArtResolver, type ArtSlot, type DateLook, type Look } from '@luismlorenzana/uma-engine'
import { DAYS_A_SEASON, SEASONS_A_YEAR } from './calendar.js'
import type { DateOffer } from './cast.js'
import type { LifeState } from './life.js'
import { jewelleryOf } from './gifts.js'

export const dateLabels: Record<DateLook, string> = {
  pajama: 'Pajama', swimsuit: 'Swimsuit', work: 'Work', 'day-out': 'Day Out', 'night-out': 'Night Out',
}

// Only unambiguous legacy cards can join a reviewed group.
export function dateGroup(card: DateOffer | undefined, work?: string): DateLook | undefined {
  if (card?.dateLook) return card.dateLook
  if (card?.look === 'pajamas') return 'pajama'
  if (card?.look === 'swimwear') return 'swimsuit'
  if (card?.look === 'workwear' || (!card?.look && card?.place && card.place === work)) return 'work'
  if (card?.look === 'day-out' || card?.look === 'night-out') return card.look
}

export function datePicture(art: ArtResolver, subject: string, group: DateLook | undefined, look: Look): ArtSlot {
  if (group) {
    const slot = { kind: 'splash', subject, look: group } as const
    if (exactArt(art, slot)) return slot
  }
  return { kind: 'portrait', subject, mood: 'tender', look }
}

const wardrobe: Record<DateLook, Look> = {
  'pajama': 'pajamas', 'swimsuit': 'swimwear', 'work': 'workwear', 'day-out': 'day-out', 'night-out': 'night-out',
}

/** A venue can choose a specific outfit. Ordinary dates use the reusable outing outfit. */
export function dateLook(card: DateOffer | undefined, work?: string): Look {
  if (card?.dateLook) return wardrobe[card.dateLook]
  if (card?.look === 'wedding') return 'outing'
  if (card?.look) return card.look
  if (card?.place && card.place === work) return 'workwear'
  return 'outing'
}

/** The date belongs to its participants. A second figure in the same scene keeps her seasonal clothes. */
export function today(value: unknown, subject: string): Look | undefined {
  const life = value as LifeState | undefined
  if (!life || !Number.isSafeInteger(life.day) || life.day < 1) return
  const season = Math.floor((life.day - 1) / DAYS_A_SEASON) % SEASONS_A_YEAR
  const daily = (['spring', 'summer', 'fall', 'winter'] as const)[season] ?? 'spring'
  const night = life.evening
  if (life.morning?.heroine === subject) return 'pajamas'
  if (!night || !Array.isArray(night.with) || !night.with.includes(subject) || night.stage === 'done') return daily
  if (night.as === 'out') return 'outing'
  if (night.as !== 'date' || night.with[0] !== subject) return daily
  if (night.stage === 'night') return 'pajamas'
  const card = life.cast?.[subject]?.dates?.find(d => d.n === night.date)
  if (night.dateLook && DATE_LOOKS.includes(night.dateLook)) return wardrobe[night.dateLook]
  return dateLook(card, life.cast?.[subject]?.work)
}

/** Prefer the exact signed pose when one exists. Leave motion and sheet metadata to the engine. */
export function exactArt(art: ArtResolver, slot: ArtSlot) {
  const image = art.resolve(slot)
  return image.key === artKey(slot) && image.source !== 'stand-in' && !image.hold ? image : undefined
}

/**
 * B4 (docs/ecosystem/pillars.md): the picture one of her scenes plays. `<key>/alt` once she has a piece of jewellery from you
 * and that alternate is published, and `<key>` otherwise, so every game's scene player asks here. `published` says what's
 * published: the game's art resolver (an approved splash of hers, never a stand-in), or a test of its own. Without it nothing
 * is, and the scene plays as before.
 */
export function sceneArt(state: Pick<LifeState, 'keepsakes'>, heroine: string, key: string, published?: ArtResolver | ((key: string) => boolean)): string {
  const alt = `${key}/alt`
  if (!published || !jewelleryOf(state, heroine).length) return key
  const has = typeof published === 'function' ? published(alt) : !!exactArt(published, { kind: 'splash', subject: heroine, look: alt })
  return has ? alt : key
}

export function seasonalSprite(value: unknown, subject: string, motion: string): ArtSlot {
  const life = value as LifeState | undefined
  const look = today(life && { day: life.day }, subject) ?? 'spring'
  return { kind: 'sprite', subject, look: look + '-' + motion }
}
