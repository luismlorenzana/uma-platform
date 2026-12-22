// One function: ask for a slot, get a picture. It never throws, never waits and never says no.
import { chooser, hash, isLook, lookOf, moodOf, type ArtSlot, type Game, type Look, type Mood } from './ids.js'
import { friendly, isFriend, isShared } from './friends.js'
import { personOf, type Theme } from './person.js'
import { foeLook, foeParts } from './foes.js'
import { ATTACK, castSet, foeSet, heroineTraits, type RigPart, type Shield, type SpriteRequest, type Weapon } from './sprites/index.js'
import { dress } from './sprites/wardrobe.js'
import { address, Defs, svg } from './draw/svg.js'
import { corner } from './draw/corner.js'
import { creatureCard, expression, portrait, PORTRAIT } from './draw/portrait.js'
import type { Sitter } from './draw/person.js'
import { isPlaceKind, place, placeKind, PLACE, saysPlace, type PlaceKind } from './draw/place.js'
import { hourOf, weatherOf } from './draw/look.js'
import { map } from './draw/map.js'
import { splash } from './draw/splash.js'
import { crest, icon, voiceCard } from './draw/icon.js'
import { fx, FX_FRAMES, FX_SIZE } from './draw/fx.js'
import { sheet } from './draw/pixels.js'
import { slotKind } from './slots.js'

export { ART_KINDS, GAMES, isLook, lookOf, LOOKS, moodOf, MOODS, type ArtKind, type ArtSlot, type Game, type Look, type Mood } from './ids.js'
export { isFriend } from './friends.js'
export { personOf, type Person, type Theme } from './person.js'
export * from './slots.js'
export { PLACE_KINDS, saysPlace, type PlaceKind } from './draw/place.js'
export { artQueue, queueMarkdown, type QueueRow } from './queue.js'

/** Who someone is, when the game knows: her own colours, which people she is, and whether her story is a friendship only. */
export interface Known {
  theme?: Theme
  people?: SpriteRequest['people']
  /**
   * No romance for her. She's never drawn on a date, at a wedding, in swimwear or in sleepwear, whatever a screen asks: she
   * gets her day clothes, and a moment among friends. Everyone but a cleared Heroine is kept so already (UC68), and no
   * option turns it off: this only adds to them.
   */
  friendsOnly?: boolean
}
export interface StandInOptions extends Known {
  game: Game
  /** False leaves the "stand-in" tag off. */
  mark?: boolean
  /** A place's kind, when the game knows better than its id. */
  as?: PlaceKind
  /** Portraits: false leaves the backdrop out, to stand her over a place. */
  backdrop?: boolean
  /** Icons: false draws the thing without its token. */
  token?: boolean
  /** Portraits and faces: this id is a foe, though it isn't one of the 90. */
  foe?: boolean
  weapon?: Weapon; shield?: Shield; broken?: readonly RigPart[]
  /** What each of her own arms carries (a rig's). It wins over `weapon` and `shield`. */
  arms?: SpriteRequest['arms']
  /** Splashes: others in the picture with her, by id. */
  with?: readonly string[]
  /** Everyone's colours, for a picture with more than one person in it. */
  known?: (id: string) => Known | undefined
  /** The kind of any place, by id. One of `PLACE_KINDS` decides; a book's own word (`office`, `hollow`) is used when the id says nothing. */
  placeOf?: (id: string) => PlaceKind | (string & {}) | undefined
}
export interface Sheet { columns: number; rows: string[]; frames: number; fps: number }
/** A stand-in: the engine's `Art`, always from the stand-in layer. */
export interface StandIn { url: string; source: 'stand-in'; width: number; height: number; focus: readonly [number, number]; sheet?: Sheet; /** A figure on nothing, to stand in a place. */ cutout?: true }

