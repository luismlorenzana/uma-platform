// Who may be drawn in a romance (UC10, UC68), and what everyone else gets instead. Only a cleared Heroine is ever drawn on a
// date, at a wedding, in swimwear or in sleepwear. It's safe by default: an id nobody has judged is a friend. The ids are
// hashed for the browser build; test/roster.ts has them as they are, and friends.test.ts checks every one.
import { hash, isLook, lookOf, moodOf, type ArtSlot, type Look, type Mood } from './ids.js'

/** Held by name as well, so an id that lands on both lists stays a friend. */
const HELD: ReadonlySet<number> = new Set([
  18137755, 77403798, 102360470, 219113421, 224395688, 306023544, 325744578, 345091107, 490305038, 577795568,
  614251225, 618363261, 666367715, 715489283, 718000998, 725335788, 776907106, 797375877, 957184322, 982743276,
  1033157122, 1072412722, 1088947030, 1091625912, 1099550017, 1101280316, 1123804553, 1166732486, 1183279238,
  1271361393, 1338869551, 1358869191, 1366087705, 1414470549, 1443016368, 1478476861, 1493585809, 1506202176,
  1512577718, 1539921931, 1541293965, 1589679661, 1599770369, 1605440607, 1654384438, 1696022752, 1722975657,
  1750060275, 1769966305, 1787528913, 1793074223, 1822943898, 1845297806, 1874125700, 1901387393, 1999028098,
  2055403787, 2059152266, 2065584572, 2084478490, 2099526490, 2127909132, 2160365075, 2162631384, 2220453823,
  2224551040, 2314448849, 2335799327, 2339348275, 2343387944, 2359758011, 2374044789, 2385915363, 2407849792,
  2467343224, 2467586913, 2496713405, 2611582955, 2643661110, 2652004921, 2672808305, 2751794235, 2775234671,
  2818383517, 2825951115, 2845215245, 2850317593, 2888004142, 2894270545, 2975409730, 3014911346, 3033704999,
  3051325728, 3060079176, 3094513300, 3100996831, 3207637523, 3239992629, 3351792724, 3369968332, 3373378958,
  3430076075, 3476136457, 3515075906, 3545762613, 3550505201, 3583282063, 3606633132, 3639179322, 3642639469,
  3653796924, 3656129822, 3710744876, 3727806334, 3750469427, 3774520051, 3779776142, 3783928030, 3831765777,
  3885574564, 3895584925, 3918139767, 3960237119, 3971737840, 3995053345, 4042757518, 4056538858, 4068106633,
  4082599658, 4211406363, 4240192383, 4276841889,
])
/** The only ones a romantic picture may show. */
const CLEARED: ReadonlySet<number> = new Set([
  34951219, 174707701, 199346886, 312515448, 382836469, 441327856, 471010430, 498696084, 519001031, 531298876,
  573597018, 603939404, 652602460, 666366620, 701270157, 757351174, 764516822, 875194212, 912628411, 966720426,
  1036597374, 1114665583, 1164960615, 1178579703, 1273231544, 1329060365, 1392403458, 1538735746, 1571427770,
  1631914784, 1780526264, 1926817130, 2129952294, 2152188694, 2169672068, 2190903746, 2202421692, 2228164905,
  2371084310, 2440150824, 2598123070, 2750928420, 2790474604, 2855403351, 2972094846, 2979799608, 2987961384,
  3061916484, 3142406956, 3166152608, 3303751413, 3324370791, 3345146255, 3435206155, 3468450464, 3478033379,
  3488224334, 3571800494, 3691643049, 3736021558, 3743257575, 3746312302, 3771492874, 3796238022, 3824535364,
  3864939476, 4187267990, 4228673768,
])
export const HELD_COUNT = HELD.size, CLEARED_COUNT = CLEARED.size
/** True for everyone but a cleared Heroine: friends' pictures only. */
export const isFriend = (id: string): boolean => { const n = hash('friend/' + id.trim().toLowerCase()); return HELD.has(n) || !CLEARED.has(n) }

const APART: readonly Look[] = ['swimwear', 'pajamas', 'wedding'], COURTING: readonly Mood[] = ['loving', 'flustered']
export const friendLook = (look: Look): Look => (APART.includes(look) ? 'spring' : look)
/** The moments a friendship has. Anything else, foreseen or not, is an evening with everyone. */
const SHARED = /^(met|meeting|introduction|recruitment|opening(-\d+)?|gathering|party|crew|festival(\/[a-z0-9-]+)?|birthday|season-[134]|strike|battle|combat|limit|signature|awakened|lost|crossing|ending)$/
export const friendMoment = (name: string | undefined): string => (name && SHARED.test(name) ? name : 'gathering')
/** Whether anyone may stand in the background of a cleared Heroine's moment. Not her ending, which is a romance's. */
export const isShared = (name: string | undefined, mood?: string): boolean => name !== 'ending' && friendMoment(name) === name && !(mood !== undefined && COURTING.includes(moodOf(mood)))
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
