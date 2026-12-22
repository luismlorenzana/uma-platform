// Ten Heroines have no romance (canon, UC68): they're drawn as girls in the games they come from. They fight, talk, and have
// friendships and endings of their own. Nothing here draws one on a date, at a wedding, in swimwear or in sleepwear, or asks an
// artist to, whoever calls and whatever they pass. The story's `src/hold.ts` is the list; these are its ids, hashed, because this
// code is sent to browsers. `friends.test.ts` keeps the two equal.
import { hash, isLook, lookOf, moodOf, type ArtSlot, type Look, type Mood } from './ids.js'

const TEN: ReadonlySet<number> = new Set([102360470, 306023544, 1999028098, 2065584572, 2343387944, 2359758011, 3373378958, 3653796924, 3774520051, 4082599658])
export const HELD_COUNT = TEN.size
export const isFriend = (id: string): boolean => TEN.has(hash('friend/' + id.trim().toLowerCase()))

const APART: readonly Look[] = ['swimwear', 'pajamas', 'wedding'], COURTING: readonly Mood[] = ['loving', 'flustered']
export const friendLook = (look: Look): Look => (APART.includes(look) ? 'spring' : look)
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
