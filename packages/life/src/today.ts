import type { Game, HeroineId, Moment, PieceId } from '@luismlorenzana/uma-engine'
import { hasTier, lightsOf } from './bond.js'
import { dateOf, DAYS_A_YEAR, festivalOn, PARTS, portOn, type DayPart, type Festival } from './calendar.js'
import { closeTo, type DateOffer } from './cast.js'
import { roll, shuffled } from './dice.js'
import { bondOf, habitOf, mayMeet, mayTake, nextWith, skyOf, type LifeState, type Plan } from './life.js'
import { CHANNEL, isOpen, MAPS, PORT, SHIP, spotOf } from './places.js'
import { TUNINGS, type DayMood } from './tuning.js'
import { isOff, weatherOn, moodOf, sinceBirthday, whereIs, type Whereabouts } from './world.js'

/** Something worth doing today. The screen words it. */
export type Thread =
  | { kind: 'road'; heroine: HeroineId }
  | { kind: 'plan'; heroine: HeroineId; plan: Plan }
  | { kind: 'festival'; festival: Festival }
  | { kind: 'birthday'; heroine: HeroineId; late: number }
  | { kind: 'talk-about'; heroine: HeroineId; moment: Moment }
  | { kind: 'asks'; heroine: HeroineId }
  | { kind: 'off'; heroine: HeroineId }
  | { kind: 'mood'; heroine: HeroineId; mood: DayMood }
  /** `first` is the woman whose opening you played: you know her name, and she's looking for you. */
  | { kind: 'new'; heroine: HeroineId; through?: HeroineId; first?: true; asked?: true }

const known = (state: LifeState) => Object.keys(state.bonds).filter((id) => state.bonds[id]!.tier && state.cast[id]).sort()

/** Someone you haven't met: whoever you asked for, or a friend of someone you know. */
export function newFace(state: LifeState, game: Game): { heroine: HeroineId; through?: HeroineId; first?: true; asked?: true } | undefined {
  const met = known(state)
  const unmet = (id: HeroineId) => state.cast[id] && !state.cast[id]!.unwritten && !bondOf(state, id).tier
  // Met today: seen, and nothing done together yet.
  if (state.visited.filter((id) => bondOf(state, id).steps === 1 && !bondOf(state, id).together).length >= TUNINGS[game].newFaces) return undefined
  if (state.asked && unmet(state.asked)) return { heroine: state.asked, asked: true }
  if (state.first && unmet(state.first)) return { heroine: state.first, first: true }
  // The woman whose opening you played may have no story here yet. Her friends do.
  const through = met.length || !state.first ? met : [state.first]
  // Half the days bring nobody, until you know a few people.
  if (met.length > 4 && roll(state.seed, state.day, 'new') < 0.5) return undefined
  for (const friend of shuffled(through, state.seed, state.day, 'through')) {
    const near = closeTo(state.cast, friend).filter((id) => unmet(id) && mayMeet(state, game, [friend, id]))
    if (near.length) return { heroine: shuffled(near, state.seed, 'near')[0]!, through: friend }
  }
  const anyone = Object.keys(state.cast).filter(unmet)
  return anyone.length ? { heroine: shuffled(anyone, state.seed, Math.floor(state.day / 3), 'any')[0]! } : undefined
}

/**
 * Where she is now, as the player finds her: where Life keeps her (`keptBy`), then where her game says she is (`keepPlaces`), then Life's
 * own placement. In Uma Quest a town is for the whole day, so by the afternoon whoever you might meet has come to where you are: the
 * road's full of people looking for you.
 */
export function placeOf(state: LifeState, game: Game, heroine: HeroineId, part: DayPart = state.part): Whereabouts {
  return keptBy(state, game, heroine, part) ?? placedBy(state, game, heroine, part) ?? lifePlaces(state, game, heroine, part)
}
/** Life's own placement: her rotation, and in Uma Quest whoever's looking for you coming to the town you're in. */
function lifePlaces(state: LifeState, game: Game, heroine: HeroineId, part: DayPart): Whereabouts {
  const at = whereIs(skyOf(state, game), heroine, state.day, part)
  if (game !== 'quest' || !state.at || part !== PARTS[1] || at.area === state.at || newFace(state, game)?.heroine !== heroine) return at
  const spots = MAPS.quest.areas.find((a) => a.id === state.at)!.spots
  return { heroine, area: state.at, spot: spots[Math.floor(roll(state.seed, state.day, heroine, 'comes') * spots.length)]!.id, doing: 'free' }
}

/**
 * Where her game keeps her this part, if it does: the morning after she stayed for supper, she's where the game said; a married woman
 * is at home on her side of the day, and if she'd have worked then, she works the other side instead. Otherwise undefined.
 */
