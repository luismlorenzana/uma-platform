import { dateGroup } from './wardrobe.js'
import { barsUsed, refuse, TIERS, type DateLook, type BondView, type GameEvent, type HeroineId, type Module, type Moment, type Game, type PieceId, type PlaceId, type StoryState, type Tier, type TimeTogether, type World } from '@luismlorenzana/uma-engine'
import { fill, hasTier, raise, spend, STRANGER, viewOf, type Bond } from './bond.js'
import { calendarOf, DAYS_A_SEASON, festivalOn, onADay, PARTS, type DayPart, type Festival } from './calendar.js'
import { findOn, findsIn, itemOf, ringsIn, wishOf } from './gifts.js'
import { checkCast, closeTo, type Cast, type CastEntry } from './cast.js'
import { lands, moodOf, sinceBirthday, waysFor, type Sky, type Workplace } from './world.js'
import { areaOf, CHANNEL, isOpen, MAPS, mayOpen, PORT } from './places.js'
import { roll, shuffled } from './dice.js'
import { datesWith, placeOf } from './today.js'
import { STEPS, TUNINGS, type DateKind, type RoadStep, type Way } from './tuning.js'

export type VisitKind = 'meet' | 'road' | 'talk' | 'eat' | 'hand' | 'outing' | 'introduce' | 'birthday'
/** `meet` is Uma Cyberpunk's first night, when she calls back to find out who you were. */
export type EveningKind = 'meet' | 'date' | 'out' | 'supper' | 'festival' | 'early'

export interface Plan { day: number; heroine: HeroineId; as: 'date' | 'out' | 'supper'; early?: true }
/** Tonight, once it's begun. A date keeps its place, so it goes on where it was if the app closes. */
export interface Evening {
  /** The decision belongs to this evening, not to a previous visit or an activity option. */
  reply?: Answer
  as: EveningKind
  with: HeroineId[]
  /** Someone at supper you hadn't met. */
  guest?: HeroineId
  date?: number
  dateLook?: DateLook
  early?: true
  /** A date goes `date`, `play`, `invite`, then `night` or `goodnight`, then `done`. Everything else is done at once. */
  stage: 'date' | 'play' | 'invite' | 'night' | 'goodnight' | 'done'
}
/** A festival takes the whole day: who you went with, or nobody, and where you've stopped. */
export interface Fair { id: string; with: HeroineId[]; stops: { stall: number; /** Who you ran into there, by yourself. */ met?: HeroineId }[] }
export const STALLS = 7
/** As many as there's time for before dusk. */
export const STOPS = 4
export interface Keepsake { gift: string; to: HeroineId; day: number }
/** What the last thing you did gave, for the screen to show. Never a number to the player. */
export interface Outcome { with: HeroineId[]; as: VisitKind | EveningKind; lit: Record<HeroineId, [before: number, after: number]>; landed?: boolean; tradition?: string; /** Something you came across. */ found?: string; /** Uma Quest: a wager, by its number, and who owes whom supper now. */ wager?: { n: number; owes: 'you' | 'her' }; /** Whose supper that settled. */ paid?: HeroineId[] }

export interface LifeState {
  /** Every roll of the world comes from this. */
  seed: number
  day: number
  part: DayPart
  visitsLeft: number
  cast: Cast
  bonds: Record<HeroineId, Bond>
  /** Today only: who you've seen, whose mood you've learnt, and where you went. */
  visited: HeroineId[]
  read: HeroineId[]
  at?: string
  /** Uma Quest: who took the road with you this morning. */
  beside?: HeroineId
  evening?: Evening
  /** A festival's day, from the morning till dusk. */
  fair?: Fair
  /** The days this save has come to keep, beside its calendar's: the date a capital was freed. */
  days?: Festival[]
  plans: Plan[]
  /**
   * An agreement belongs to one partner. A host may separately hold her final scene for one world event. `ring` is the ring for
   * her wedding, given in a visit or set aside when it's booked, and kept after it, so the ceremony can show it (pillars.md, B3).
   */
  promises?: Record<HeroineId, { agreed: number; day?: number; married?: number; ring?: string }>
  milestones?: string[]
  /** The woman whose opening you played, and the one you've asked around for. */
  first?: HeroineId
  asked?: HeroineId
  /** Woke up beside her: her morning scene is waiting. */
  morning?: { heroine: HeroineId; date: number }
  /** How much closer you've brought two women, by both their ids. */
  ties: Record<string, number>
  /** How often you've done one thing with her in one place. */
  habits: Record<string, number>
  pocket: string[]
  keepsakes: Keepsake[]
  /** The day each everyday piece was last played. */
  heard: Record<PieceId, number>
  /** What happened in battle and hasn't come up in talk yet, oldest first. */
  toTalkAbout: Moment[]
  /** Uma Quest: who owes whom supper. */
  owes?: Record<HeroineId, 'you' | 'her'>
  /** The Farm: the last small matter on your desk, and what you did about it. */
  desk?: { day: number; matter: number; choice: 0 | 1 }
  /** The day you last read your messages. */
  mail?: number
  /** Words somebody has already explained. */
  taught: string[]
  /** A married woman's side of the day at home, as her game passes it (`life/home`). Life only places her there. */
  homes?: Record<HeroineId, Home>
  /** One of the supper table who stayed: where she is the next morning, in the first part (`life/stayed`). */
  stayed?: { heroine: HeroineId; day: number; area: string; spot: PlaceId }
  /** The places of the game's own that started shut and this save has opened (`life/open`). */
  opened?: string[]
  /** Where her game says a woman works, and her rest day (`life/workplace`). Life only places her there. */
  workplaces?: Record<HeroineId, Workplace>
  last?: Outcome
}

