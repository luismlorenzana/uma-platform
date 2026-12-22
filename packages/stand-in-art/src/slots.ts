// Every kind of picture the three games ask for, as data: its frame, where to look in it, what it varies by, and who draws the
// real one. Read from the games' code on 21 December 2026 (uma-farm f80f8ca, uma-quest e61139b, uma-cyberpunk cf138de) and
// the engine's contracts, version 1. The art queue is this list, minus the pictures that exist.
import { FOE_SLOTS, RANK_AND_FILE } from './foes.js'
import { isFriend, suitsFriend } from './friends.js'
import { LOOKS, MOODS, type ArtKind, type ArtSlot, type Game, type Look } from './ids.js'

export type Artist = 'character' | 'code'
export interface SlotKind {
  readonly kind: ArtKind
  readonly label: string
  /** The frame a layout keeps, in design pixels. */
  readonly frame: { readonly width: number; readonly height: number }
  /** Where a crop should stay, 0 to 1 across and down. */
  readonly focus: readonly [number, number]
  readonly framing: string
  /** What the real pictures are today, by game. */
  readonly real: Readonly<Record<Game, string>>
  /** Character art is drawn in uma-art-authoring; everything else in code, here (P126, P147). */
  readonly artist: Artist
  readonly transparent: boolean
}
export const SLOT_KINDS: readonly SlotKind[] = [
  { kind: 'portrait', label: 'Portrait', frame: { width: 525, height: 700 }, focus: [0.5, 0.27], framing: 'Head to thigh. Dialogue, her page, the wardrobe', artist: 'character', transparent: false,
    real: { farm: '525 × 700 base with a 224 square face at (150, 188); base art plates shown whole', quest: 'Any size, shown whole; the face is the square 8% down, 1/2.7 of the short side', cyberpunk: '1024 × 1536 full body; a square box shows the top 43%' } },
  { kind: 'expression', label: 'Face', frame: { width: 192, height: 192 }, focus: [0.5, 0.52], framing: 'Her face, square. Lists, logs, battle bars, chat', artist: 'character', transparent: false,
    real: { farm: '224 square, or a full frame the size of neutral; profile thumbnails 192 square', quest: 'The same width and height as neutral, or neutral shows', cyberpunk: 'The same size as neutral, or a face crop inside it' } },
  { kind: 'splash', label: 'Splash', frame: { width: 1672, height: 941 }, focus: [0.62, 0.42], framing: 'A full-screen moment: a date, a festival, a wedding, a finisher', artist: 'character', transparent: false,
    real: { farm: '16:9, shown whole; thumbnails 320 × 180', quest: 'Any size, cropped to a wide strip', cyberpunk: '1844 × 853 in the campaign; exact declared size for dates' } },
  { kind: 'place', label: 'Place', frame: { width: 1672, height: 941 }, focus: [0.5, 0.52], framing: 'Behind a scene, a card or a battle; people stand in the lower third', artist: 'code', transparent: false,
    real: { farm: '1600 wide with an 896 copy, cropped at 50% 48%', quest: 'Any size, cropped', cyberpunk: 'Any size, cropped, at 70% strength' } },
  { kind: 'map', label: 'Map', frame: { width: 1672, height: 941 }, focus: [0.5, 0.5], framing: 'Shown whole. Pins go between 10% and 90% across and 14% and 86% down', artist: 'code', transparent: false,
    real: { farm: 'Its own ratio, up to 8192 (1846 × 852 today); 1 to 32 anchors', quest: 'Its own ratio; 2:1 when undeclared', cyberpunk: 'Its own ratio; deck and district maps' } },
  { kind: 'sprite', label: 'Walking sprite', frame: { width: 256, height: 256 }, focus: [0.5, 0.52], framing: 'One frame of a sheet: four facings, standing and walking. Foot at (128, 240)', artist: 'character', transparent: true,
    real: { farm: '64 × 88 cells, four facings', quest: 'A uma-data sprite set, 256 cell', cyberpunk: 'An atlas with declared cell and foot; standing and walking' } },
  { kind: 'battle', label: 'Battle figure', frame: { width: 512, height: 768 }, focus: [0.5, 0.4], framing: 'One pose of a party member, facing image-left. On the stage, use the animated set', artist: 'character', transparent: true,
    real: { farm: 'Her season look, then the combat look, then the awakened one', quest: 'Key poses: ready, down, victory', cyberpunk: '512 square cells, four quarter views, seven required clips' } },
  { kind: 'foe', label: 'Foe', frame: { width: 512, height: 768 }, focus: [0.5, 0.4], framing: 'One pose of a foe, facing image-right. On the stage, use the animated set', artist: 'character', transparent: true,
    real: { farm: 'None today', quest: 'None in canon releases; key poses planned at 512 × 768 to 768 square', cyberpunk: 'None in canon battles' } },
  { kind: 'icon', label: 'Icon', frame: { width: 96, height: 96 }, focus: [0.5, 0.5], framing: 'A thing, a word or a rule, shown from 18 to 64 px', artist: 'code', transparent: true,
    real: { farm: '32 px pixel art from uma-art for 284 goods; none for elements, styles, gear', quest: 'None in the current edition', cyberpunk: '64 px from uma-art for cabin items; none for parts, statuses, roles' } },
  { kind: 'fx', label: 'Effect', frame: { width: 256, height: 256 }, focus: [0.5, 0.5], framing: 'Eight frames in a strip, played once over a target', artist: 'code', transparent: true,
    real: { farm: 'None today', quest: 'None today', cyberpunk: 'A ring and a box' } },
]
export const slotKind = (kind: ArtKind): SlotKind => SLOT_KINDS.find((s) => s.kind === kind)!