export function keptBy(state: LifeState, game: Game, heroine: HeroineId, part: DayPart): Whereabouts | undefined {
  const stayed = state.stayed
  if (stayed?.heroine === heroine && stayed.day === state.day && part === PARTS[0]) return { heroine, area: stayed.area, spot: stayed.spot, doing: 'free' }
  const home = state.homes?.[heroine]
  if (!home || part === 'evening') return undefined
  if (part === home.part) return { heroine, area: home.area, spot: home.spot, doing: 'free' }
  const usual = whereIs(skyOf(state, game), heroine, state.day, home.part)
  return usual.doing === 'work' ? usual : undefined
}

/**
 * Where a game says one of its people is this part, or undefined where Life should place her: `state` is Life's, as it is now. A
 * game keeps its own exceptions to the rotation this way, such as a post, a swap or shore leave.
 */
export type PlaceKeeper = (state: LifeState, heroine: HeroineId, part: DayPart) => Whereabouts | undefined
const keepers: Partial<Record<Game, PlaceKeeper>> = {}
let keeping = false
/**
 * Lets a game say where its people are, over Life's placement, the way `keepCalendar` takes its calendar: passed once as it starts.
 * `placeOf` asks it after `keptBy`, and Life places her wherever it answers undefined. Life's Visit, `life/visit`, `whoIsAt` and
 * `datesWith` all follow it. While it's answering, `placeOf` gives Life's own placement, so it can start from that. With no keeper,
 * Life places everyone again.
 */
export function keepPlaces(game: Game, keeper?: PlaceKeeper): void {
  if (keeper) keepers[game] = keeper
  else delete keepers[game]
}
/** Where her game keeps her this part, if it does. */
function placedBy(state: LifeState, game: Game, heroine: HeroineId, part: DayPart): Whereabouts | undefined {
  const keeper = keepers[game]
  if (!keeper || keeping) return undefined
  keeping = true
  try {
    const placed = keeper(state, heroine, part)
    return placed && { ...placed, heroine }
  } finally { keeping = false }
}

/** Up to four things worth doing. The first day has one. */
export function today(state: LifeState, game: Game): Thread[] {
  const sky = skyOf(state, game), met = known(state), { day } = state, { threads, lateBirthday } = TUNINGS[game]
  const free = met.filter((id) => !state.visited.includes(id))
  const out: Thread[] = [], used = new Set<HeroineId>()
  const add = (thread: Thread) => { const who = 'heroine' in thread ? thread.heroine : ''; if (out.length < threads && !used.has(who)) { out.push(thread); if (who) used.add(who) } }
  const face = newFace(state, game)
  if (!met.length) return face ? [{ kind: 'new', ...face }] : []

  const festival = festivalOn(game, day, state.days)
  if (festival) add({ kind: 'festival', festival })
  const booked = state.plans.find((p) => p.day === day)
  if (booked) add({ kind: 'plan', heroine: booked.heroine, plan: booked })
  // Longest since you saw her first, so nobody's scene is buried under a favourite's.
  const ready = free.filter((id) => nextWith(state, game, id)?.ready).sort((a, b) => (bondOf(state, a).seen ?? 0) - (bondOf(state, b).seen ?? 0) || (a < b ? -1 : 1))
  if (ready[0]) add({ kind: 'road', heroine: ready[0] })
  const year = Math.ceil(day / DAYS_A_YEAR)
  for (const id of free) {
    const late = sinceBirthday(game, id, day)
    if (hasTier(bondOf(state, id).tier, 'friend') && late <= lateBirthday && late < day && (bondOf(state, id).birthday ?? 0) < year) { add({ kind: 'birthday', heroine: id, late }); break }
  }
  for (const moment of state.toTalkAbout) if (free.includes(moment.by)) { add({ kind: 'talk-about', heroine: moment.by, moment }); break }
  // One place is always kept for someone new.
  const room = threads - (face ? 1 : 0)
  const rest: Thread[] = []
  if (ready[1]) rest.push({ kind: 'road', heroine: ready[1] })
  for (const id of shuffled(free, state.seed, day, 'who')) {
    if (lightsOf(bondOf(state, id).bar) === 4) rest.push({ kind: 'asks', heroine: id })
    else if (isOff(sky, id, day) && whereIs(sky, id, day, state.part).area !== CHANNEL) rest.push({ kind: 'off', heroine: id })
    else rest.push({ kind: 'mood', heroine: id, mood: moodOf(sky, id, day) })
  }
  for (const thread of rest) if (out.length < room) add(thread)
  if (face) add({ kind: 'new', ...face })
  return out
}