export type LifeCommand =
  /** Who's in the game, from the pack. Sent when it changes. */
  | { type: 'life/cast'; cast: Cast }
  /** What her own part of the pack holds, once it's been opened. */
  | { type: 'life/know'; heroine: HeroineId; entry: CastEntry }
  /** The next part of the day, or the next morning. */
  | { type: 'life/turn' }
  /** Let the day go by, up to anything you've planned tonight. Nothing is lost by it. */
  | { type: 'life/quiet-day' }
  /** `to` is Uma Quest's: the town you're both walking to. She's your company on the road, and it's one of the morning's visits. */
  | { type: 'life/visit'; with: HeroineId[]; as: VisitKind; way?: Way; piece?: PieceId; to?: string }
  /** Uma Quest: set out for a town by yourself. */
  | { type: 'life/go'; to: string }
  /** Off to the festival for the day: with one of them, with her five, or with nobody. Only as the day begins. */
  | { type: 'life/festival'; with: HeroineId[] }
  | { type: 'life/stop'; stall: number }
  /** Dusk, and everybody does the one thing together. That's the evening too. */
  | { type: 'life/dusk' }
  /** A day this save keeps every year from now on. A game's own rules say which. */
  | { type: 'life/keep-day'; festival: Festival }
  | { type: 'life/evening'; as: EveningKind; with: HeroineId[]; guest?: HeroineId; date?: number; early?: true; piece?: PieceId }
  /** On to the date's next beat: past a scene her pack hasn't got, or her half-minute with you. How that went changes nothing. */
  | { type: 'life/played' }
  /** Your answer, when no scene asked for it. */
  | { type: 'life/answer'; answer: Answer }
  | { type: 'life/no-invite' }
  | { type: 'life/morning-done' }
  | { type: 'life/plan'; plan: Plan }
  | { type: 'life/agree'; heroine: HeroineId }
  | { type: 'life/schedule'; heroine: HeroineId; day: number }
  | { type: 'life/unplan'; day: number }
  /** Ask around for someone you haven't met: she's about tomorrow. */
  | { type: 'life/ask'; heroine: HeroineId }
  /** Something you came across. Your pockets hold {@link POCKET} of those. */
  | { type: 'life/find'; gift: string }
  /** Something made at a bench or bought: a ring, a piece of jewellery, a crafted gift ({@link itemOf}). It never fills your pockets. */
  | { type: 'life/keep'; item: string }
  /**
   * A gift, a piece of jewellery, or her ring. A gift she loves tops up her bar like a talk, and a crafted one like a meal, once
   * every `giftEvery` days; jewellery is recorded on her; a ring goes on her promise, once she's asked (pillars.md, B1, B3, B4).
   */
  | { type: 'life/give'; gift: string; to: HeroineId; piece?: PieceId }
  | { type: 'life/taught'; word: string }
  /** One small matter a day, for the Mayor. Neither answer is wrong, and the city talks about it tomorrow. */
  | { type: 'life/desk'; matter: number; choice: 0 | 1 }
  | { type: 'life/read' }
  /** A married woman is at home for one part of the day, at a spot her game names, and works round it. Without `home`, she isn't any more. */
  | { type: 'life/home'; heroine: HeroineId; home?: Home }
  /** After supper, one of the table stayed: she's at the spot the game names the next morning, in the first part, then her day as usual. */
  | { type: 'life/stayed'; heroine: HeroineId; area: string; spot: PlaceId }
  /** One of the game's shut places, an area or a spot, is open from now on. Opening it again changes nothing. */
  | { type: 'life/open'; place: string }
  /**
   * A woman works where her game names, a spot of its map, in the part of the day she always works, and rests on the weekday it names,
   * if it names one. Without `workplace`, she's back at her cast workplace on Life's usual days.
   */
  | { type: 'life/workplace'; heroine: HeroineId; workplace?: Workplace }

export type Answer = 'stay' | 'not-tonight'
/** Where a married woman is at home, and for which part of the day: a spot of the game's own map. */
export interface Home { part: 'first' | 'second'; area: string; spot: PlaceId }

declare module '@luismlorenzana/uma-engine' {
  interface GameEvents {
    /** A new morning. */
    'life/day': { day: number }
  }
  interface Option { way?: Way }
  interface DateCard { kind?: DateKind }
}

/** Enough for a few evenings of talk. The oldest go first, because nobody brings up last month's fight. */
export const MOMENTS_KEPT = 12
export const POCKET = 6

export const bondOf = (state: Pick<LifeState, 'bonds'>, heroine: HeroineId): Bond => state.bonds[heroine] ?? STRANGER
/** B3: the ring for her wedding: the one on her promise, or else the first in your pocket. Without one, the wedding waits. */
export const ringFor = (state: Pick<LifeState, 'pocket'> & Partial<Pick<LifeState, 'promises'>>, heroine: HeroineId): string | undefined =>
  state.promises?.[heroine]?.ring ?? ringsIn(state.pocket)[0]
/** Puts her ring on her promise: from your pocket, unless it's on it already. */
const ringed = (state: LifeState, heroine: HeroineId, promise: NonNullable<LifeState['promises']>[HeroineId], ring: string): LifeState => ({
  ...state, pocket: promise.ring ? state.pocket : without(state.pocket, ring), promises: { ...state.promises, [heroine]: { ...promise, ring } },
})
export const NEED_A_RING = 'You’ll need a ring.'
export const skyOf = (state: Pick<LifeState, 'seed' | 'cast' | 'bonds' | 'opened' | 'workplaces'>, game: World['game']): Sky => ({
  game, seed: state.seed, cast: state.cast, bonds: state.bonds, ...(state.opened?.length && { opened: state.opened }),
  ...(state.workplaces && Object.keys(state.workplaces).length && { workplaces: state.workplaces }),
})
/** Her bond, as a battle may see it. */
export const bondView = (state: Pick<LifeState, 'bonds' | 'cast'>, heroine: HeroineId): BondView => viewOf(heroine, bondOf(state, heroine), closeTo(state.cast, heroine))
export const pairOf = (a: HeroineId, b: HeroineId): string => [a, b].sort().join('+')
export const habitOf = (heroine: HeroineId, what: string, where: string): string => `${heroine}/${what}/${where}`

/** The steps that earn a tier. The two between Friend and Trusted don't. */
export const TIERS_BY_STEP: Partial<Record<RoadStep, Tier>> = { met: 'met', 'friend-1': 'friend', trusted: 'trusted', courtship: 'dating', 'true-love': 'true-love' }
/** Scenes that keep the tier they're in still belong to it, so a road that stops at Friend stops before `trusted`. */
const NEEDS: Record<RoadStep, Tier> = { met: 'met', 'friend-1': 'friend', 'friend-2': 'friend', 'friend-3': 'friend', trusted: 'trusted', courtship: 'dating', 'true-love': 'true-love', ending: 'true-love' }

const ABOARD = STEPS.indexOf('friend-2')

