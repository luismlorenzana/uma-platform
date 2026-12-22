// The fighters and walkers a game asks for: a Heroine, a foe or a townsperson as a sprite set the stage plays.
import { hash, isLook, lookOf, type Game, type Look } from '../ids.js'
import { friendLook, isFriend } from '../friends.js'
import { personOf, type Theme } from '../person.js'
import { foeLook } from '../foes.js'
import { type Outfit, type Shield, type Traits, type Weapon } from './body.js'
import { creature } from './creatures.js'
import { dress } from './wardrobe.js'
import { ACTIONS, FOE_ACTIONS } from './poses.js'
import { buildSet, figure, type BuiltSet, type SetRequest } from './set.js'
import type { Colours } from './palette.js'

export type { BuiltSet, StandInPage, StandInSet, SetAction, SetFrame } from './set.js'
export type { Shield, Weapon } from './body.js'
export const WEAPONS = ['sword', 'greatsword', 'katana', 'axe', 'lance', 'bow', 'staff', 'tome', 'gun', 'cannon', 'wand', 'fan', 'hammer', 'trough'] as const satisfies readonly Weapon[]
/** A rig's parts. A broken one is drawn dark, stripped of its plate and sparking. */
export const RIG_PARTS = ['core', 'nearArm', 'farArm', 'legs', 'visor'] as const
export type RigPart = (typeof RIG_PARTS)[number]

const FIGHT = ['idle', 'walk', 'run', 'hop', 'swing', 'thrust', 'shoot', 'cast', 'guard', 'hurt', 'broken', 'kneel', 'rise', 'down', 'victory', 'limit', 'weary', 'leave', 'windup-swing', 'windup-thrust', 'windup-shoot', 'windup-cast'] as const
const FIELD = ['walk-front', 'walk-back', 'walk-left', 'walk-right', 'run-front', 'run-back', 'run-left', 'run-right', 'turnaround'] as const
const EMOTES = ['nod', 'surprise', 'laugh', 'sad', 'angry', 'wave'] as const
/** Groups of actions, so a screen builds only what it plays. */
export const ACTION_GROUPS = { battle: FIGHT, field: FIELD, emotes: EMOTES, townsfolk: ['idle', ...FIELD.filter((n) => !n.startsWith('run')), ...EMOTES], all: Object.keys(ACTIONS) } as const
export type ActionGroup = keyof typeof ACTION_GROUPS

/** The action each weapon attacks with. */
export const ATTACK: Readonly<Record<Weapon, 'swing' | 'thrust' | 'shoot' | 'cast'>> = { sword: 'swing', greatsword: 'swing', katana: 'swing', axe: 'swing', fan: 'swing', hammer: 'swing', lance: 'thrust', bow: 'shoot', gun: 'shoot', cannon: 'shoot', staff: 'cast', wand: 'cast', tome: 'cast', trough: 'cast' }
/** What each game's battles call the shared states. */
const ALIASES = (weapon: Weapon): Record<string, string> => ({ windup: `windup-${ATTACK[weapon]}`, attack: ATTACK[weapon], act: ATTACK[weapon], hit: 'hurt', break: 'broken', 'rig-break': 'broken', dazzled: 'broken', win: 'victory', phase: 'limit', settle: 'rise', 'reboot-rise': 'rise', withdraw: 'hop', guttered: 'kneel' })

export interface SpriteRequest {
  game: Game
  /** A cast id, a foe slot, or a game's own foe id. */
  subject: string
  /** An outfit slot, or a game's own name for it. A battler wears `combat` when nothing is asked. */
  look?: string
  /** Her own colours, when the game has them. */
  theme?: Theme
  /** Which actions to draw: a group, or names. Fewer is faster. */
  actions?: ActionGroup | readonly string[]
  /** Drawn in her hand. Leave it out to put uma-art's held items on the frames' grips, as real sets do. */
  weapon?: Weapon
  /** Held before her: a plate shield, or a door with this many of its four planks left. */
  shield?: Shield
  /** Which way fight frames look. Party members face image-left and foes image-right unless told. */
  faces?: 'left' | 'right'
  /** From behind, for the near side of a tactical board. */
  from?: 'front' | 'rear'
  /** Cyberpunk: rig parts already broken. */
  broken?: readonly RigPart[]
  /** For a single picture: draw only the actions named, without the idle a stage needs. */
  still?: boolean
  /** Any person as a person: no Uma ears or tail (a townswoman, a guest). */
  people?: People
}
/** The peoples a townswoman may be of. */
export const PEOPLES = ['uma', 'human', 'elf', 'devil', 'angel', 'orc', 'fox', 'wolf', 'cat', 'dragon', 'dryad', 'siren', 'rabbit', 'harpy'] as const
export type People = (typeof PEOPLES)[number]
const KIN: Readonly<Record<People, Omit<Traits, 'hair'> & { skin?: string }>> = {
  uma: { ears: 'uma', tail: 'uma' }, human: { ears: 'none', tail: 'none' }, elf: { ears: 'long', tail: 'none' }, devil: { ears: 'long', tail: 'spade', horns: 'small' }, angel: { ears: 'none', tail: 'none', halo: true },
  orc: { ears: 'long', tail: 'none', horns: 'small', skin: '#93b173' }, fox: { ears: 'fox', tail: 'fox' }, wolf: { ears: 'wolf', tail: 'wolf' }, cat: { ears: 'cat', tail: 'cat' }, dragon: { ears: 'none', tail: 'lizard', horns: 'dragon' }, dryad: { ears: 'long', tail: 'none', horns: 'antler', skin: '#dbe6bd' }, siren: { ears: 'fin', tail: 'fin' }, rabbit: { ears: 'uma', tail: 'none' }, harpy: { ears: 'none', tail: 'none', wings: 'fairy' },
}