/** You know who she is: you've met, or you played her opening. */
export const knowsHer = (state: LifeState, heroine: HeroineId): boolean => !!bondOf(state, heroine).tier || state.first === heroine
export interface Seen extends Whereabouts { met: boolean; known: boolean }
/** Everyone in a place now, the ones you know and the ones you're looking for first. */
export function whoIsAt(state: LifeState, game: Game, area: string, part: DayPart = state.part): Seen[] {
  if (!isOpen(game, area, state.opened)) return []
  const wanted = newFace(state, game)?.heroine
  return Object.keys(state.cast).sort().map((id) => keptBy(state, game, id, part) ?? placedBy(state, game, id, part) ?? (id === wanted ? lifePlaces(state, game, id, part) : whereIs(skyOf(state, game), id, state.day, part))).filter((w) => w.area === area)
    .map((w) => ({ ...w, met: !!bondOf(state, w.heroine).tier, known: !!bondOf(state, w.heroine).tier || w.heroine === wanted }))
    .sort((a, b) => Number(b.known) - Number(a.known) || (bondOf(state, b.heroine).tier ? bondOf(state, b.heroine).steps : 0) - (bondOf(state, a.heroine).tier ? bondOf(state, a.heroine).steps : 0) || (a.heroine < b.heroine ? -1 : 1))
}
/** Where you can go now. Once you've called on someone, you're there for the rest of the part, or the day. */
export function openAreas(state: LifeState, game: Game) {
  const { areas, moves } = MAPS[game]
  const channel = game === 'cyberpunk' && Object.keys(state.cast).some((id) => !bondOf(state, id).aboard)
  const ashore = state.part === PARTS[1] && !!portOn(game, state.day) && Object.values(state.bonds).some((b) => b.aboard)
  return areas.filter((a) => (a.id === CHANNEL ? channel : a.id === PORT ? ashore : isOpen(game, a.id, state.opened))).map((area) => ({ area, open: moves === 'free' || !state.at || state.at === area.id }))
}

/**
 * Whether you could call on her this minute: somebody you know or are looking for, somewhere you can go today, not seen yet, with
 * time left. `to` is Uma Quest's town that the two of you are setting out for.
 */
export function mayCallOn(state: LifeState, game: Game, heroine: HeroineId, to?: string): boolean {
  const entry = state.cast[heroine], met = !!bondOf(state, heroine).tier
  if (!entry || state.part === 'evening' || state.evening || state.fair || !state.visitsLeft || state.visited.includes(heroine)) return false
  if (!met && (entry.unwritten || (!knowsHer(state, heroine) && newFace(state, game)?.heroine !== heroine))) return false
  const { area } = placeOf(state, game, heroine)
  return to !== undefined || openAreas(state, game).some((a) => a.open && a.area.id === area)
}

/** How much of her you can read. The closer you are, the plainer she is. */
export type Reading = 'tell' | 'name' | 'reason' | 'told'
export function readingOf(state: LifeState, heroine: HeroineId): Reading {
  const { tier } = bondOf(state, heroine)
  if (hasTier(tier, 'dating')) return 'told'
  if (hasTier(tier, 'trusted')) return 'reason'
  return hasTier(tier, 'friend') || state.read.includes(heroine) ? 'name' : 'tell'
}

/** Which of these to play next: never heard first, then longest ago. Nothing repeats while something new fits. */
export function choosePiece(state: LifeState, ids: readonly PieceId[]): PieceId | undefined {
  return [...ids].sort((a, b) => (state.heard[a] ?? 0) - (state.heard[b] ?? 0) || a.localeCompare(b, 'en', { numeric: true }))[0]
}

/** The dates she's got in mind: different kinds, the longest ago first, one for any day always among them. */
/** The same calendar snapshot drives a dialogue prompt and the menu. No scheduled shift is inferred from clothing. */
export function companyToday(state: LifeState, game: Game, heroine: HeroineId) {
  const sky = skyOf(state, game), day = state.day, bond = bondOf(state, heroine)
  const host = state.cast[heroine]!
  const duty = PARTS.map(part => placeOf(state, game, heroine, part))
  const meeting = placeOf(state, game, heroine)
  return {
    heroine, day, part: state.part, calendar: dateOf(game, day), tier: bond.tier, mood: moodOf(sky, heroine, day),
    weather: weatherOn(sky, day), festival: festivalOn(game, day, state.days), port: portOn(game, day),
    off: isOff(sky, heroine, day), location: meeting, shifts: duty, job: state.workplaces?.[heroine]?.spot ?? host.work, home: host.area,
    aboard: !!bond.aboard, birthday: sinceBirthday(game, heroine, day) === 0,
    today: state.plans.find(p => p.day === day), plans: state.plans.filter(p => p.heroine === heroine),
    companions: state.evening?.with.includes(heroine) ? state.evening.with.filter(id => id !== heroine) : [],
    memories: state.toTalkAbout.filter(m => m.by === heroine || m.whom === heroine),
    household: Object.keys(state.bonds).filter(id => state.bonds[id]?.tier === 'true-love'),
  }
}

