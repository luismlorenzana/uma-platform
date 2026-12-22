import type { Game, HeroineId, PlaceId } from '@luismlorenzana/uma-engine'
import type { Bond } from './bond.js'
import { CALENDARS, dateOf, DAYS_A_YEAR, PARTS, portOn, type DayPart } from './calendar.js'
import { closeTo, type Cast } from './cast.js'
import { hash, pick, roll, shuffled } from './dice.js'
import { isCourtshipRestricted } from './portrayal.js'
import { areaOf, CHANNEL, MAPS, PORT, SHIP, spotOf, type Spot } from './places.js'
import { LANDS, TUNINGS, WAYS, type DayMood, type Way } from './tuning.js'

/**
 * What everyone's day is worked out from. Nothing here is stored: the same save on the same day gives the same city,
 * however often you look (LF22).
 */
export interface Sky { game: Game; seed: number; cast: Cast; bonds: Readonly<Record<HeroineId, Bond>> }

export type Weather = 'fair' | 'rain' | 'wind' | 'heat' | 'snow'
/** Weather by season, the likeliest first. A ship has none. */
const SKIES: readonly (readonly Weather[])[] = [['fair', 'fair', 'rain', 'wind'], ['fair', 'fair', 'heat', 'rain'], ['fair', 'wind', 'rain', 'rain'], ['fair', 'snow', 'snow', 'wind']]
export const weatherOn = ({ game, seed }: Pick<Sky, 'game' | 'seed'>, day: number): Weather =>
  (game === 'cyberpunk' ? 'fair' : pick(SKIES[dateOf(game, day).season]!, seed, 'sky', day))

export interface Whereabouts {
  heroine: HeroineId
  area: string
  spot: PlaceId
  doing: 'work' | 'free' | 'with'
  with?: HeroineId
}

/** Half the ship works one Duty watch and half the next. Elsewhere, everyone has the week's rest day and one of her own. */
export function isOff({ game, seed }: Sky, heroine: HeroineId, day: number): boolean {
  if (game === 'cyberpunk') return (hash(seed, 'watch', heroine) + day) % 2 === 0
  const { weekday } = dateOf(game, day), { rest, weekdays } = CALENDARS[game]
  return weekday === rest || weekday === hash(heroine, 'off') % (weekdays.length - 1)
}
const works = (sky: Sky, heroine: HeroineId, day: number, part: DayPart): boolean => {
  if (part === 'evening' || isOff(sky, heroine, day)) return false
  return part === (sky.game === 'cyberpunk' || hash(heroine, 'shift') % 2 === 0 ? PARTS[0] : PARTS[1])
}

const homeOf = ({ game, cast }: Sky, heroine: HeroineId) => areaOf(game, cast[heroine]?.area ?? '') ?? pick(MAPS[game].areas.filter((a) => a.id !== CHANNEL && a.id !== PORT), heroine, 'home')
/** Aboard, or still a voice on the channel. */
const isAway = ({ game, bonds }: Sky, heroine: HeroineId) => game === 'cyberpunk' && !bonds[heroine]?.aboard

function alone(sky: Sky, heroine: HeroineId, day: number, part: DayPart): Whereabouts {
  const { game, seed, cast } = sky
  if (isAway(sky, heroine)) return { heroine, area: CHANNEL, spot: areaOf(game, CHANNEL)!.spots[0]!.id, doing: 'free' }
  // Off watch, in port: most of them have gone ashore.
  if (part === PARTS[1] && portOn(game, day) && roll(seed, heroine, day, 'ashore') < 0.6) return { heroine, area: PORT, spot: pick(areaOf(game, PORT)!.spots, seed, heroine, day, 'ashore at').id, doing: 'free' }
  const home = game === 'cyberpunk' ? areaOf(game, SHIP)! : homeOf(sky, heroine)
  if (works(sky, heroine, day, part)) {
    const spots = home.spots.filter((s) => s.work)
    const job = cast[heroine]?.work
    return { heroine, area: home.id, spot: home.spots.find((s) => s.id === job)?.id ?? pick(spots, heroine, 'job').id, doing: 'work' }
  }
  // Two places she's fond of: one near home, one that isn't. Bad weather sends her indoors.
  const areas = MAPS[game].areas.filter((a) => a.id !== CHANNEL && a.id !== PORT)
  const other = pick(areas, heroine, 'other')
  const area = roll(seed, heroine, day, part, 'near') < 0.65 ? home : other
  const wet = weatherOn(sky, day) !== 'fair' && weatherOn(sky, day) !== 'heat'
  const open = wet ? area.spots.filter((s) => s.indoors) : area.spots
  const fond: Spot[] = shuffled(open.map((s) => s.id), heroine, 'fond').slice(0, 2).map((id) => spotOf(game, id)!)
  return { heroine, area: area.id, spot: pick(fond, seed, heroine, day, part).id, doing: 'free' }
}