const POSE_FRAMES: Readonly<Record<string, readonly [string, number]>> = {
  idle: ['idle', 0], ready: ['idle', 0], attack: ['attack', -1], act: ['attack', -1], strike: ['attack', -1], cast: ['cast', 3], guard: ['guard', 1], hit: ['hurt', 0], hurt: ['hurt', 0], broken: ['broken', 0], break: ['broken', 0], 'rig-break': ['broken', 0], dazzled: ['broken', 0], kneel: ['kneel', 0], guttered: ['kneel', 0],
  down: ['down', 2], win: ['victory', 3], victory: ['victory', 3], limit: ['limit', 2], bloom: ['limit', 2], weary: ['weary', 0], walk: ['walk', 1], rise: ['rise', 1], leave: ['leave', 1], windup: ['attack', -1],
}
/** The frame of each attack that says what it is without reaching out of the picture. */
const TELLING: Readonly<Record<string, number>> = { swing: 1, thrust: 0, shoot: 1, cast: 3 }
const PARTY_ARMS: Readonly<Record<Game, readonly Weapon[]>> = { farm: ['wand', 'bow', 'katana', 'staff', 'fan', 'lance'], quest: ['sword', 'lance', 'bow', 'staff', 'greatsword', 'axe', 'tome'], cyberpunk: ['gun', 'katana', 'cannon', 'sword', 'staff'] }
/** The weapon a party member holds when nobody says. */
export const usualWeapon = (game: Game, id: string): Weapon => chooser('arms/' + id).pick(PARTY_ARMS[game])

/** The slot she's drawn for. The layer honours the eligibility list together with the game’s own restrictions. */
const kept = (slot: ArtSlot, o: StandInOptions): ArtSlot => (isFriend(slot.subject) || o.friendsOnly || o.known?.(slot.subject)?.friendsOnly ? friendly(slot) : slot)
/** Who else is in the picture. Nobody held to friendship stands in the background of somebody else's romance. */
const company = (slot: ArtSlot, o: StandInOptions): readonly string[] => (o.with ?? []).filter((id) => isShared(slot.look, slot.mood) || !(isFriend(id) || o.known?.(id)?.friendsOnly))
/** The stand-in story's townsfolk, by id. A game's own `known` comes first. */
const TOWN: Readonly<Record<string, SpriteRequest['people']>> = { ockley: 'elf', tibbett: 'dryad', crake: 'elf', bristow: 'orc', teacher: 'siren', steward: 'human', chandler: 'human', thrupp: 'rabbit', gall: 'orc', landlady: 'human', reeve: 'human', harpy: 'harpy', 'player-queen': 'human', hill: 'dragon', dace: 'human', noor: 'human', cook: 'human', constable: 'human', noodles: 'human', docker: 'human' }
/** Speakers that aren't anyone: a loudspeaker, a recorder. */
const VOICES: Readonly<Record<string, string>> = { desk: 'sound', log: 'hack', speaker: 'sound', radio: 'radio' }

/** A slot's `look` may name an outfit, a pose, or both (`awakened/hit`). */
function wears(look: string | undefined, fallback: Look): { look: Look; pose: string } {
  const parts = (look ?? '').split(/[/ ]/).filter(Boolean)
  return { look: parts.filter(isLook).map(lookOf)[0] ?? fallback, pose: parts.find((p) => p in POSE_FRAMES) ?? 'idle' }
}
function sitterOf(o: StandInOptions, subject: string, look: Look, mood: Mood): Sitter {
  const who = o.known?.(subject), theme = o.theme ?? who?.theme, people = o.people ?? who?.people ?? TOWN[subject] ?? 'uma'
  if (foeParts(subject) || o.foe) { const f = foeLook(o.game, subject); if (f.kind === 'woman') return { game: o.game, person: { ...personOf(subject, { main: f.colours.theme, sub: f.colours.accent }), hairColour: f.colours.hair!, hair: f.spec.traits.hair }, outfit: f.spec.outfit, mood, traits: f.spec.traits, foe: true, ...(f.colours.skin ? { skin: f.colours.skin } : {}) } }
  const d = dress(o.game, look), t = heroineTraits(subject, theme, people)
  return { game: o.game, person: personOf(subject, theme), outfit: d.outfit, mood, traits: { ...t.traits, ...(d.wings ? { wings: d.wings } : {}) }, ...(t.colours.skin ? { skin: t.colours.skin } : {}), ...(look === 'wedding' ? { cloth: '#f4eee6' } : {}) }
}