/** Which outfit slots a game fills. */
export const WARDROBE: Readonly<Record<Game, readonly Look[]>> = {
  farm: LOOKS.filter((l) => l !== 'pilot'), quest: LOOKS.filter((l) => l !== 'pilot' && l !== 'wedding'), cyberpunk: LOOKS.filter((l) => l !== 'wedding'),
}
/** The states a battler is drawn in. */
export const POSES = ['idle', 'attack', 'cast', 'guard', 'hit', 'broken', 'kneel', 'down', 'win', 'limit', 'weary'] as const
/** The moments a splash is asked for, by the names scenes use. */
export const MOMENTS = ['met', 'gathering', 'date-1', 'date-2', 'date-3', 'date-4', 'date-5', 'date-6', 'date-7', 'date-8', 'date-1/night', 'date-1/morning', 'date-1/not-tonight', 'season-1', 'season-2', 'season-3', 'season-4', 'birthday', 'festival', 'confession', 'true-love', 'ending', 'strike', 'awakened', 'lost'] as const
export const HOURS: Readonly<Record<Game, readonly string[]>> = { farm: ['morning', 'day', 'evening', 'night', 'hollow'], quest: ['dawnbell', 'highbell', 'dusk', 'starbell', 'veil'], cyberpunk: ['morning', 'duty', 'free', 'night', 'occupied'] }
/** The places each game's code or canon names, by id. */
export const PLACES: Readonly<Record<Game, readonly string[]>> = {
  farm: ['lantern-house', 'plaza', 'market', 'cafe', 'station-street', 'seagate-ferry-hall', 'east-jetty-station', 'observatory', 'forge', 'beach', 'pier', 'library', 'council-office', 'club', 'park', 'farm', 'rooftop', 'restaurant', 'chapel', 'home', 'kitchen', 'hollow-well', 'silverbank', 'harbourlight', 'amberdune', 'whitepeak-snow', 'fernbrook-garden'],
  quest: ['hub', 'mill-green', 'alder-inn', 'lower-ford', 'high-watch', 'willow-outpost', 'west-lock', 'quarry-green', 'stone-inn', 'bath-house', 'academy', 'throne-hall', 'ball', 'castle', 'gate', 'road', 'forest', 'marsh', 'ruins', 'coast', 'volcano', 'desert', 'snowfield', 'mine', 'camp', 'market', 'arena'],
  cyberpunk: ['bridge', 'quarters', 'private-cabin', 'galley', 'lounge', 'observation', 'corridor', 'briefing', 'engineering', 'workshop', 'infirmary', 'hangar', 'cargo', 'reactor', 'comms', 'garden', 'simpod', 'street', 'market', 'rooftop', 'station', 'orbit', 'colony', 'capital', 'checkpoint', 'beach', 'club'],
}
export const MAPS: Readonly<Record<Game, readonly string[]>> = {
  farm: ['city', 'quarter', 'silverbank-city', 'lantern-house', 'hollow'], quest: ['world', 'kingdom', 'district', 'capital-city', 'dungeon'], cyberpunk: ['arclight-system', 'sector', 'capital-city', 'ship-deck', 'station', 'hollow-dungeon'],
}
const ELEMENTS = ['flame', 'frost', 'radiance', 'shade', 'storm', 'tide', 'gale', 'thorn', 'steel', 'dream']
export const ICONS: Readonly<Record<Game, readonly string[]>> = {
  farm: [...ELEMENTS, 'blade', 'spell', 'shot', 'focus', 'dazzled', 'kindle', 'full-bloom', 'spark', 'lantern', 'gold', 'ticket', 'ore', 'iron', 'greens', 'ration', 'charm', 'seed-turnip', 'strawberry', 'mushrooms', 'fish', 'eggs-milk', 'woods', 'crystals', 'dish-soup', 'strawberry-jam', 'tool/watering-can', 'tool/hoe', 'heirloom/necklace', 'ring', 'calendar', 'journal', 'map', 'gift', 'letter'],
  quest: ['blade', 'bow', 'rite', 'greatsword', 'axe', 'lance', 'katana', 'tome-fire', 'tome-ice', 'tome-lightning', 'tome-light', 'tome-dark', 'burn', 'shock', 'hex', 'brave', 'aegis', 'slow', 'mark', 'weaken', 'armor-break', 'focus', 'vow', 'shield', 'sweep', 'mend', 'tonic', 'party-meal', 'revive', 'helm', 'cuirass', 'greaves', 'gauntlets', 'boots', 'circlet', 'robe', 'talisman', 'crown', 'castle', 'gold'],
  cyberpunk: ['vanguard', 'striker', 'gunner', 'netrunner', 'medic', 'pistol', 'rifle', 'cannon', 'missiles', 'greatblade', 'knuckles', 'core-frame', 'arm-guard', 'legs-runner', 'visor-aim', 'back-thruster', 'back-deck', 'back-med', 'stunned', 'reloading', 'pinned', 'suppressed', 'patched', 'cover', 'charge', 'counter', 'crossfire', 'morale', 'repair', 'patch', 'smoke', 'cell', 'credits', 'chip', 'gift-tape', 'keepsake-photo', 'ship', 'planet'],
}
export const EFFECTS: Readonly<Record<Game, readonly string[]>> = {
  farm: ['slash', 'shot', 'cast', ...ELEMENTS.map((e) => `burst-${e}`), 'dazzle', 'kindle', 'heal', 'shield', 'heart', 'down'], quest: ['slash', 'pierce', 'shot', 'burst-fire', 'burst-ice', 'burst-lightning', 'burst-light', 'burst-dark', 'break', 'heal', 'shield', 'buff', 'debuff', 'heart', 'down'], cyberpunk: ['slash', 'pierce', 'shot', 'impact', 'burst-thermal', 'burst-shock', 'rig-break', 'smoke', 'barrier', 'mend', 'buff', 'debuff', 'heart', 'down'],
}

