import { buildPack, memoryFiles, type ReadFile } from './content.js'
import type { Game } from './ids.js'
import type { PackRef, Piece } from './pack.js'
import type { Person, Place, Scene } from './scene.js'

/**
 * A small invented pack, so `/next` plays before any stand-in is published. Every name and line here is made up for this
 * file. It never ships beside a real pack: the first published stand-in replaces it.
 */
interface Sample { her: Person; friend: Person; places: Record<string, Place>; home: string; met: Scene; friend1: Scene }

const farm: Sample = {
  her: { name: 'Wren Halloway', short: 'Wren', work: 'the tram depot', home: 'sample-depot', colour: '#e7a34a' },
  friend: { name: 'Mrs Pell', work: 'the late café', colour: '#8fb58a' },
  places: { 'sample-depot': { name: 'The tram depot' }, 'sample-bridge': { name: 'Mill Bridge' } },
  home: 'sample-depot',
  met: {
    title: 'Last tram', place: 'sample-bridge', time: 'night', cast: ['sample-heroine', 'sample-friend'], steps: [
      { narrate: 'The last tram has stopped halfway across Mill Bridge, with every light on and nobody driving it.' },
      { say: 'her', line: 'Don’t get on. Well, do, but not on the left. The left side’s sulking.', mood: 'thinking' },
      { narrate: 'She’s lying underneath it with a torch in her teeth. Most of what you can see is boots.' },
      { move: 'sample-friend', to: 'right' },
      { say: 'sample-friend', line: 'That’s the new mayor you’re talking to, love. {They|have|has} got a face like a council meeting.', mood: 'happy' },
      { say: 'her', line: 'Is it? Hello. I’m Wren. I’d shake your hand, but you’d never get it back.', mood: 'laughing' },
      { choice: 'help', options: [
        { id: 'hold', label: 'Hold the lantern for her.', tone: 'warm', then: [
          { narrate: 'You crouch and bring the lantern in close. The flame leans toward her, the way it does lately.' },
          { say: 'her', line: 'Oh, that’s better. You can stay. Down a bit. Not you, the light.', mood: 'happy' },
          { say: 'her', line: 'Nobody’s ever held it where I needed it on the first go. That’s not flirting. It’s a compliment to your wrist.', mood: 'shy' }] },
        { id: 'ask', label: 'Ask what’s wrong with the left side.', tone: 'wry', then: [
          { say: 'her', line: 'It’s forty years old and it’s been asked to turn left every night of its life. Wouldn’t you?', mood: 'pouting' },
          { say: 'sample-friend', line: 'She talks to it. It’s the ones who talk back you want to worry about.', mood: 'happy' }] }] },
      { sound: 'effect/tram-bell' },
      { narrate: 'Something catches. The bell rings twice, all by itself, and the whole bridge lights up gold.' },
      { say: 'her', line: 'There! Did you see that? You saw that. I’ve got a witness, and {they|are|is} the mayor.', mood: 'laughing' },
      { move: 'sample-friend', to: 'away' },
      { when: 'help', is: 'hold', then: [{ say: 'her', line: 'Come by the depot, {name}. Bring the lantern. I’ve got a whole shed that sulks.', mood: 'tender' }],
        else: [{ say: 'her', line: 'Come by the depot, {name}. You ask good questions, and I’ve got a whole shed that needs asking.', mood: 'tender' }] },
      { earn: 'tier/met' }],
  },
  friend1: {
    title: 'A shed that sulks', place: 'sample-depot', cast: ['sample-heroine'], steps: [
      { narrate: 'Eleven trams stand in the dark in a row. Each one has a name chalked on the front, and one of them is crossed out.' },
      { say: 'her', line: 'We don’t talk about Gerald.', mood: 'sad' },
      { choice: 'gerald', options: [
        { id: 'silence', label: 'Give Gerald a minute’s silence.', then: [{ say: 'her', line: 'You’re doing it properly. Hat off and everything. You haven’t even got a hat.', mood: 'laughing' }] },
        { id: 'what', label: 'What did Gerald do?', then: [{ say: 'her', line: 'Rolled into the fish market. Very slowly. We all had time to watch.', mood: 'flustered' }] }] },
      { when: 'heroine/sample-heroine/met#help', is: 'hold', then: [{ say: 'her', line: 'You brought the lantern. I didn’t think you’d remember.', mood: 'shy' }] },
      { say: 'her', line: 'I eat my dinner on the roof of number six. There’s room for two up there, if neither of us is proud.', mood: 'tender' },
      { narrate: 'It’s cold, and the pie is terrible, and you stay until the lamps go out.' },
      { earn: 'tier/friend' }],
  },
}