function battler(o: StandInOptions, slot: ArtSlot, foe: boolean): string {
  const w = wears(slot.look, 'combat'), [action, at] = POSE_FRAMES[w.pose]!, who = o.known?.(slot.subject), weapon = o.weapon ?? (foe ? undefined : usualWeapon(o.game, slot.subject)), theme = o.theme ?? who?.theme, people = o.people ?? who?.people ?? TOWN[slot.subject]
  const beast = foe ? foeLook(o.game, slot.subject) : null, strike = action !== 'attack' ? action : beast?.kind === 'creature' ? 'swing' : ATTACK[weapon ?? (beast?.kind === 'woman' ? beast.weapon : 'sword')]
  const request: SpriteRequest = { game: o.game, subject: slot.subject, look: w.look, actions: [strike], still: true, ...(weapon ? { weapon } : {}), ...(theme ? { theme } : {}), ...(people ? { people } : {}), ...(o.broken ? { broken: o.broken } : {}), ...(o.arms ? { arms: o.arms } : {}), ...(o.shield ? { shield: o.shield } : {}) }
  const set = foe ? foeSet(request) : castSet(request), frames = set.set.actions[strike]!.frames, f = frames[at < 0 ? TELLING[strike]! : Math.min(at, frames.length - 1)]!
  // One size for every pose, in whole pixels a texel, standing on the same line; only a woman lying down is a step smaller.
  const scale = Math.max(4, Math.min(strike === 'down' || (beast?.kind === 'creature' && beast.size > 1.3) ? 6 : 7, Math.floor(748 / (f.h / 3)))), middle = (f.dx + f.w / 2 - set.set.foot.x) / 3 * scale
  return sheet(512, 768, set, [{ frame: f, at: [256 - middle, 756] }], scale)
}
const WALKS = ['front', 'back', 'left', 'right'] as const
function walker(o: StandInOptions, slot: ArtSlot): StandIn {
  const who = o.known?.(slot.subject), theme = o.theme ?? who?.theme, people = o.people ?? who?.people ?? TOWN[slot.subject], set = castSet({ game: o.game, subject: slot.subject, look: lookOf(slot.look), actions: [...WALKS.map((w) => `walk-${w}`), 'turnaround'], still: true, ...(theme ? { theme } : {}), ...(people ? { people } : {}) })
  const still = (w: string) => set.set.actions.turnaround!.frames.find((f) => f.view === w)!
  const frames = [...WALKS.flatMap((w, r) => Array.from({ length: 6 }, (_, c) => ({ frame: still(w), at: [c * 256 + 128, r * 256 + 241] as const }))), ...WALKS.flatMap((w, r) => set.set.actions[`walk-${w}`]!.frames.map((frame, c) => ({ frame, at: [c * 256 + 128, (r + 4) * 256 + 241] as const })))]
  return { url: sheet(1536, 2048, set, frames, 3), source: 'stand-in', width: 1536, height: 2048, focus: [0.5, 0.52], cutout: true, sheet: { columns: 6, rows: [...WALKS.map((w) => `stand-${w}`), ...WALKS.map((w) => `walk-${w}`)], frames: 6, fps: 9 } }
}

/** Small fry that aren't women: their picture is the thing itself, before their game's backdrop. */
const RABBLE = /^(hollowborn|mute|shade-\d|wild|goods-lift)/
function rabble(o: StandInOptions, id: string, face: boolean, tag: string): string {
  const set = foeSet({ game: o.game, subject: id, actions: ['idle'], still: true }), f = set.set.actions.idle!.frames[0]!, scale = Math.floor(Math.min(440 / (f.w / 3), 520 / (f.h / 3)))
  return creatureCard({ game: o.game, person: personOf(id), outfit: dress(o.game, 'spring').outfit, mood: 'neutral' }, sheet(525, 700, set, [{ frame: f, at: [262 - (f.dx + f.w / 2 - set.set.foot.x) / 3 * scale, 640] }], scale), tag, face)
}