export interface NextWithHer {
  step: RoadStep
  /** Beads on the string: done, and in all. */
  done: number
  of: number
  ready: boolean
  /** The one thing it waits for besides time: an evening together, or her coming aboard. */
  waits?: 'evening' | 'aboard'
}
/** What's next on her road. Nothing when it's all behind you, or when nothing more is written for her. */
export function nextWith(state: Pick<LifeState, 'bonds' | 'cast'> & Partial<Pick<LifeState, 'day' | 'promises' | 'milestones'>>, game: World['game'], heroine: HeroineId): NextWithHer | undefined {
  const bond = bondOf(state, heroine), entry = state.cast[heroine], step = STEPS.find((s, i) => i >= bond.steps && !entry?.missing?.includes(s))
  if (!step || !entry || entry.unwritten || (entry.upTo && !hasTier(entry.upTo, NEEDS[step]))) return undefined
  if (step === 'ending' && entry.endingAfter && !state.milestones?.includes(entry.endingAfter)) return undefined
  const promise = state.promises?.[heroine]
  if (step === 'true-love' && promise && (promise.day === undefined || state.day === undefined || promise.day > state.day)) return undefined
  const pace = TUNINGS[game].pace[step]
  const [have, of] = pace.dates ? [bond.dates, pace.dates] : [bond.together, pace.together]
  const done = Math.min(have, of)
  // In Uma Cyberpunk `friend-2` is when she comes aboard. Everything after it happens on the ship.
  const waits = game === 'cyberpunk' && !bond.aboard && (entry.waits || STEPS.indexOf(step) > ABOARD) && STEPS.indexOf(step) >= ABOARD ? 'aboard' : bond.evenings < (pace.evenings ?? 0) ? 'evening' : undefined
  return { step, done, of, ready: done >= of && !waits, ...(waits && { waits }) }
}
/** In Uma Cyberpunk a five finds each other at its Reunion, so two of them are never on one line before the ship comes. */
export const mayMeet = (state: Pick<LifeState, 'bonds' | 'cast'>, game: World['game'], who: readonly HeroineId[]): boolean =>
  game !== 'cyberpunk' || !who.some((a, i) => who.slice(i + 1).some((b) => state.cast[a]?.party !== undefined && state.cast[a]!.party === state.cast[b]?.party && !bondOf(state, a).aboard && !bondOf(state, b).aboard))
/** As many of them as can sit together, in order. */
export const seat = (state: Pick<LifeState, 'bonds' | 'cast'>, game: World['game'], who: readonly HeroineId[], seats: number): HeroineId[] =>
  who.reduce<HeroineId[]>((at, id) => (at.length < seats && !at.includes(id) && mayMeet(state, game, [...at, id]) ? [...at, id] : at), [])
/** Whether a kind of evening is open with her. */
export function mayTake(state: Pick<LifeState, 'bonds' | 'cast'>, heroine: HeroineId, as: 'date' | 'out'): boolean {
  const { tier } = bondOf(state, heroine)
  return as === 'date' ? hasTier(tier, 'dating') && !!state.cast[heroine]?.dates?.length : hasTier(tier, 'friend') && !hasTier(tier, 'dating')
}

const fresh = (state: LifeState, game: World['game']): LifeState => {
  const { evening, at: _, last: __, beside: ___, fair: ____, morning: _____, ...rest } = state
  const day = state.day + 1
  const woke = evening?.as === 'date' && evening.reply === 'stay' && (evening.stage === 'night' || evening.stage === 'done') && state.bonds[evening.with[0]!]?.night === state.day
  return {
    ...rest, day, part: PARTS[0], visitsLeft: TUNINGS[game].visits, visited: [], read: [], plans: state.plans.filter((p) => p.day >= day),
    ...(woke && { morning: { heroine: evening.with[0]!, date: evening.date! } }),
  }
}
const dawn = (state: LifeState, world: World): { state: LifeState; events: GameEvent[] } => ({ state: fresh(state, world.game), events: [{ type: 'life/day', day: state.day + 1 }] })
const toEvening = (state: LifeState): LifeState => { const { at: _, last: __, fair: ___, ...rest } = state; return { ...rest, part: 'evening', visitsLeft: 0 } }

/** What each thing you do is, to her bar. A gift isn't here: it tops up her bar in `life/give`, and never counts towards her road. */
const TIME: Readonly<Record<Exclude<VisitKind | EveningKind, 'early'>, TimeTogether>> = {
  meet: 'visit', road: 'visit', talk: 'visit', hand: 'visit', introduce: 'visit', eat: 'meal', supper: 'meal', outing: 'outing', out: 'outing', birthday: 'birthday', festival: 'festival', date: 'date',
}
/** Gives each of them something, and remembers what to show. Her night fills her bar; everything else gives its points. */
function together(state: LifeState, who: readonly HeroineId[], gives: number | 'night', change: (bond: Bond) => Bond, outcome: Omit<Outcome, 'lit' | 'with' | 'as'> & { as: keyof typeof TIME }): LifeState {
  const bonds = { ...state.bonds }, lit: Outcome['lit'] = {}
  for (const id of who) {
    const before = bondOf(state, id), after = { ...change(gives === 'night' ? fill(before, 'night') : fill(before, TIME[outcome.as], gives)), seen: state.day }
    bonds[id] = after
    lit[id] = [before.bar, after.bar]
  }
  return { ...state, bonds, last: { ...outcome, with: [...who], lit } }
}
const count = (n: number) => (bond: Bond): Bond => ({ ...bond, together: bond.together + n })
const closer = (state: LifeState, who: readonly HeroineId[], by: number): LifeState => {
  const ties = { ...state.ties }
  who.forEach((a, i) => who.slice(i + 1).forEach((b, j) => { ties[pairOf(a, b)] = (ties[pairOf(a, b)] ?? 0) + (j === 0 ? by : 1) }))
  return { ...state, ties }
}
/** The third time makes it yours. */
function habit(state: LifeState, game: World['game'], key: string): LifeState {
  const times = (state.habits[key] ?? 0) + 1
  return { ...state, habits: { ...state.habits, [key]: times }, ...(times === TUNINGS[game].traditionAt && state.last && { last: { ...state.last, tradition: key } }) }
}

/** Uma Quest goes to one town a day. */
function mayGo(state: LifeState, game: World['game'], to: string): void {
  if (MAPS[game].moves !== 'day' || !MAPS[game].areas.some((a) => a.id === to) || !isOpen(game, to, state.opened)) refuse('There’s no road there.')
  if (state.at || state.fair) refuse('You’ve already set out today.')
  if (state.part === 'evening') refuse('It’s dark. There’s still tonight.')
}

