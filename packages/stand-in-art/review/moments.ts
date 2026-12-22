// Every sound by the moment it's for, in plain words, for the page to listen to. Names on one line are one sound: the test
// checks that, and that no sound is missing.
import type { Game } from '../src/ids.js'

/** The names a game calls it by, and what it is. A name is `place/rain`, `ui/next`, or an effect's own. */
export type Moment = readonly [names: string, what: string]
export type Group = readonly [title: string, moments: readonly Moment[]]
/** What each layer of the fight music says, in the order they join. */
export const LAYERS: Readonly<Record<Game, readonly (readonly [layer: string, name: string, when: string])[]>> = {
  farm: [['drums', 'Drums and bass', 'From the start'], ['chords', 'Chords', 'The second link in a chain'], ['tune', 'The tune', 'The third link'], ['voice', 'A voice', 'The fourth link']],
  quest: [['drums', 'Drums and bass', 'From the start'], ['strings', 'Strings', 'After the first Break'], ['tune', 'The tune', 'As the fight turns'], ['all', 'Everything', 'While a foe’s Broken']],
  cyberpunk: [['calm', 'Calm', 'From the start'], ['trouble', 'Trouble', 'Someone’s in trouble'], ['attack', 'The big attack', 'While one is counting down']],
}
const MUSIC: Readonly<Record<Game, readonly Moment[]>> = {
  farm: [['title menu', 'The title and the menu'], ['street tavern', 'Walking the faded streets'], ['boss', 'A boss, one layer a mask'], ['win won', 'You win'], ['lost lose', 'You lose'], ['lamp', 'Resting at a lamp'], ['bloom', 'Her first Bloom'], ['day kitchen seaside council', 'A day in the city'], ['evening tender night dialogue theatre cinema waltz', 'An evening with her'], ['hush', 'It goes quiet, just the two of you'], ['festival fair band', 'A festival'], ['hollow dungeon', 'Down in the Hollow'], ['road run', 'On the road']],
  quest: [['title menu', 'The title and the menu'], ['street tavern', 'A town with something going on'], ['road run', 'On the road; a layer joins when foes are near'], ['boss', 'A boss'], ['dungeon dimmed', 'A dungeon, and the Dimmed'], ['siege', 'A siege'], ['crowning', 'A crowning'], ['won win', 'You win: a tavern going up'], ['lost lose', 'You lose: the same tune on a kazoo'], ['day kitchen seaside council', 'A day in town'], ['evening tender night dialogue theatre cinema waltz', 'An evening with her'], ['hush', 'It goes quiet, just the two of you'], ['festival fair band', 'A festival']],
  cyberpunk: [['title menu', 'The title and the menu'], ['street day tavern kitchen seaside council', 'A day on the ship or in port'], ['boss', 'A boss'], ['won win', 'You win'], ['lost lose', 'You lose'], ['bridge', 'On the bridge'], ['deck evening tender night dialogue theatre cinema waltz', 'An evening on deck with her'], ['hush', 'It goes quiet, just the two of you'], ['festival fair band', 'A festival'], ['dungeon', 'Somewhere dark'], ['road run', 'On the move']],
}
export const musicOf = (game: Game): readonly Moment[] => [['fight battle chase duel brawl', 'The fight'], ...MUSIC[game]]

const her: readonly Moment[] = [['visit.open', 'You go to see her'], ['visit.lands', 'It lands: she loved that'], ['visit.fine', 'It went fine'], ['light.1', 'Her first light comes on'], ['light.2', 'Her second'], ['light.3', 'Her third'], ['light.4', 'Her fourth'], ['light.out', 'A light goes out'], ['gift', 'A gift'], ['bond.grows', 'Two women get closer'], ['tier tier-up', 'You two become more'], ['door.close', 'The door closes on the night'], ['bloom', 'She Blooms'], ['colour.drain', 'The colour goes out of things']]
const day: readonly Moment[] = [['day.turn', 'A new day'], ['morning', 'Morning'], ['plan.pin', 'A plan is made'], ['message', 'A message from her'], ['supper.sit', 'Supper together'], ['festival.dusk', 'Dusk on a festival day']]
const play: readonly Moment[] = [['play.table play.dance', 'A table game, or a dance'], ['play.walk', 'A walk'], ['play.contest', 'A contest'], ['play.quiet', 'Something quiet'], ['play.hands', 'Making something'], ['play.night-out', 'A night out']]
const menus: readonly Moment[] = [['ui/next ui/move', 'Next, or move'], ['ui/choose', 'Choose'], ['ui/back ui/no', 'Back, or not now'], ['ui/earned', 'You earned something'], ['ui/menu', 'The menu opens']]
const places: readonly Moment[] = [['place/rain', 'Rain'], ['place/sea', 'The sea'], ['place/wind', 'Wind'], ['place/night', 'Night'], ['place/day', 'Day'], ['place/street', 'A street'], ['place/market', 'A market'], ['place/cafe place/mess', 'A café, or the mess'], ['place/fire', 'A fire'], ['place/roof', 'A roof'], ['place/cave', 'A cave'], ['place/hollow', 'The Hollow'], ['place/bath', 'A bath'], ['place/ship', 'A ship'], ['place/lift', 'A lift'], ['place/ramp', 'A ramp'], ['place/tank', 'A tank'], ['place/channel', 'An open channel']]
/** What the stand-in story's scenes ask for, in any game. A game that has one of these in its own groups leaves it out here. */
const scenes: readonly Moment[] = [['tram-bell', 'The tram’s bell'], ['war.horn', 'A war horn'], ['crown.ring', 'A small, clear bell'], ['radio.open', 'A channel opens'], ['radio.close', 'A channel closes'], ['lamp.on', 'A lamp comes on'], ['band.off', 'The band stops'], ['drum.loose', 'A drum gets away'], ['crash', 'A crash'], ['fall', 'Something falls'], ['clamp', 'A clamp shuts'], ['hit', 'A hit'], ['hit-heavy', 'A heavy hit']]