function paint(slot: ArtSlot, o: StandInOptions): StandIn {
  const k = slotKind(slot.kind), tag = o.mark === false ? '' : corner(k.frame.width), of = (url: string, width: number, height: number, cutout = false): StandIn => ({ url, source: 'stand-in', width, height, focus: k.focus, ...(cutout ? { cutout: true } : {}) })
  switch (slot.kind) {
    case 'portrait': case 'expression': {
      const mood = moodOf(slot.mood), face = slot.kind === 'expression', look = wears(slot.look, foeParts(slot.subject) ? 'combat' : 'spring').look
      if (VOICES[slot.subject]) return of(address(voiceCard(o.game, VOICES[slot.subject]!, face)), k.frame.width, k.frame.height, !face)
      if (RABBLE.test(slot.subject)) return of(address(rabble(o, slot.subject, face, tag)), k.frame.width, k.frame.height)
      return face ? of(address(expression(sitterOf(o, slot.subject, look, mood), o.mark === false ? '' : corner(192))), 192, 192) : of(address(portrait(sitterOf(o, slot.subject, look, mood), o.backdrop === false ? '' : tag, { backdrop: o.backdrop ?? true })), PORTRAIT.width, PORTRAIT.height, o.backdrop === false)
    }
    case 'splash': { const theme = o.theme ?? o.known?.(slot.subject)?.theme; return of(address(splash({ game: o.game, subject: slot.subject, name: slot.look ?? '', ...(theme ? { theme } : {}), ...(slot.mood ? { mood: slot.mood } : {}), sitter: (look, mood) => sitterOf(o, slot.subject, look, mood), others: company(slot, o).map((id) => { const { theme: _own, people: _hers, friendsOnly: _kept, ...rest } = o; return sitterOf(rest, id, 'spring', 'happy') }) }, tag)), PLACE.width, PLACE.height) }
    case 'place': { const told = o.placeOf?.(slot.subject), kind = o.as ?? (told ? isPlaceKind(told) ? told : saysPlace(slot.subject) ? undefined : placeKind(o.game, told) : undefined); return of(address(place({ game: o.game, id: slot.subject, ...(kind ? { kind } : {}), hour: hourOf(`${slot.look ?? ''}`, /hollow|breach/.test(slot.subject) ? 'hollow' : 'day'), weather: weatherOf(slot.look) }, tag)), PLACE.width, PLACE.height) }
    case 'map': return of(address(map(o.game, slot.look ? `${slot.subject}-${slot.look}` : slot.subject, tag)), PLACE.width, PLACE.height)
    case 'sprite': return walker(o, slot)
    case 'battle': return of(battler(o, slot, foeParts(slot.subject) !== null), 512, 768, true)
    case 'foe': return of(battler(o, slot, true), 512, 768, true)
    case 'icon': return of(address(/^(crest|party|team|coven|power|court|crew)[-./]/.test(slot.subject) ? crest(o.game, slot.subject, tag) : icon(o.game, slot.look ? `${slot.subject}-${slot.look}` : slot.subject, tag, { token: o.token ?? true })), 96, 96)
    case 'fx': return { ...of(address(fx(o.game, slot.look ? `${slot.subject}-${slot.look}` : slot.subject, '')), FX_SIZE * FX_FRAMES, FX_SIZE), sheet: { columns: FX_FRAMES, rows: ['play'], frames: FX_FRAMES, fps: 18 } }
  }
}
/** The last answer: the slot's frame in one flat colour, should a painter ever fail. */
const plain = (slot: ArtSlot): StandIn => { const k = slotKind(slot.kind) ?? slotKind('place'), h = hash(slot.subject) % 360; return { url: address(svg(k.frame.width, k.frame.height, new Defs(), `<rect width="100%" height="100%" fill="hsl(${h} 24% 40%)"/>`)), source: 'stand-in', width: k.frame.width, height: k.frame.height, focus: k.focus } }

/** Ask for a slot, get a picture. The same question always gets the same one. */
export function standIn(slot: ArtSlot & StandInOptions): StandIn {
  try { return paint(kept(slot, slot), slot) } catch { return plain(slot) }
}

export interface StandInWorld extends Pick<StandInOptions, 'game' | 'mark' | 'backdrop' | 'known' | 'placeOf'> { /** How many pictures to keep ready. */ keep?: number }
/**
 * The engine's stand-in layer (its `ArtLayer`): give it to the resolver, or to an extension's `art`, and every slot has an
 * answer. Portraits come as cut-outs, so she stands in the scene; `backdrop: true` puts her on her game's card instead.
 */
export function createStandIns(world: StandInWorld): { source: 'stand-in'; find(key: string, slot: ArtSlot): Omit<StandIn, 'source'>; served(): string[] } {
  const kept = new Map<string, StandIn>(), asked = new Set<string>(), keep = world.keep ?? 160
  return {
    source: 'stand-in',
    find(key, slot) {
      asked.add(key)
      let art = kept.get(key)
      if (art) kept.delete(key); else art = standIn({ ...slot, ...world, backdrop: world.backdrop ?? false })
      kept.set(key, art)
      if (kept.size > keep) kept.delete(kept.keys().next().value!)
      const { source: _always, ...rest } = art
      return rest
    },
    served: () => [...asked],
  }
}
