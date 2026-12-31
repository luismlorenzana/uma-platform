import type { Game, HeroineId, PlaceId } from '@luismlorenzana/uma-engine'
import type { Bond } from './bond.js'
import { calendarOf, dateOf, DAYS_A_YEAR, PARTS, portOn, type DayPart } from './calendar.js'
import { closeTo, type Cast } from './cast.js'
import { hash, pick, roll, shuffled } from './dice.js'
import { areaOf, CHANNEL, isOpen, MAPS, PORT, SHIP, spotOf, type Area, type Spot } from './places.js'
import { LANDS, TUNINGS, WAYS, type DayMood, type Way } from './tuning.js'

/**
 * What everyone's day is worked out from. Nothing here is stored: the same save on the same day gives the same city,
 * however often you look.
 */
export interface Sky {
  game: Game; seed: number; cast: Cast; bonds: Readonly<Record<HeroineId, Bond>>
  /** The places this save has opened (`life/open`). */ opened?: readonly string[]
  /** Where her game says a woman works, and the day she rests (`life/workplace`). */ workplaces?: Readonly<Record<HeroineId, Workplace>>
}
/**
 * Where a woman works when her game names it, such as the shop she runs: a spot of the game's map, in the area it says. `rests` is the
 * weekday she has off, an index of the calendar's `weekdays` as `dateOf` gives it; with it, she works the rest of the week.
 */
export interface Workplace { area: string; spot: PlaceId; rests?: number }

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

/**
 * Half the ship works one Duty watch and half the next. Elsewhere, everyone has the week's rest day and one of her own, unless her game
 * names her rest day: then that's her day off, and she works the rest of the week, as a woman with a shop of her own does.
 */
export function isOff({ game, seed, workplaces }: Sky, heroine: HeroineId, day: number): boolean {
  if (game === 'cyberpunk') return (hash(seed, 'watch', heroine) + day) % 2 === 0
  const { weekday } = dateOf(game, day), { rest, weekdays } = calendarOf(game), rests = workplaces?.[heroine]?.rests
  if (rests !== undefined) return weekday === rests
  return weekday === rest || weekday === hash(heroine, 'off') % (weekdays.length - 1)
}
const works = (sky: Sky, heroine: HeroineId, day: number, part: DayPart): boolean => {
  if (part === 'evening' || isOff(sky, heroine, day)) return false
  return part === (sky.game === 'cyberpunk' || hash(heroine, 'shift') % 2 === 0 ? PARTS[0] : PARTS[1])
}

/** The areas anyone may call home or wander to: the shared ones, not the channel or a port, and none of a game's own. */
const everyday = (game: Game) => MAPS[game].areas.filter((a) => a.id !== CHANNEL && a.id !== PORT && !a.own)
const homeOf = ({ game, cast }: Sky, heroine: HeroineId) => areaOf(game, cast[heroine]?.area ?? '') ?? pick(everyday(game), heroine, 'home')
const isOpenHere = (sky: Sky) => (spot: Spot) => isOpen(sky.game, spot.id, sky.opened)

/** The open area of a game's own she lives in and is at today, if it's one of her days there and not her day off. */
function residentOf(sky: Sky, heroine: HeroineId, day: number): Area | undefined {
  const { game, cast } = sky, entry = cast[heroine]
  if (!entry || isOff(sky, heroine, day)) return undefined
  // Her days there are drawn from the weekdays she works, so a resident is always there some days of the week.
  const { weekday } = dateOf(game, day), length = calendarOf(game).weekdays.length
  const dayOf = (w: number) => { const near = day + w - weekday; return near < 1 ? near + length : near }
  const working = Array.from({ length }, (_, w) => w).filter((w) => !isOff(sky, heroine, dayOf(w))).map(String)
  return MAPS[game].areas.find((a) => a.residents && isOpen(game, a.id, sky.opened) && a.residents({ id: heroine, party: entry.party })
    && shuffled(working, heroine, a.id, 'resident').slice(0, a.days).includes(String(weekday)))
}
/** Aboard, or still a voice on the channel. */
const isAway = ({ game, bonds }: Sky, heroine: HeroineId) => game === 'cyberpunk' && !bonds[heroine]?.aboard