function visit(state: LifeState, command: Extract<LifeCommand, { type: 'life/visit' }>, world: World): LifeState {
  const { game } = world, { with: who, as, way, piece, to } = command, tuning = TUNINGS[game], [her] = who
  if (state.part === 'evening') return refuse('The day’s over. There’s still tonight.')
  if (state.evening) return refuse('You’re already out with someone.')
  const cost = as === 'outing' ? tuning.visits : 1
  if (state.visitsLeft < cost) return refuse(as === 'outing' ? 'An outing needs the whole of the morning or the afternoon.' : 'There’s no time left for that.')
  const places = as === 'eat' ? 3 : as === 'introduce' ? 2 : 1
  if (!her || who.length > places || (as === 'introduce' && who.length !== 2) || new Set(who).size !== who.length || who.some((id) => !state.cast[id])) return refuse('You can’t do that with them.')
  if (who.some((id) => state.visited.includes(id))) return refuse('You’ve seen her already today. There’s tonight.')
  if (to !== undefined) {
    mayGo(state, game, to)
    if (who.length !== 1 || !['talk', 'road', 'birthday'].includes(as)) return refuse('You can’t do that on the road.')
  }
  const sky = skyOf(state, game), here = who.map((id) => placeOf(state, game, id)), area = to ?? here[0]!.area
  if (to === undefined && here.some((h) => h.area !== area)) return refuse('They’re not in the same place.')
  if (!mayMeet(state, game, who)) return refuse('Those two haven’t found each other yet.')
  if (MAPS[game].moves !== 'free' && state.at && state.at !== area) return refuse('She’s across town. You’d have to go there first.')
  const bonds = who.map((id) => bondOf(state, id))
  if (as === 'meet') { if (bonds[0]!.tier) return refuse('You’ve met.') } else if (bonds.some((b) => !b.tier)) return refuse('You haven’t met yet.')
  if (as === 'introduce' && !hasTier(bonds[0]!.tier, 'friend')) return refuse('Get to know her a little first.')
  if (as === 'road' && !nextWith(state, game, her)?.ready) return refuse('It isn’t the moment yet.')
  // Holding the wedding needs a ring (pillars.md, B3).
  if (as === 'road' && nextWith(state, game, her)?.step === 'true-love' && !ringFor(state, her)) return refuse(NEED_A_RING)
  if (as === 'birthday' && !(sinceBirthday(game, her, state.day) <= tuning.lateBirthday)) return refuse('It isn’t her birthday.')

  const landed = way && (as === 'talk' || as === 'hand' || as === 'eat') && waysFor(sky, her, state.day).includes(way) ? lands(moodOf(sky, her, state.day), way) || undefined : undefined
  const points = as === 'meet' ? 0 : as === 'road' ? tuning.bar.road : tuning.bar[as]
  const year = Math.ceil(state.day / 120)
  let next = together({ ...state, visitsLeft: state.visitsLeft - cost, at: area, ...(to !== undefined && { beside: her }), visited: [...state.visited, ...who], read: [...new Set([...state.read, ...who])] },
    who, points + (landed ? tuning.bar.lands : 0),
    (bond) => (as === 'meet' || as === 'road' ? bond : { ...count(as === 'outing' ? 2 : 1)(bond), ...(as === 'birthday' && { birthday: year }) }),
    { as, ...(way && { landed: !!landed }) })
  if (who.length > 1) next = closer(next, who, as === 'introduce' ? 3 : 1)
  if (as === 'eat' || as === 'hand' || as === 'outing') next = habit(next, game, habitOf(her, as, here[0]!.spot))
  if (state.asked && who.includes(state.asked)) { const { asked: _, ...rest } = next; next = rest }
  // Bringing up what happened: hers first.
  const said = as === 'talk' ? next.toTalkAbout.findIndex((m) => m.by === her || m.whom === her) : -1
  if (said >= 0) next = { ...next, toTalkAbout: next.toTalkAbout.filter((_, i) => i !== said) }
  // Nothing turns up in your pocket down a radio.
  next = area === CHANNEL ? next : found(next, game, her, as === 'outing' || to !== undefined || area === PORT ? 0.35 : 0.06)
  // She bets you something on the way, every other walk or so, and somebody ends up owing somebody supper.
  if (to !== undefined && as === 'talk' && !next.owes?.[her] && roll(state.seed, state.day, her, 'wager') < 0.55) {
    const owes = roll(state.seed, state.day, her, 'who wins') < 0.5 ? 'you' as const : 'her' as const
    next = { ...next, owes: { ...next.owes, [her]: owes }, last: { ...next.last!, wager: { n: Math.floor(roll(state.seed, state.day, her, 'which') * 1000), owes } } }
  }
  return piece ? { ...next, heard: { ...next.heard, [piece]: state.day } } : next
}
function found(state: LifeState, game: World['game'], where: string, chance: number): LifeState {
  const gift = findsIn(state.pocket).length < POCKET ? findOn(state, game, where, chance) : undefined
  return gift && state.last ? { ...state, pocket: [...state.pocket, gift], last: { ...state.last, found: gift } } : state
}
/** Supper with her settles it, whichever way round it was. */
function settled(state: LifeState, who: readonly HeroineId[]): LifeState {
  const paid = who.filter((id) => state.owes?.[id])
  return paid.length && state.last ? { ...state, owes: Object.fromEntries(Object.entries(state.owes!).filter(([id]) => !paid.includes(id))), last: { ...state.last, paid } } : state
}

function evening(state: LifeState, command: Extract<LifeCommand, { type: 'life/evening' }>, world: World): LifeState {
  const { game } = world, { as, with: who, date, early, guest } = command, tuning = TUNINGS[game]
  if (state.evening) return refuse('Tonight is already taken.')
  const now = state.part === 'evening' || (early && as === 'date' && state.part === 'second' && state.visitsLeft === tuning.visits)
  if (!now) return refuse('It isn’t evening yet.')
  if (new Set(who).size !== who.length || who.some((id) => !state.cast[id])) return refuse('You can’t do that with them.')
  if (as === 'meet') return who.length === 1 && !bondOf(state, who[0]!).tier ? { ...state, evening: { as, with: [...who], stage: 'done' }, visited: [...state.visited, ...who] } : refuse('You’ve met.')
  if (who.some((id) => !bondOf(state, id).tier)) return refuse('You haven’t met yet.')
  if (as === 'date' && Object.values(state.promises ?? {}).some(p => !p.married && p.day === state.day)) return refuse('A ceremony is booked.')
  if (as === 'date' && state.plans.some(p => p.day === state.day && (p.as !== as || !who.includes(p.heroine)))) return refuse('You’ve promised her tonight. Put it off first.')
  const base = { ...toEvening(state), plans: state.plans.filter((p) => p.day !== state.day) }
  const taken = (more: Partial<Evening>, s = base): LifeState => ({ ...s, evening: { as, with: [...who], stage: 'done', ...more } })
  if (as === 'early') return who.length ? refuse('An early night is just you.') : taken({})
  if (as === 'date' || as === 'out') {
    const [her] = who
    if (!her || who.length !== 1) return refuse('An evening like that is for two.')
    if (!mayTake(state, her, as)) return refuse(as === 'date' ? 'You two aren’t together. Not yet.' : 'Get to know her a little first.')
    if (as === 'out') return taken({}, settled(found(habit(together(base, [her], tuning.bar.out, (b) => ({ ...count(2)(b), evenings: b.evenings + 1 }), { as }), game, habitOf(her, 'out', 'evening')), game, 'out', game === 'cyberpunk' && !bondOf(state, her).aboard ? 0 : 0.3), [her]))
    const selected = datesWith(state, game, her, state.cast[her]!.dates!.length).find(d => d.n === date)
    if (!selected) return refuse('She hasn’t got that evening in mind.')
    const look = dateGroup(selected, state.cast[her]?.work)
    return taken({ date: selected.n, ...(look && { dateLook: look }), stage: 'date', ...(early && { early }) })
  }
  const festival = as === 'festival'
  if (festival && !festivalOn(game, state.day, state.days)) return refuse('There’s no festival tonight.')
  if (!who.length || who.length + (guest ? 1 : 0) > tuning.supperSeats) return refuse(who.length ? 'There aren’t that many chairs.' : 'Supper for one is an early night.')
  if (guest && (!state.cast[guest] || bondOf(state, guest).tier || who.includes(guest))) return refuse('You can’t bring her.')
  if (!mayMeet(state, game, guest ? [...who, guest] : who)) return refuse('Those two haven’t found each other yet.')
  const fed = settled(closer(together(base, who, festival ? tuning.bar.festival : tuning.bar.supper, (b) => ({ ...count(2)(b), evenings: b.evenings + 1 }), { as }), guest ? [...who, guest] : who, 2), who)
  // Whoever came along is about tomorrow, so you can meet her properly.
  return taken({ ...(guest && { guest }) }, guest ? { ...fed, asked: guest } : fed)
}