/** Where she is, and who she's with. A third of free time is spent going to find a friend. */
export function whereIs(sky: Sky, heroine: HeroineId, day: number, part: DayPart): Whereabouts {
  const own = alone(sky, heroine, day, part)
  if (own.doing === 'work' || own.area === CHANNEL || roll(sky.seed, heroine, day, part, 'company') > 0.34) return own
  const friends = closeTo(sky.cast, heroine).filter((id) => !isAway(sky, id))
  if (!friends.length) return own
  const friend = pick(friends, sky.seed, heroine, day, part, 'who')
  const hers = alone(sky, friend, day, part)
  return { ...own, area: hers.area, spot: hers.spot, doing: 'with', with: friend }
}

/** How she is today, all day. She leans towards two moods of her own; a shift wears her out, and a night together shows. */
export function moodOf(sky: Sky, heroine: HeroineId, day: number): DayMood {
  const { moods } = TUNINGS[sky.game]
  if (sky.bonds[heroine]?.night === day - 1) return moods.includes('sunny') ? 'sunny' : moods[0]!
  // Portrayal eligibility limits the moods and interactions on offer.
  const hers = isCourtshipRestricted(sky.cast, heroine) ? moods.filter((m) => m !== 'soft') : moods
  const own = shuffled(hers, heroine, 'temper').slice(0, 2)
  const bag: DayMood[] = [...hers, ...own, ...own]
  if (!isOff(sky, heroine, day) && moods.includes('worn-out')) bag.push('worn-out')
  return pick(bag, sky.seed, heroine, day, 'mood')
}
export const lands = (mood: DayMood, way: Way): boolean => LANDS[mood].includes(way)

/** The ways offered today. One of them always lands, so a good answer is never missing. */
export function waysFor(sky: Sky, heroine: HeroineId, day: number): Way[] {
  const mood = moodOf(sky, heroine, day), { waysOffered } = TUNINGS[sky.game], ways: readonly Way[] = isCourtshipRestricted(sky.cast, heroine) ? WAYS.filter((w) => w !== 'flirt') : WAYS
  const good = pick(LANDS[mood].filter((w) => ways.includes(w)), sky.seed, heroine, day, 'good')
  const rest = shuffled(ways.filter((w) => w !== good), sky.seed, heroine, day, 'ways').slice(0, waysOffered - 1)
  return shuffled([good, ...rest], sky.seed, heroine, day, 'order')
}

/** Her birthday, the same in every save: a day of the year, never a festival's. */
export function birthdayOf(game: Game, heroine: HeroineId): { season: number; day: number } {
  for (let n = 0; ; n++) {
    const { season, day } = dateOf(game, (hash(heroine, 'birthday', n) % DAYS_A_YEAR) + 1)
    if (!CALENDARS[game].festivals.some((f) => f.season === season && f.day === day)) return { season, day }
  }
}
/** Days since her last birthday: 0 today. */
export function sinceBirthday(game: Game, heroine: HeroineId, day: number): number {
  const { season, day: on } = birthdayOf(game, heroine), at = dateOf(game, day)
  const now = at.season * 30 + at.day, then = season * 30 + on
  return (now - then + DAYS_A_YEAR) % DAYS_A_YEAR
}

/** A small story that runs a few days between two women, and gets talked about (LF22). `stage` is how far along it is. */
export interface Happening { story: number; stage: number; a: HeroineId; b: HeroineId }
export const STORIES = 8
export const STORY_DAYS = 4
export function happenings(sky: Sky, day: number, count = 3, stories = STORIES): Happening[] {
  const ids = Object.keys(sky.cast).sort()
  if (ids.length < 2) return []
  const seen = new Set<string>()
  return Array.from({ length: count }, (_, line) => {
    // Each line's story starts on its own day, so the page never turns over all at once.
    const at = day + line + (sky.seed % STORY_DAYS), run = Math.floor(at / STORY_DAYS)
    const story = (hash(sky.seed, 'order', line) + run * count + line) % stories
    for (let n = 0; ; n++) {
      const a = pick(ids, sky.seed, run, line, 'a', n)
      const near = closeTo(sky.cast, a)
      const b = near.length ? pick(near, sky.seed, run, line, 'b', n) : pick(ids.filter((id) => id !== a), sky.seed, run, line, 'b', n)
      const key = [a, b].sort().join()
      if (n > 8 || !seen.has(key)) { seen.add(key); return { story, stage: at % STORY_DAYS, a, b } }
    }
  })
}