const quest: Sample = {
  her: { name: 'Bryn Oakhollow', short: 'Bryn', work: 'the ferry', home: 'sample-ferry', colour: '#c9803f' },
  friend: { name: 'Old Hask', work: 'the toll gate', colour: '#7d9aa8' },
  places: { 'sample-ferry': { name: 'Oakhollow Ferry' }, 'sample-gate': { name: 'The Toll Gate' } },
  home: 'sample-ferry',
  met: {
    title: 'One coin, one goat', place: 'sample-gate', time: 'dusk', cast: ['sample-heroine', 'sample-friend'], steps: [
      { narrate: 'There’s a goat on the toll gate. Nobody knows how. The gate is nine feet high, and the goat looks as if it’s thinking of charging extra.' },
      { say: 'sample-friend', line: 'Nobody crosses till the goat comes down. That’s the law. I made it just now.', mood: 'angry' },
      { say: 'her', line: 'I can get her down! I’ve got a rope, a turnip and no fear of death.', mood: 'determined' },
      { narrate: 'She has ferry mud to the knee, one sleeve, and the biggest grin on the river.' },
      { choice: 'goat', options: [
        { id: 'boost', label: 'Give her a leg up.', tone: 'warm', then: [
          { narrate: 'She puts a boot in your hands, then the other on your shoulder, then, for a moment, a knee on the Empty Crown.' },
          { say: 'her', line: 'Sorry! Is that important?', mood: 'surprised' },
          { say: 'sample-friend', line: 'She’s kneeling on the realm.', mood: 'worried' }] },
        { id: 'turnip', label: 'Take the turnip. Bargain with the goat.', tone: 'wry', then: [
          { narrate: 'You hold up the turnip and make the goat a fair offer. The goat eats the offer, then the turnip, then the ribbon off your cloak.' },
          { say: 'her', line: 'You bowed to it. I’ve never seen anybody bow to a goat. Do it again.', mood: 'laughing' }] }] },
      { sound: 'effect/crash' },
      { narrate: 'The goat comes down. So does the gate. So does the other sleeve.' },
      { move: 'sample-friend', to: 'away' },
      { say: 'her', line: 'Well, it’s open now.', mood: 'happy' },
      { say: 'her', line: 'I’m Bryn. I’ve got the ferry, the goat apparently, and a spare seat by the fire. You coming, {name}?', mood: 'tender' },
      { when: 'goat', is: 'boost', then: [{ say: 'her', line: 'I’ll keep my knees to myself. Mostly.', mood: 'shy' }] },
      { earn: 'tier/met' }],
  },
  friend1: {
    title: 'The crossing', place: 'sample-ferry', cast: ['sample-heroine'], steps: [
      { narrate: 'The ferry is two planks, a rope and Bryn’s good opinion of it. The goat has the only seat.' },
      { say: 'her', line: 'She leaks a bit in the middle. So stand in the middle, and she’ll leak on you and not the flour.', mood: 'happy' },
      { choice: 'middle', options: [
        { id: 'stand', label: 'Stand in the leak, like a hero.', then: [{ say: 'her', line: 'Look at you. Soaked to the garters for a sack of flour. Songs have been written about less.', mood: 'laughing' }] },
        { id: 'row', label: 'Offer to pull the rope.', then: [{ say: 'her', line: 'Oh, you’re strong! No, you’re not. But you’re keen. Budge up, we’ll do it together.', mood: 'tender' }] }] },
      { when: 'heroine/sample-heroine/met#goat', is: 'turnip', then: [{ narrate: 'The goat gives you a nod. You have an understanding.' }] },
      { narrate: 'Halfway over, she stops talking. It takes you a moment to notice, because it’s never happened before.' },
      { say: 'her', line: 'Nobody’s crossed with me in seven years who wasn’t running from something. You’re just here.', mood: 'shy' },
      { earn: 'tier/friend' }],
  },
}