/** Her, and whoever of her five you know, as far as they'd come together. */
export function fiveOf(state: Pick<LifeState, 'bonds' | 'cast'>, game: World['game'], her: HeroineId): HeroineId[] {
  const party = state.cast[her]?.party
  return seat(state, game, [her, ...Object.keys(state.cast).filter((id) => id !== her && party !== undefined && state.cast[id]!.party === party && bondOf(state, id).tier).sort()], 5)
}
/** Whether the day can still go to the festival: there is one, you know somebody, and nothing's been done yet. */
export const mayFair = (state: LifeState, game: World['game']): boolean =>
  !!festivalOn(game, state.day, state.days) && state.part === PARTS[0] && !state.visited.length && !state.at && !state.evening && !state.fair && Object.values(state.bonds).some((b) => b.tier)

function toFair(state: LifeState, who: readonly HeroineId[], game: World['game']): LifeState {
  const festival = festivalOn(game, state.day, state.days) ?? refuse('There’s no festival today.')
  if (!mayFair(state, game)) return refuse(state.fair ? 'You’re already there.' : 'The day’s begun. There’s still dusk.')
  if (new Set(who).size !== who.length || who.length > 5 || who.some((id) => !state.cast[id])) return refuse('You can’t do that with them.')
  if (who.some((id) => !bondOf(state, id).tier)) return refuse('You haven’t met yet.')
  if (who.length > 1 && who.some((id) => state.cast[id]!.party === undefined || state.cast[id]!.party !== state.cast[who[0]!]!.party)) return refuse('Take one of them, or take her five.')
  if (!mayMeet(state, game, who)) return refuse('Those two haven’t found each other yet.')
  const promised = state.plans.find((p) => p.day === state.day)
  if (promised && !who.includes(promised.heroine)) return refuse('You’ve promised her tonight. Take her along, or put it off.')
  return { ...state, visitsLeft: 0, visited: [...who], fair: { id: festival.id, with: [...who], stops: [] } }
}
function stopAt(state: LifeState, stall: number): LifeState {
  const { fair } = state
  if (!fair) return refuse('There’s nothing to stop at.')
  if (fair.stops.length >= STOPS) return refuse('It’s nearly dusk.')
  if (!Number.isInteger(stall) || stall < 0 || stall >= STALLS || fair.stops.some((s) => s.stall === stall)) return refuse('You’ve been there.')
  // By yourself, you run into somebody you know at every stall, until you've run into everybody.
  const about = fair.with.length ? [] : shuffled(Object.keys(state.bonds).filter((id) => bondOf(state, id).tier && state.cast[id] && !state.visited.includes(id)).sort(), state.seed, state.day, 'fair'), met = about[0]
  return { ...state, visited: [...state.visited, ...(met ? [met] : [])], fair: { ...fair, stops: [...fair.stops, { stall, ...(met && { met }) }] } }
}
function dusk(state: LifeState, game: World['game']): LifeState {
  const { fair } = state, { bar } = TUNINGS[game]
  if (!fair) return refuse('There’s no festival tonight.')
  if (!fair.stops.length) return refuse('You’ve only just got here.')
  const met = fair.stops.flatMap((s) => (s.met ? [s.met] : [])), who = fair.with.length ? fair.with : met
  const base: LifeState = { ...toEvening(state), plans: state.plans.filter((p) => p.day !== state.day), evening: { as: 'festival', with: [...who], stage: 'done' } }
  if (!who.length) return base
  // A whole day with somebody is an evening with her. Bumping into her at a stall is a visit.
  const spent = fair.with.length
    ? settled(closer(together(base, who, bar.festival, (b) => ({ ...count(2)(b), evenings: b.evenings + 1 }), { as: 'festival' }), who, 2), who)
    : together(base, who, bar.talk, count(1), { as: 'festival' })
  return found(spent, game, who[0]!, 0.35)
}
function keepDay(state: LifeState, festival: Festival, game: World['game']): LifeState {
  if (!onADay(festival)) return refuse('That isn’t a day.')
  const others = (state.days ?? []).filter((f) => f.id !== festival.id), on = festivalOn(game, festival.season * DAYS_A_SEASON + festival.day, others)
  if (on) return refuse(`That’s ${on.name} already.`)
  return { ...state, days: [...others, { id: festival.id, name: festival.name, season: festival.season, day: festival.day, small: true }] }
}

/** Both answers move her road on the same. Only the light differs, and the canon sets that. */
function answered(state: LifeState, answer: Answer, world: World): LifeState {
  const night = state.evening
  if (night?.as !== 'date' || night.stage !== 'invite') return refuse('Nobody asked.')
  if (answer !== 'stay' && answer !== 'not-tonight') return refuse('No such reply.')
  const her = night.with[0]!, stay = answer === 'stay', { bar } = TUNINGS[world.game]
  const kind = state.cast[her]!.dates!.find((d) => d.n === night.date)?.kind ?? 'date'
  const next = together(state, [her], stay ? 'night' : bar.notTonight, (b) => ({ ...b, dates: b.dates + 1, evenings: b.evenings + 1, together: b.together + 2, ...(stay && { night: state.day }) }), { as: 'date' })
  return { ...settled(habit(next, world.game, habitOf(her, kind, 'date')), [her]), evening: { ...night, reply: answer, stage: stay ? 'night' : 'goodnight' } }
}