export interface Need { readonly slot: ArtSlot; readonly artist: Artist; readonly frame: { readonly width: number; readonly height: number } }
export interface Roster { readonly heroines: readonly string[]; readonly places?: readonly string[]; readonly maps?: readonly string[]; readonly foes?: readonly string[]; readonly icons?: readonly string[]; /** Additional character portrayals with restricted relationship artwork: no picture of one is ever asked for. */ readonly friendsOnly?: readonly string[] }
/** Every picture a game needs for a roster, in the order it matters: faces first, then her looks, the foes, the moments. */
export function* needs(game: Game, roster: Roster): Generator<Need> {
  const of = (slot: ArtSlot): Need => { const k = slotKind(slot.kind); return { slot, artist: k.artist, frame: k.frame } }, moods = MOODS, looks = WARDROBE[game], friends = new Set(roster.friendsOnly ?? []), asked = (slot: ArtSlot): boolean => !(isFriend(slot.subject) || friends.has(slot.subject)) || suitsFriend(slot)
  for (const subject of roster.heroines) { yield of({ kind: 'portrait', subject, look: 'spring' }); for (const mood of moods) { const slot: ArtSlot = { kind: 'expression', subject, look: 'spring', mood }; if (asked(slot)) yield of(slot) } }
  for (const subject of roster.foes ?? [...FOE_SLOTS, ...RANK_AND_FILE[game]]) for (const look of POSES) yield of({ kind: 'foe', subject, look })
  for (const subject of roster.heroines) { for (const look of POSES) yield of({ kind: 'battle', subject, look }); yield of({ kind: 'sprite', subject, look: 'spring' }); for (const look of looks) { const slot: ArtSlot = { kind: 'portrait', subject, look }; if (look !== 'spring' && asked(slot)) yield of(slot) } }
  for (const subject of roster.places ?? PLACES[game]) for (const look of HOURS[game]) yield of({ kind: 'place', subject, look })
  for (const subject of roster.maps ?? MAPS[game]) yield of({ kind: 'map', subject })
  for (const subject of roster.heroines) for (const look of MOMENTS) { const slot: ArtSlot = { kind: 'splash', subject, look }; if (asked(slot)) yield of(slot) }
  for (const subject of roster.icons ?? ICONS[game]) yield of({ kind: 'icon', subject })
  for (const subject of EFFECTS[game]) yield of({ kind: 'fx', subject })
}