const cyberpunk: Sample = {
  her: { name: 'Sable Venn', short: 'Sable', work: 'the cargo deck', home: 'sample-deck', colour: '#35d0d8' },
  friend: { name: 'Dockmaster Ruiz', work: 'Berth 9', colour: '#d8567e' },
  places: { 'sample-deck': { name: 'Cargo deck' }, 'sample-berth': { name: 'Berth 9' } },
  home: 'sample-deck',
  met: {
    title: 'Berth 9', place: 'sample-berth', time: 'night', cast: ['sample-heroine', 'sample-friend'], steps: [
      { narrate: 'Berth 9. Two clamps down, one stuck. Forty people on the dock, eleven minutes of air, and one open channel. Yours.' },
      { say: 'her', line: 'Whoever’s listening. Clamp three’s dead. I’m going under.', mood: 'determined' },
      { say: 'sample-friend', line: 'You’re not crew.', mood: 'angry' },
      { say: 'her', line: 'You’re not helping.', mood: 'neutral' },
      { narrate: 'On the dock camera she already has the panel off. Her hands are burned across the knuckles. They don’t shake.' },
      { choice: 'order', options: [
        { id: 'go', label: '“Go. I’ll watch the board.”', tone: 'steady', then: [
          { say: 'her', line: 'Copy.', mood: 'determined' },
          { narrate: 'You read her the board. Nine minutes. She doesn’t ask who you are.' }] },
        { id: 'two', label: '“You’re not alone on this. What do you need?”', tone: 'warm', then: [
          { say: 'her', line: 'Quiet. And a count.', mood: 'surprised' },
          { narrate: 'You count for her. Nine. Eight and a half. Neither of you says what happens at zero.' }] }] },
      { sound: 'effect/clamp' },
      { narrate: 'The clamp drops. You hear it through her glove. Forty people start breathing like it’s free.' },
      { say: 'sample-friend', line: 'Nobody saw her do that. She isn’t registered to do that.', mood: 'worried' },
      { move: 'sample-friend', to: 'away' },
      { say: 'her', line: 'Sable Venn. I don’t have papers.', mood: 'neutral' },
      { when: 'order', is: 'go', then: [{ say: 'her', line: 'You didn’t ask if I was sure, {title}. People ask.', mood: 'thinking' }],
        else: [{ say: 'her', line: 'You stayed on the line, {title}. People hang up.', mood: 'thinking' }] },
      { say: 'her', line: 'Leave the channel open. I don’t sleep much.', mood: 'shy' },
      { earn: 'tier/met' }],
  },
  friend1: {
    title: 'Off shift', place: 'sample-deck', cast: ['sample-heroine'], steps: [
      { narrate: 'Night channel, 0300. Something is being taken apart very close to the microphone.' },
      { say: 'her', line: 'It was making a noise.', mood: 'neutral' },
      { choice: 'coffee', options: [
        { id: 'fix', label: '“What was?”', then: [{ say: 'her', line: 'The coffee machine. It was making coffee. Allegedly.', mood: 'happy' }] },
        { id: 'sit', label: 'Say nothing. Listen to her work.', then: [{ narrate: 'Four screws later she says, “You still there?” You are. She does the fifth one slower.' }] }] },
      { when: 'heroine/sample-heroine/met#order', is: 'two', then: [{ say: 'her', line: 'You counted for me. At Nine. I keep thinking about that, and I’d like to stop.', mood: 'flustered' }] },
      { say: 'her', line: 'I had a crew. Before. I’m only going to say that once.', mood: 'sad' },
      { narrate: 'You don’t ask. The machine hisses, and works. She pours one cup, and then, after a moment, another.' },
      { earn: 'tier/friend' }],
  },
}

export const SAMPLES: Record<Game, Sample> = { farm, quest, cyberpunk }

export function samplePieces(game: Game): Piece[] {
  const s = SAMPLES[game], heroine = 'sample-heroine'
  const scene = (name: string, data: Scene): Piece => ({ id: `heroine/${heroine}/${name}`, kind: 'scene', source: 'stand-in', heroine, data })
  return [
    { id: `person/${heroine}`, kind: 'person', source: 'stand-in', data: s.her },
    { id: 'person/sample-friend', kind: 'person', source: 'stand-in', data: s.friend },
    ...Object.entries(s.places).map(([id, data]): Piece => ({ id: `place/${id}`, kind: 'place', source: 'stand-in', data })),
    scene('met', s.met), scene('friend-1', s.friend1),
  ]
}

export async function samplePack(game: Game): Promise<{ ref: PackRef; read: ReadFile; files: Map<string, Uint8Array> }> {
  const { ref, files } = await buildPack({ game, source: 'stand-in', release: 'sample-1', pieces: samplePieces(game) })
  return { ref, files, read: memoryFiles(files) }
}