/** A host can record acceptance now and choose a day later. A combined ceremony scene still has its own result. */
function engagement(state: LifeState, heroine: HeroineId, day: number | undefined, game: World['game']): LifeState {
  const pending = nextWith({ cast: state.cast, bonds: state.bonds }, game, heroine)
  if (state.bonds[heroine]?.tier !== 'dating' || pending?.step !== 'true-love')
    return refuse('The proposal is not available.')
  const promised = state.promises?.[heroine]
  // She proposes, in every game, and the answer is yes or "not yet" (canon pages/bonds.md).
  if (!promised && (!pending.ready || day !== undefined)) return refuse("She hasn't asked yet.")
  if (day === undefined) {
    if (promised) return state
    return { ...state, promises: { ...state.promises, [heroine]: { agreed: state.day } } }
  }
  // Her proposal and your yes are at once. Booking the wedding needs a ring (pillars.md, B3).
  const ring = ringFor(state, heroine)
  if (!ring) return refuse(NEED_A_RING)
  if (!Number.isSafeInteger(day) || day < state.day || (day === state.day && !!state.evening))
    return refuse('Choose an open day.')
  if (state.plans.some(plan => plan.day === day) || Object.entries(state.promises ?? {}).some(([id, p]) => id !== heroine && p.day === day))
    return refuse('That day is promised.')
  if (game === 'farm' && festivalOn(game, day, state.days)) return refuse('That day is reserved.')
  const set = ringed(state, heroine, promised!, ring)
  return { ...set, promises: { ...set.promises, [heroine]: { ...set.promises![heroine]!, day } } }
}

function plan(state: LifeState, wanted: Plan, world: World): LifeState {
  const { heroine, day, as, early } = wanted
  if (!Number.isInteger(day) || day < state.day || (day === state.day && state.evening)) return refuse('That day’s gone.')
  if (day > state.day + TUNINGS[world.game].bookAhead) return refuse('That’s too far off to promise.')
  if (Object.values(state.promises ?? {}).some(p => !p.married && p.day === day)) return refuse('A ceremony is booked.')
  if (!state.cast[heroine] || !bondOf(state, heroine).tier) return refuse('You haven’t met yet.')
  if (as !== 'supper' && !mayTake(state, heroine, as)) return refuse(as === 'date' ? 'You two aren’t together. Not yet.' : 'Get to know her a little first.')
  if (state.plans.some(p => p.day === day && (p.heroine !== heroine || p.as !== as))) return refuse('Cancel the current plan before changing partners.')
  return { ...state, plans: [...state.plans.filter((p) => p.day !== day), { day, heroine, as, ...(early && { early }) }].sort((a, b) => a.day - b.day) }
}

/** What a cast's row says of her road. `unwritten` isn't here: it's looked up again. */
const FROM_THE_PACK: readonly string[] = ['party', 'ties', 'area', 'work', 'upTo', 'missing', 'dates', 'waits', 'endingAfter'] satisfies (keyof CastEntry)[]

const isTier = (word: string): word is Tier => (TIERS as readonly string[]).includes(word)
const without = (list: readonly string[], one: string): string[] => { const at = list.indexOf(one); return at < 0 ? [...list] : list.filter((_, i) => i !== at) }

/** The bond half's slice of a save. A battle never costs a day, and a day never costs a bond. */

/** A game-named spot must be on the game's map, in the area it says. */
function spotIn(state: LifeState, game: Game, area: string, spot: PlaceId): void {
  if (!areaOf(game, area)?.spots.some((x) => x.id === spot)) refuse(`There's no ${spot} in ${area}.`)
  if (!isOpen(game, spot, state.opened)) refuse(`${spot} isn’t open yet.`)
}

function atHome(state: LifeState, heroine: HeroineId, home: Home | undefined, game: Game): LifeState {
  if (!home) { const { [heroine]: _gone, ...rest } = state.homes ?? {}; return { ...state, homes: rest } }
  if (!state.cast[heroine]) refuse('She isn’t here.')
  if (!state.promises?.[heroine]?.married) refuse('Only a woman you’ve married is at home with you.')
  if (home.part !== 'first' && home.part !== 'second') refuse('She’s at home in the first part of the day or the second.')
  spotIn(state, game, home.area, home.spot)
  return { ...state, homes: { ...state.homes, [heroine]: { part: home.part, area: home.area, spot: home.spot } } }
}

function workAt(state: LifeState, heroine: HeroineId, workplace: Workplace | undefined, game: Game): LifeState {
  if (!workplace) { const { [heroine]: _gone, ...rest } = state.workplaces ?? {}; return { ...state, workplaces: rest } }
  if (!state.cast[heroine]) refuse('She isn’t here.')
  spotIn(state, game, workplace.area, workplace.spot)
  const { area, spot, rests } = workplace
  if (rests !== undefined && game === 'cyberpunk') refuse('The ship keeps watches, not rest days.')
  if (rests !== undefined && !(Number.isInteger(rests) && rests >= 0 && rests < calendarOf(game).weekdays.length)) refuse('Her rest day is a day of the week.')
  return { ...state, workplaces: { ...state.workplaces, [heroine]: { area, spot, ...(rests !== undefined && { rests }) } } }
}

function stayedOn(state: LifeState, heroine: HeroineId, area: string, spot: PlaceId, game: Game): LifeState {
  const night = state.evening
  if (night?.as !== 'supper' || !(night.with.includes(heroine) || night.guest === heroine)) refuse('She wasn’t at supper tonight.')
  spotIn(state, game, area, spot)
  return { ...state, stayed: { heroine, day: state.day + 1, area, spot } }
}