function alone(sky: Sky, heroine: HeroineId, day: number, part: DayPart): Whereabouts {
  const { game, seed, cast } = sky
  if (isAway(sky, heroine)) return { heroine, area: CHANNEL, spot: areaOf(game, CHANNEL)!.spots[0]!.id, doing: 'free' }
  // Off watch, in port: most of them have gone ashore.
  if (part === PARTS[1] && portOn(game, day) && roll(seed, heroine, day, 'ashore') < 0.6) return { heroine, area: PORT, spot: pick(areaOf(game, PORT)!.spots, seed, heroine, day, 'ashore at').id, doing: 'free' }
  // Where her game says she works, in the part of the day she works: the shop she runs, say. A visit there is an ordinary one.
  const named = sky.workplaces?.[heroine]
  if (named && works(sky, heroine, day, part) && isOpen(game, named.spot, sky.opened)) return { heroine, area: named.area, spot: named.spot, doing: 'work' }
  const living = part === 'evening' ? undefined : residentOf(sky, heroine, day)
  if (living) {
    const spots = living.spots.filter(isOpenHere(sky)), at = works(sky, heroine, day, part) && spots.find((s) => s.work)
    if (at) return { heroine, area: living.id, spot: at.id, doing: 'work' }
    if (spots.length) return { heroine, area: living.id, spot: pick(spots, seed, heroine, day, part, 'resident').id, doing: 'free' }
  }
  const home = game === 'cyberpunk' ? areaOf(game, SHIP)! : homeOf(sky, heroine)
  const posts = home.spots.filter((s) => s.work && isOpenHere(sky)(s))
  if (works(sky, heroine, day, part) && posts.length) {
    const job = cast[heroine]?.work
    return { heroine, area: home.id, spot: posts.find((s) => s.id === job)?.id ?? pick(posts, heroine, 'job').id, doing: 'work' }
  }
  // Two places she's fond of: one near home, one that isn't. Bad weather sends her indoors.
  const other = pick(everyday(game), heroine, 'other')
  const area = roll(seed, heroine, day, part, 'near') < 0.65 ? home : other
  const wet = weatherOn(sky, day) !== 'fair' && weatherOn(sky, day) !== 'heat'
  const open = (wet ? area.spots.filter((s) => s.indoors) : area.spots).filter(isOpenHere(sky))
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
  // A game's own area is its residents' on their days: nobody follows a friend there, and nobody leaves it for one.
  if (areaOf(sky.game, own.area)?.own || areaOf(sky.game, hers.area)?.own) return own
  return { ...own, area: hers.area, spot: hers.spot, doing: 'with', with: friend }
}

/** How she is today, all day. She leans towards two moods of her own; a shift wears her out, and a night together shows. */
export function moodOf(sky: Sky, heroine: HeroineId, day: number): DayMood {
  const { moods } = TUNINGS[sky.game]
  if (sky.bonds[heroine]?.night === day - 1) return moods.includes('sunny') ? 'sunny' : moods[0]!
  const own = shuffled(moods, heroine, 'temper').slice(0, 2)
  const bag: DayMood[] = [...moods, ...own, ...own]
  if (!isOff(sky, heroine, day) && moods.includes('worn-out')) bag.push('worn-out')
  return pick(bag, sky.seed, heroine, day, 'mood')
}
export const lands = (mood: DayMood, way: Way): boolean => LANDS[mood].includes(way)

/** The ways offered today. One of them always lands, so a good answer is never missing. */
export function waysFor(sky: Sky, heroine: HeroineId, day: number): Way[] {
  const mood = moodOf(sky, heroine, day), { waysOffered } = TUNINGS[sky.game]
  const good = pick(LANDS[mood], sky.seed, heroine, day, 'good')
  const rest = shuffled(WAYS.filter((w) => w !== good), sky.seed, heroine, day, 'ways').slice(0, waysOffered - 1)
  return shuffled([good, ...rest], sky.seed, heroine, day, 'order')
}

/** Her birthday, the same in every save: a day of the year, never a festival's. */
export function birthdayOf(game: Game, heroine: HeroineId): { season: number; day: number } {
  for (let n = 0; ; n++) {
    const { season, day } = dateOf(game, (hash(heroine, 'birthday', n) % DAYS_A_YEAR) + 1)
    if (!calendarOf(game).festivals.some((f) => f.season === season && f.day === day)) return { season, day }
  }
}
/** Days since her last birthday: 0 today. */
export function sinceBirthday(game: Game, heroine: HeroineId, day: number): number {
  const { season, day: on } = birthdayOf(game, heroine), at = dateOf(game, day)
  const now = at.season * 30 + at.day, then = season * 30 + on
  return (now - then + DAYS_A_YEAR) % DAYS_A_YEAR
}

/** A small story that runs a few days between two women, and gets talked about. `stage` is how far along it is. */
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