export function datesWith(state: LifeState, game: Game, heroine: HeroineId, count = 3): DateOffer[] {
  if (!mayTake(state, heroine, 'date')) return []
  if (state.plans.some(p => p.day === state.day && (p.heroine !== heroine || p.as !== 'date'))) return []
  if (game === 'cyberpunk' && !bondOf(state, heroine).aboard) return []
  if (state.evening || state.fair) return []
  if (Object.values(state.promises ?? {}).some(p => !p.married && p.day === state.day)) return []
  const { season } = dateOf(game, state.day)
  const sky = skyOf(state, game), entry = state.cast[heroine]!
  // Where her game has her now, if it says: a port date needs her ashore.
  const kept = placedBy(state, game, heroine, state.part)
  const all = (entry.dates ?? []).filter(d => {
    const rule = d.availability
    if (d.work && entry.work && d.place && d.place !== entry.work) return false
    if (d.place && d.place !== 'here' && spotOf(game, d.place) && !isOpen(game, d.place, state.opened)) return false
    if (d.work && entry.area && game === 'quest' && state.at && state.at !== entry.area) return false
    if (rule?.job && rule.job !== entry.work) return false
    if (rule?.schedule && (rule.schedule === 'off-duty') !== isOff(sky, heroine, state.day)) return false
    if (rule?.weather && !rule.weather.includes(weatherOn(sky, state.day))) return false
    if (rule?.venue === 'festival' && !festivalOn(game, state.day, state.days)) return false
    if (rule?.venue === 'ship' && (game !== 'cyberpunk' || (state.at && state.at !== SHIP))) return false
    if (rule?.venue === 'port' && (!portOn(game, state.day) || state.part !== PARTS[1] || (kept && kept.area !== PORT))) return false
    const area = rule?.area ?? (rule?.venue === 'home' ? entry.area : undefined)
    if (rule?.venue === 'home' && !area) return false
    if (area && !openAreas(state, game).some(a => a.open && a.area.id === area)) return false
    return d.anyDay || (d.seasons?.length ? d.seasons.includes(season) : d.season === undefined || d.season === season)
  })
  const times = (d: DateOffer) => state.habits[habitOf(heroine, d.kind, 'date')] ?? 0
  // A port has a night market in it.
  const here = (d: DateOffer) => Number(!!portOn(game, state.day) && state.part === PARTS[1] && d.kind === 'night-out')
  const sorted = [...all].sort((a, b) => here(b) - here(a) || times(a) - times(b) || roll(state.seed, state.day, heroine, a.n) - roll(state.seed, state.day, heroine, b.n))
  const kinds = new Set<string>()
  const varied = sorted.filter((d) => !kinds.has(d.kind) && kinds.add(d.kind))
  const offers = [...varied, ...sorted.filter((d) => !varied.includes(d))].slice(0, count)
  const daily = all.find(d => d.anyDay)
  if (daily && offers.length && !offers.some(d => d.anyDay)) offers[offers.length - 1] = daily
  return offers
}
/** She plans every other one, and you find out when you get there. */
export const herTurn = (state: LifeState, heroine: HeroineId): boolean => bondOf(state, heroine).dates % 2 === 1

/** Who could have tonight. Someone you're dating always can. */
export function freeTonight(state: LifeState, game: Game): HeroineId[] {
  // The first evening always has somebody in it.
  // So does whoever walked here with you.
  return known(state).filter((id) => state.day === 1 || state.beside === id || hasTier(bondOf(state, id).tier, 'dating') || roll(state.seed, state.day, id, 'tonight') < 0.75)
    .sort((a, b) => bondOf(state, b).steps - bondOf(state, a).steps || (a < b ? -1 : 1))
}
/** The kind of evening she'd come to. */
export const eveningWith = (state: LifeState, heroine: HeroineId): Plan['as'] => (mayTake(state, heroine, 'date') ? 'date' : mayTake(state, heroine, 'out') ? 'out' : 'supper')
export type TieLevel = 'strangers' | 'know' | 'friends' | 'close'
/** How two women are with each other: what the roster says, and every supper you've sat them at. */
export function tieOf(state: LifeState, a: HeroineId, b: HeroineId): TieLevel {
  const born = state.cast[a]?.party !== undefined && state.cast[a]!.party === state.cast[b]?.party ? 6 : closeTo(state.cast, a).includes(b) || closeTo(state.cast, b).includes(a) ? 5 : 0
  const n = born + (state.ties[[a, b].sort().join('+')] ?? 0)
  return n >= 9 ? 'close' : n >= 4 ? 'friends' : n >= 1 ? 'know' : 'strangers'
}
