import { isLook, lookOf, moodOf, type ArtSlot, type Look, type Mood } from './ids.js'

const APART: readonly Look[] = ['swimwear', 'pajamas', 'wedding'], COURTING: readonly Mood[] = ['loving', 'flustered']
/** The moments a friendship has. Anything else, foreseen or not, is an evening with everyone. */
const SHARED = /^(met|meeting|introduction|recruitment|opening(-\d+)?|gathering|party|crew|festival(\/[a-z0-9-]+)?|birthday|season-[134]|strike|battle|combat|limit|signature|awakened|lost|crossing|ending)$/
export const friendMoment = (name: string | undefined): string => (name && SHARED.test(name) ? name : 'gathering')
/** The slot a friend is drawn for: the same one, unless it was a romance's. */
export function friendly(slot: ArtSlot): ArtSlot {
  const { look, mood, ...rest } = slot, warm = mood !== undefined && COURTING.includes(moodOf(mood)) ? 'happy' as const : mood
  if (slot.kind === 'splash') { const moment = friendMoment(look), felt = warm ?? (moment === 'ending' ? 'happy' as const : undefined); return { ...rest, look: moment, ...(felt ? { mood: felt } : {}) } }
  const plain = look?.split(/([/ ])/).map((p) => (isLook(p) ? (APART.includes(lookOf(p)) ? 'spring' : p) : p)).join('')
  return { ...rest, ...(plain ? { look: plain } : {}), ...(warm ? { mood: warm } : {}) }
}
/** True when a friend may be asked for this slot as it stands. */
export function suitsFriend(slot: ArtSlot): boolean {
  if (slot.mood !== undefined && COURTING.includes(moodOf(slot.mood))) return false
  return slot.kind === 'splash' ? friendMoment(slot.look) === slot.look : friendly(slot).look === slot.look
}