export const life: Module<LifeState, LifeCommand> = {
  id: 'life',
  version: 4,
  start: (world) => ({
    seed: Math.floor(world.random('life')() * 2 ** 31), day: 1, part: PARTS[0], visitsLeft: TUNINGS[world.game].visits, cast: {}, bonds: {}, visited: [], read: [], plans: [],
    ties: {}, habits: {}, pocket: [], keepsakes: [], heard: {}, toTalkAbout: [], taught: [],
  }),
  apply(state, command, world) {
    switch (command.type) {
      case 'life/cast': return { state: { ...state, cast: checkCast(command.cast) } }
      case 'life/know': return { state: { ...state, cast: { ...state.cast, ...checkCast({ [command.heroine]: { ...state.cast[command.heroine], ...command.entry } }) } } }
      case 'life/visit': return { state: visit(state, command, world) }
      case 'life/go': mayGo(state, world.game, command.to); return { state: { ...state, at: command.to } }
      case 'life/evening': {
        const next = evening(state, command, world)
        return { state: command.piece ? { ...next, heard: { ...next.heard, [command.piece]: state.day } } : next }
      }
      case 'life/festival': return { state: toFair(state, command.with, world.game) }
      case 'life/stop': return { state: stopAt(state, command.stall) }
      case 'life/dusk': return { state: dusk(state, world.game) }
      case 'life/keep-day': return { state: keepDay(state, command.festival, world.game) }
      case 'life/played': {
        const beat = state.evening?.stage === 'date' ? 'play' : state.evening?.stage === 'play' ? 'invite' : undefined
        return beat ? { state: { ...state, evening: { ...state.evening!, stage: beat } } } : refuse('There’s nothing to finish.')
      }
      case 'life/no-invite': {
        const night = state.evening
        if (night?.as !== 'date' || night.stage !== 'invite') return refuse('No pending invitation.')
        return { state: { ...state, evening: { ...night, stage: 'done' } } }
      }
      case 'life/answer': return { state: answered(state, command.answer, world) }
      case 'life/turn': {
        if (state.part === 'evening') {
          const stage = state.evening?.stage
          return stage === 'date' || stage === 'play' || stage === 'invite' ? refuse('She’s right here.') : dawn(state, world)
        }
        if (state.fair) return refuse('It isn’t dusk yet.')
        if (state.part === 'second') return { state: toEvening(state) }
        // A town is for the whole day. A quarter is for the morning.
        return { state: { ...toEvening(state), ...(MAPS[world.game].moves === 'day' && state.at && { at: state.at }), part: 'second', visitsLeft: TUNINGS[world.game].visits } }
      }
      case 'life/quiet-day':
        if (state.evening) return refuse('She’s right here.')
        if (state.fair) return refuse('It isn’t dusk yet.')
        return state.part !== 'evening' && state.plans.some((p) => p.day === state.day) ? { state: toEvening(state) } : dawn(state, world)
      case 'life/morning-done': { const { morning: _, ...rest } = state; return { state: rest } }
      case 'life/agree': return { state: engagement(state, command.heroine, undefined, world.game) }
      case 'life/schedule': return { state: engagement(state, command.heroine, command.day, world.game) }
      case 'life/plan': return { state: plan(state, command.plan, world) }
      case 'life/unplan': return { state: { ...state, plans: state.plans.filter((p) => p.day !== command.day) } }
      case 'life/home': return { state: atHome(state, command.heroine, command.home, world.game) }
      case 'life/stayed': return { state: stayedOn(state, command.heroine, command.area, command.spot, world.game) }
      case 'life/workplace': return { state: workAt(state, command.heroine, command.workplace, world.game) }
      case 'life/open':
        if (!mayOpen(world.game, command.place)) return refuse(`There’s nothing shut called ${command.place}.`)
        return { state: state.opened?.includes(command.place) ? state : { ...state, opened: [...(state.opened ?? []), command.place].sort() } }
      case 'life/ask':
        if (state.cast[command.heroine]?.unwritten) return refuse('Her story isn’t here yet.')
        return state.cast[command.heroine] && !bondOf(state, command.heroine).tier ? { state: { ...state, asked: command.heroine } } : refuse('You know where to find her.')
      case 'life/find':
        // Only what you come across fills your pockets.
        return findsIn(state.pocket).length < POCKET || !findsIn([command.gift]).length ? { state: { ...state, pocket: [...state.pocket, command.gift] } } : refuse('Your pockets are full.')
      case 'life/keep':
        if (typeof command.item !== 'string' || !command.item || command.item.endsWith('/')) return refuse('There’s nothing to keep.')
        return { state: { ...state, pocket: [...state.pocket, command.item] } }
      case 'life/give': {
        const { gift, to, piece } = command, bond = bondOf(state, to), birthday = sinceBirthday(world.game, to, state.day) === 0, item = itemOf(gift), tuning = TUNINGS[world.game]
        if (!state.pocket.includes(gift)) return refuse('You haven’t got that.')
        if (!bond.tier) return refuse('You haven’t met yet.')
        if (world.game === 'cyberpunk' && !bond.aboard) return refuse('You can’t pass it down a line. It’ll keep.')
        const heard = piece ? { heard: { ...state.heard, [piece]: state.day } } : {}
        // Her ring goes on her promise, once she's asked: it's for the wedding, so it's no gift (pillars.md, B3).
        if (item.kind === 'ring') {
          const promise = state.promises?.[to]
          if (!promise) return refuse('She hasn’t asked yet.')
          if (promise.married) return refuse('You’re married already.')
          if (promise.ring) return refuse('She has her ring.')
          return { state: { ...ringed(state, to, promise, gift), ...heard } }
        }
        if (!birthday && bond.gift !== undefined && state.day - bond.gift < tuning.giftEvery) return refuse('She’s still pleased with the last one.')
        // A gift she loves tops up her bar like a talk, and a crafted one like a meal, once every `giftEvery` days. It never counts
        // towards her road: the next step still needs its time together (pillars.md, B1). Then it's hers, and remembered;
        // jewellery among it, which her scenes show (B4).
        const gives = item.crafted ? tuning.bar.eat : gift === wishOf(world.game, state.seed, to) ? tuning.bar.talk : 0
        const tops = gives > 0 && (bond.topped === undefined || state.day - bond.topped >= tuning.giftEvery)
        const after: Bond = { ...(tops ? { ...fill(bond, item.crafted ? 'meal' : 'visit', gives), topped: state.day } : bond), gift: state.day }
        return { state: { ...state, pocket: without(state.pocket, gift), keepsakes: [...state.keepsakes, { gift, to, day: state.day }], bonds: { ...state.bonds, [to]: after }, ...heard } }
      }
      case 'life/taught': return { state: state.taught.includes(command.word) ? state : { ...state, taught: [...state.taught, command.word] } }
      case 'life/desk':
        if (world.game !== 'farm' || state.desk?.day === state.day || !Number.isInteger(command.matter) || command.matter < 0) return refuse('There’s nothing on your desk.')
        return { state: { ...state, desk: { day: state.day, matter: command.matter, choice: command.choice ? 1 : 0 } } }
      case 'life/read': return { state: state.mail === state.day ? state : { ...state, mail: state.day } }
      default: return refuse('That isn’t something you can do today.')
    }
  },
  bond: (state, heroine) => bondView(state, heroine),
  hear(state, event, world) {
    if (event.type === 'story/done') return heard(state, event, world)
    if (event.type === 'battle/done') {
      const { fought } = event.report
      const moments = event.report.moments.filter(m => fought.includes(m.by) && (m.whom === undefined || fought.includes(m.whom)))
      const bonds = { ...state.bonds }
      // Only from whoever was in it. A woman you don't take into battle keeps her bar.
      for (const [heroine, used] of Object.entries(barsUsed(event.report))) if (bonds[heroine]) bonds[heroine] = spend(bonds[heroine], used)
      return { ...state, bonds, toTalkAbout: [...state.toTalkAbout, ...moments].slice(-MOMENTS_KEPT) }
    }
    return state
  },
  /**
   * Up to 3 a save could mark a Heroine as closed, and as not written yet along with it. Her road's open, so she keeps what the pack said of
   * her and nothing else, and what isn't written is read again when you go to her. From 1, which kept only a day, a tier and a bar, it's all new.
   */
  upgrade(old, from) {
    if (from > 1) {
      const was = old as LifeState
      return { ...was, cast: Object.fromEntries(Object.entries(was.cast).map(([id, entry]) => [id, Object.fromEntries(Object.entries(entry).filter(([key]) => FROM_THE_PACK.includes(key)))])) }
    }
    const was = old as { day: number; part: DayPart; visitsLeft: number; bonds: Record<HeroineId, { tier: Tier | null; bar: number }>; toTalkAbout: Moment[] }
    const steps = (tier: Tier | null) => (tier ? 1 + STEPS.indexOf((Object.keys(TIERS_BY_STEP) as RoadStep[]).find((s) => TIERS_BY_STEP[s] === tier)!) : 0)
    return {
      seed: 1, day: was.day, part: was.part, visitsLeft: was.visitsLeft, cast: {}, visited: [], read: [], plans: [], ties: {}, habits: {}, pocket: [], keepsakes: [], heard: {}, taught: [], toTalkAbout: was.toTalkAbout,
      bonds: Object.fromEntries(Object.entries(was.bonds).map(([id, b]) => [id, { ...STRANGER, ...b, steps: steps(b.tier) }])),
    }
  },
}