const actionsOf = (r: SpriteRequest, fallback: readonly string[]): readonly string[] => !r.actions ? fallback : typeof r.actions === 'string' ? ACTION_GROUPS[r.actions] : r.still ? r.actions : ['idle', ...r.actions.filter((n) => n !== 'idle')]

export function heroineTraits(subject: string, theme: Theme | undefined, people: SpriteRequest['people'] = 'uma'): { traits: Traits; colours: Colours } {
  const p = personOf(subject, theme)
  const { skin, ...kin } = KIN[people]
  return { traits: { hair: p.hair, ...kin }, colours: { theme: p.theme, accent: p.accent, hair: p.hairColour, ...(skin ? { skin } : {}) } }
}

/** A Heroine or anyone else on the party's side of the stage. */
export function castSet(r: SpriteRequest): BuiltSet {
  const asked: Look = isLook(r.look) ? lookOf(r.look) : r.actions === 'field' || r.actions === 'townsfolk' ? 'spring' : 'combat', look = isFriend(r.subject) ? friendLook(asked) : asked, { outfit, wings } = dress(r.game, look), who = heroineTraits(r.subject, r.theme, r.people)
  const weapon = r.weapon, damaged: Outfit = r.broken?.length ? { ...outfit, broken: r.broken } : outfit
  const colours: Colours = look === 'wedding' ? { ...who.colours, cloth: '#f1ebe4', accent: who.colours.theme } : who.colours
  return buildSet({
    id: 910_000_000 + hash(`${r.game}/${r.subject}/${look}`) % 9_000_000, game: r.game, subject: figure({ traits: { ...who.traits, ...(wings ? { wings } : {}) }, outfit: damaged, ...(weapon ? { weapon } : {}), ...(r.shield ? { shield: r.shield } : {}) }), colours, actions: ACTIONS,
    names: actionsOf(r, ACTION_GROUPS.all), alias: ALIASES(weapon ?? 'sword'), faces: r.faces ?? 'left', from: r.from ?? 'front', ...(weapon || r.shield ? { cell: 384 } : {}), profile: 'stand-in',
  } satisfies SetRequest)
}

/** A foe: one of the 90, or a game's rank and file. Her weapon is drawn in her hand. */
export function foeSet(r: SpriteRequest): BuiltSet {
  const look = foeLook(r.game, r.subject), style = look.kind === 'creature' ? (look.spec.plan === 'floater' ? 'staff' : (look.spec.plan === 'crawler' && look.spec.variant === 2) || (look.spec.plan === 'hulk' && look.spec.make === 'machine') ? 'gun' : 'sword') : r.weapon ?? look.weapon
  // Only her own wind-up: the other three would never play.
  const names = actionsOf(r, FOE_ACTIONS.filter((n) => !n.startsWith('windup') || n === `windup-${ATTACK[style]}`)), common = { id: 920_000_000 + hash(`${r.game}/${r.subject}`) % 9_000_000, game: r.game, actions: ACTIONS, names, faces: r.faces ?? 'right', from: r.from ?? 'front', cell: look.size > 1.3 ? 512 : 384, size: look.size, colours: look.colours, profile: 'foe-stand-in' } as const
  if (look.kind === 'creature') return buildSet({ ...common, subject: creature(look.spec), alias: ALIASES(style) })
  const weapon = style
  return buildSet({ ...common, subject: figure({ ...look.spec, weapon, ...(r.shield ? { shield: r.shield } : {}) }), alias: ALIASES(weapon) })
}

/** A page as a canvas, for a texture or `drawImage`. Browser only. */
export function pageCanvas(page: { width: number; height: number; data: Uint8ClampedArray<ArrayBuffer> }): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = page.width; canvas.height = page.height
  canvas.getContext('2d')!.putImageData(new ImageData(page.data, page.width, page.height), 0, 0)
  return canvas
}
/** What uma-stage's `loadSpriteSet` gives for a real set, made here: pass it to `new SpriteActor({ set, pages })`. Browser only. */
export function loadStandInSet(kind: 'cast' | 'foe', request: SpriteRequest): { set: BuiltSet['set']; pages: HTMLCanvasElement[]; bytes: Record<string, number> } {
  const { set, pages } = kind === 'foe' ? foeSet(request) : castSet(request)
  return { set, pages: pages.map(pageCanvas), bytes: {} }
}