const FARM: readonly Group[] = [
  ['Her turn', [['turn.hers', 'Her turn starts'], ['turn.pick', 'Pick a button'], ['turn.confirm', 'Go'], ['turn.no', 'Not now']]],
  ['Hitting', [['hit.blade', 'A blade'], ['hit.shot', 'A shot'], ['hit.spell', 'A spell'], ['hit.weak', 'Right on her weakness'], ['hit.dull guard.hit', 'A thud: the wrong colour, or a hit taken on guard']]],
  ['The ten elements', [['cast.flame', 'Flame'], ['cast.frost', 'Frost'], ['cast.radiance', 'Radiance'], ['cast.shade', 'Shade'], ['cast.storm', 'Storm'], ['cast.tide', 'Tide'], ['cast.gale', 'Gale'], ['cast.thorn', 'Thorn'], ['cast.steel', 'Steel'], ['cast.dream', 'Dream']]],
  ['A chain, one note higher each time', [['dazzle.1', 'First link'], ['dazzle.2', 'Second'], ['dazzle.3', 'Third'], ['dazzle.4', 'Fourth'], ['dazzle.5', 'Fifth: the tune resolves'], ['kindle', 'A match struck'], ['pass', 'The light passes from hand to hand']]],
  ['The foe', [['foe.windup', 'She winds up'], ['foe.blow', 'Her blow lands'], ['foe.small foe.shy', 'A small one moves, or is shy'], ['foe.big', 'A big one moves'], ['foe.shut', 'She shuts you out: Wary'], ['foe.proud', 'Proud'], ['foe.cross foe.wistful', 'Cross, or wistful'], ['foe.home', 'It goes home to someone']]],
  ['How she’s doing', [['guard.up', 'She braces'], ['hurt hurt.dazzled', 'She’s hit, or knocked down'], ['guttered', 'Her colour goes out'], ['heal', 'Healed'], ['lift', 'Stronger'], ['drop trouble', 'Weaker, or something sticks'], ['opening', 'Something gives'], ['colour.full', 'Her ring closes'], ['colour.go', 'Her skill, in full colour']]],
  ['The big moments', [['bloom.ready', 'They’re all down: one held note'], ['bloom.full', 'Full Bloom'], ['bloom.duo', 'Two of them together'], ['mask.crack', 'A mask cracks'], ['offer', 'An offer'], ['offer.taken', 'A deal'], ['offer.refused', 'She laughs it off'], ['freed', 'The pact breaks'], ['won', 'The fight’s won'], ['lost', 'The fight’s lost'], ['again', 'Try again'], ['keepsake petal rank', 'Something new for her or the lantern']]],
  ['The lantern', [['city.fades', 'The city fades'], ['city.returns', 'The city comes back'], ['lantern.raise', 'Raise it'], ['lantern.lower', 'Lower it'], ['lantern.flash', 'Flash'], ['lantern.hit', 'It’s hit'], ['lantern.low', 'It’s nearly out'], ['lantern.out', 'It goes out'], ['lantern.shine', 'A pane clicks in and rings'], ['lantern.rekindle', 'It catches again'], ['lantern.draw-in', 'Half shut']]],
  ['In the streets', [['map.step', 'Footsteps'], ['map.noticed map.caught-you', 'Noticed, or caught out'], ['map.caught-them', 'You catch them out'], ['map.find map.glass', 'A lost thing, or a pane'], ['map.door', 'A way through'], ['map.lamp', 'A lamp lights'], ['map.home', 'Back up the well']]],
]
const QUEST: readonly Group[] = [
  ['Her turn', [['turn.hers', 'Her turn starts'], ['turn.pick', 'Pick a button'], ['turn.confirm', 'Go'], ['turn.no', 'Not now']]],
  ['Focus, one note higher each time', [['focus.gain', 'A pip fills'], ['focus.1', 'One'], ['focus.2', 'Two'], ['focus.3', 'Three: it hums until she acts']]],
  ['Hitting', [['hit.sword', 'Sword'], ['hit.axe', 'Axe'], ['hit.lance', 'Lance'], ['hit.bow', 'Bow'], ['hit.fist', 'Fist'], ['hit.weak', 'Right on her weakness'], ['hit.dull guard.hit', 'A thud: the wrong arm, or a hit taken on guard']]],
  ['The five arts', [['cast.fire', 'Fire'], ['cast.ice', 'Ice'], ['cast.lightning', 'Lightning'], ['cast.light', 'Light'], ['cast.dark', 'Dark']]],
  ['The Break', [['shield.chip', 'A point comes off her shield'], ['break', 'Break'], ['foe.back guard.up', 'She’s up and her shield’s back, or yours goes up']]],
  ['The foe', [['foe.windup', 'She winds up'], ['foe.blow', 'Her blow lands'], ['foe.flirt', 'She flirts'], ['dare', 'A dare: a slap on the table'], ['offer', 'An offer'], ['offer.taken', 'A deal'], ['offer.refused', 'She laughs it off'], ['clause', 'A clause is stamped'], ['clause.struck', 'A clause is struck out']]],
  ['How she’s doing', [['hurt', 'She’s hit'], ['kneel', 'She’s down on one knee'], ['stand', 'She’s up again'], ['heal', 'Healed'], ['buff', 'Stronger'], ['debuff', 'Weaker'], ['status.flustered', 'Flustered'], ['status.buckle status.splash', 'A buckle, or a splash']]],
  ['The big moments', [['flourish.ready', 'Her ring closes'], ['flourish.go', 'Her moment'], ['crown.ring', 'The crown’s bell'], ['crown.strike', 'That bell, enormous'], ['crowned', 'Crowned'], ['won', 'The fight’s won'], ['lost', 'The fight’s lost'], ['again', 'Try again']]],
  ['On the road', [['step.stone', 'Steps on stone'], ['step.grass', 'Steps on grass'], ['step.wood', 'Steps on wood'], ['foe.sees-you', 'A foe sees you'], ['you.surprise-her', 'You surprise her']]],
]
const CYBERPUNK: readonly Group[] = [
  ['Your turn', [['turn.yours', 'Your turn starts'], ['tile.pick', 'Pick a tile'], ['turn.confirm', 'Go'], ['rewind', 'Take it back']]],
  ['Moving', [['step.light', 'A light rig steps'], ['step.heavy climb land push fall', 'A heavy step, a climb, a landing, a push or a fall']]],
  ['Charge, one note higher each time', [['charge.1', 'One'], ['charge.2', 'Two'], ['charge.3', 'Three'], ['charge.spill', 'All of it lost']]],
  ['Weapons', [['shot.rifle', 'Rifle'], ['shot.burst', 'Machine gun'], ['shot.scatter', 'Scatter gun'], ['swing.blade', 'Blade'], ['swing.maul', 'Maul'], ['flame', 'Flame'], ['launch', 'Launcher']]],
  ['Hitting', [['hit.arm', 'An arm'], ['hit.legs', 'The legs'], ['hit.core', 'The core'], ['hit.dull cover', 'A thud: a shield, a plate or cover'], ['break.arm', 'An arm breaks'], ['break.legs', 'The legs break'], ['kneel', 'She’s down on one knee'], ['stand', 'Power comes back']]],
  ['Answers', [['join', 'A crewmate joins in'], ['counter', 'She hits back'], ['resonance', 'Two of them together'], ['signature', 'Her signature']]],
  ['The big attack', [['foe.windup', 'It winds up'], ['foe.blow', 'It lands'], ['foe.cancel', 'You stop it']]],
  ['The ground', [['fire.catch', 'Fire catches'], ['water.burst', 'Water bursts'], ['live.arc', 'A live arc'], ['airlock', 'The airlock']]],
  ['Tech and the channel', [['radio.open', 'A channel opens'], ['order jam takeover collar.open', 'An order, a jam, a takeover, or a Collar opened'], ['lock door', 'A lock, or a door'], ['call.open', 'A call opens'], ['call.close', 'A call ends']]],
  ['The bridge', [['ship.fire', 'The ship fires'], ['ship.shield', 'Shields'], ['ship.break', 'Something breaks'], ['ship.alongside', 'Alongside']]],
  ['After', [['won', 'The fight’s won'], ['lost', 'The fight’s lost'], ['again', 'Try again'], ['salvage', 'Salvage'], ['part.fit', 'A part fits']]],
]
export const GROUPS: Readonly<Record<Game, readonly Group[]>> = (() => {
  const whole = (own: readonly Group[]): readonly Group[] => {
    const had = new Set(own.flatMap(([, moments]) => moments.flatMap(([names]) => names.split(' '))))
    return [...own, ['You and her', her], ['The day', day], ['Things to do together', play], ['In a scene', scenes.filter(([name]) => !had.has(name))], ['Menus', menus], ['Places: these loop, under everything', places]]
  }
  return { farm: whole(FARM), quest: whole(QUEST), cyberpunk: whole(CYBERPUNK) }
})()
/** A name as the slot a game asks for. */
export const slotOf = (name: string): string => (name.includes('/') ? name : `effect/${name}`)