/** A scene ended. It can raise a tier, move her road on, or take a date to its next beat. */
function heard(state: LifeState, event: Extract<GameEvent, { type: 'story/done' }>, world: World): LifeState {
  const { heroine, scene, earned } = event
  // The world beat can precede meeting her or follow the ceremony. Keep only stable ids from story results.
  const facts = earned.filter(f => f.startsWith('fact/')).map(f => f.slice(5))
  if (facts.some(id => !state.milestones?.includes(id))) state = { ...state, milestones: [...new Set([...(state.milestones ?? []), ...facts])] }
  if (!heroine) return state
  const name = scene.startsWith(`heroine/${heroine}/`) ? scene.slice(`heroine/${heroine}/`.length) : ''
  let next = state
  const night = state.evening
  if (night?.as === 'date' && night.with[0] === heroine && name.startsWith(`date/${night.date}`)) {
    const beat = name.slice(`date/${night.date}`.length)
    if (beat === '/together' && night.stage === 'date') next = { ...next, evening: { ...night, stage: 'play' } }
    else if (beat === '/invite' && night.stage === 'invite') {
      // A saved activity can have choices of its own. Only this invitation may answer for this pair.
      const last = world.read<StoryState>('story')?.played.at(-1)
      const replies = last?.scene === scene && last.heroine === heroine ? Object.values(last.answers ?? {}) : []
      const reply = replies.length === 1 ? replies[0] : undefined
      if (reply !== 'stay' && reply !== 'not-tonight') return { ...next, evening: { ...night, stage: 'done' } }
      next = answered(next, reply, world)
    } else if ((beat === '/night' && night.stage === 'night') || (beat === '/not-tonight' && night.stage === 'goodnight')) next = { ...next, evening: { ...night, stage: 'done' } }
  }
  // Finishing a date can count the evening, but never grants a road tier, even on a stale invitation.
  if (event.again || name.startsWith('date/')) return next
  if (name === 'ending' && nextWith(next, world.game, heroine)?.step !== 'ending') return next
  if (name === 'ending' && !earned.includes('ending')) return next
  if (name === 'opening-1' && !next.first) next = { ...next, first: heroine }
  // Uma Cyberpunk opens at night: she calls back to find out who you were.
  if (name.startsWith('opening-') && world.game === 'cyberpunk' && next.day === 1 && next.part === PARTS[0] && !Object.values(next.bonds).some((b) => b.tier)) next = toEvening(next)
  const bond = bondOf(next, heroine)
  let after = bond
  for (const e of earned) {
    // One road to Trusted in every game: only her trust scene grants it (canon pages/bonds.md, the tiers).
    if (e === 'tier/trusted' && (name !== 'trusted' || !hasTier(bond.tier, 'friend') || hasTier(bond.tier, 'trusted'))) continue
    if (e === 'tier/true-love') {
      const pending = nextWith(next, world.game, heroine)
      // Holding the wedding needs a ring (pillars.md, B3).
      if (name !== 'true-love' || pending?.step !== name || !pending.ready || !ringFor(next, heroine)) continue
    }
    if (e.startsWith('tier/') && isTier(e.slice(5))) after = raise(after, e.slice(5) as Tier)
  }
  // A road scene counts when it gave what it's for. "Not yet" leaves everything as it was, and she can be asked again.
  const step = STEPS.indexOf(name as RoadStep), wants = TIERS_BY_STEP[name as RoadStep]
  if (step >= 0 && step >= bond.steps && (!wants || hasTier(after.tier, wants))) after = { ...after, steps: step + 1, together: 0, evenings: 0 }
  if (after.tier === 'true-love' && bond.tier === 'dating') {
    const promise = { ...next.promises?.[heroine], agreed: next.promises?.[heroine]?.agreed ?? state.day }, ring = ringFor(next, heroine)
    if (ring) next = ringed(next, heroine, promise, ring)
    next = { ...next, promises: { ...next.promises, [heroine]: { ...promise, ...(ring && { ring }), day: state.day, married: state.day } } }
  }
  const bonds = after === bond ? next.bonds : { ...next.bonds, [heroine]: after }
  // Her whole five comes aboard together: when their chapters say so, or in the scene where you finally meet.
  const came = earned.includes('fact/aboard') || (world.game === 'cyberpunk' && name === 'friend-2'), party = next.cast[heroine]?.party
  const five = came ? [heroine, ...Object.keys(next.cast).filter((id) => id !== heroine && party !== undefined && next.cast[id]!.party === party)] : []
  return { ...next, bonds: five.length ? { ...bonds, ...Object.fromEntries(five.map((id) => [id, { ...(bonds[id] ?? STRANGER), aboard: true as const }])) } : bonds }
}
