// An invented pack for the demo and the tests: ten women, and one road any of them can play. Plain and short on purpose.
// The stand-in story package takes over when it lands.
import { buildPack, memoryFiles, type Game, type Piece, type Scene, type Step } from '@luismlorenzana/uma-engine'
import '../src/index.js'
import type { DateKind } from '../src/index.js'
import '../src/react/life.js'

const CAST: [id: string, name: string, work: string, colour: string, area: string, job: string][] = [
  ['hanne', 'Hanne', 'the old bakery', '#d98a5a', 'willowmere', 'old-bakery'], ['odile', 'Odile', 'the observatory', '#7b98d0', 'rookhaven', 'observatory'], ['bryn', 'Bryn', 'the boat steps', '#e3bd72', 'heronsford', 'boat-steps'],
  ['maren', 'Maren', 'the paint shop', '#a583c9', 'emberwick', 'paint-shop'], ['sunniva', 'Sunniva', 'the lifeboat house', '#d97a5c', 'larkcliff', 'lifeboat-house'], ['signe', 'Signe', 'the reading room', '#a9b5dd', 'rookhaven', 'reading-room'],
  ['dagny', 'Dagny', 'Forge Row', '#cf9a45', 'emberwick', 'forge-row'], ['lotte', 'Lotte', 'market lane', '#e08ba4', 'willowmere', 'market-lane'], ['runa', 'Runa', 'Central station', '#5db3aa', 'heronsford', 'central-station'], ['petra', 'Petra', 'the pier arcade', '#aeb06a', 'larkcliff', 'pier-arcade'],
]
const her = (line: string, mood: 'happy' | 'laughing' | 'shy' | 'tender' | 'thinking' | 'pouting' | 'surprised' | 'determined' | 'sleepy' | 'neutral' = 'happy'): Step => ({ say: 'her', line, mood })
const tell = (narrate: string): Step => ({ narrate })
const ask = (choice: string, ...options: [id: string, label: string, ...then: Step[]][]): Step => ({ choice, options: options.map(([id, label, ...then]) => ({ id, label, then })) })

const evening = (n: number, kind: DateKind, title: string, steps: Step[], invite: Step[], stay: string, later: string, no: Step[], morning: Step[]): Record<string, [string, Step[], string?]> => ({
  [`date/${n}/together`]: [title, steps, 'night'],
  [`date/${n}/invite`]: ['At her door', [...invite, ask('answer', ['stay', stay], ['not-tonight', later])], 'night'],
  [`date/${n}/not-tonight`]: ['Goodnight', no, 'night'],
  [`date/${n}/morning`]: ['The morning after', morning],
})
const DATE_LIST: Record<number, DateKind> = { 1: 'table', 2: 'quiet', 3: 'walk' }

const ROAD: Record<string, [title: string, steps: Step[], time?: string]> = {
  'opening-1': ['The first lantern', [
    tell('It’s your first night as mayor, and somebody’s banging a ladle on your front door.'),
    her('Are you the mayor? You’ve got the hat box. You’ll do. There’s something in {work}, and it’s turned everything grey.', 'surprised'),
    ask('come', ['lantern', 'Bring the lantern.', her('*Yes*. That. I didn’t know what I wanted, and it was that.', 'determined')], ['hat', 'Bring the hat.', her('The hat. Right. We’re all going to die, but you’ll look lovely.', 'laughing')]),
    tell('The lantern lights in your hand before you’ve found a match. So does the charm at her throat.'),
    { battle: 'opening' },
    tell('Afterwards the colour comes back a bit at a time, starting with her.'),
    her('Well. That’s never happened before. Come round tomorrow. I’ll be the one who can’t stop talking about it.', 'laughing')], 'night'],
  met: ['The end of the loaf', [
    tell('She’s got flour to the elbow, or paint, or something. She looks at you as if you were a parcel she’d been expecting.'),
    her('You came! I told everybody you would, and then I thought, what if {they|don’t|doesn’t}.', 'surprised'),
    her('I saved you the end of the loaf. It’s the best bit. I don’t give it to people.', 'happy'),
    ask('loaf', ['share', 'Break it in half.', her('Oh, you’re one of *those*. Good. So am I.', 'laughing')], ['all', 'Eat the lot, there and then.', her('No, don’t slow down on my account. I’m enjoying this.', 'laughing')]),
    her('I’m {her}. You’ll have worked that out. You’re {name}, and you’re *mine* on Tuesdays, I’ve decided.', 'happy'),
    { earn: 'tier/met' }]],
  'friend-1': ['The spare key', [
    her('Hold your hand out. No, flat. Don’t look.', 'determined'), tell('It’s a key. It’s got a bit of red wool on it.'),
    her('It’s for {work}. In case of floods. Or if you’re passing. Or if you’re *not* passing, and you’d like to be.', 'shy'),
    ask('key', ['wool', 'Ask about the wool.', her('So you can find it in the dark. I think about these things. I think about them quite a lot.', 'tender')], ['pocket', 'Put it on the lantern’s ring.', her('With the *lantern*? Oh. Well. That’s, no, that’s fine. That’s only the most important ring in the city.', 'shy')]),
    { earn: 'tier/friend' }]],
  'friend-2': ['The argument', [her('I need you to tell me I’m right about something, and I need you not to ask what.', 'pouting'), ask('right', ['yes', 'You’re right.', her('Thank you. It was soup.', 'happy')], ['what', 'What is it?', her('It’s *soup*, and now you’ve spoiled it.', 'laughing')]), tell('You hear both sides. Both sides are hers.')]],
  'friend-3': ['Where she goes', [tell('It’s a roof. There’s a chimney, a cushion, and a biscuit tin with a brick on it.'), her('Nobody knows about this. You can’t tell anybody. The pigeons know.', 'thinking'), her('Move up. There. Now you can see it all, and nobody can ask us for anything.', 'tender')], 'night'],
  trusted: ['What she doesn’t say', [her('I’m going to tell you something, and then I’d like to talk about something else straight away.', 'thinking'), tell('She tells you. It isn’t long. She’s never said it out loud, and you can hear her finding out how it sounds.'), ask('after', ['quiet', 'Don’t say anything. Stay where you are.', her('Thank you. That was exactly the right amount.', 'tender')], ['else', 'Ask her about the goat.', her('Oh, thank *God*. Right. The goat.', 'laughing')]), { earn: 'tier/trusted' }]],
  courtship: ['A question', [her('Can I ask you something? You’re allowed to say no. I’ve practised you saying no, and I was very good about it.', 'shy'), her('Would you like to be, with me, I mean. Us. Properly. I had a better way of putting it on the tram.', 'shy'),
    ask('us', ['yes', 'Yes.', her('Yes? Just, *yes*? I had a whole second half!', 'surprised'), tell('She does the second half anyway. She holds your hand all the way through it.'), { earn: 'tier/dating' }], ['not-yet', 'Not yet.', her('That’s all right. I’ll be here. I live here.', 'happy')])], 'night'],
  'true-love': ['A promise', [tell('She’s got a list. She’s holding it upside down.'), her('It’s everything I was going to promise you. It’s mostly about blankets.', 'shy'), ask('list', ['all', 'Say yes to all of it.', her('You haven’t *read* it.', 'laughing')], ['mine', 'Take out yours.', her('You’ve got one *too*?', 'surprised')]), her('Then that’s that. That’s us. I’d like it noted.', 'tender'), { earn: 'tier/true-love' }]],
  birthday: ['Three candles short', [her('Don’t make a fuss.', 'pouting'), tell('You’ve made a fuss. There’s a cake, and eleven people behind a door.'), her('I *said*,', 'surprised'), her('Oh, look at it. It’s leaning. I love it.', 'laughing')]],
  'talk/met/1': ['Odds', [her('There’s money on how long you’ll last. I put a pound on you. Eat a vegetable.', 'laughing'), ask('odds', ['why', 'Ask why she’d back you.', her('You said thank you to a tram. I saw you.', 'happy')], ['halves', 'Ask to go halves.', her('*Now* you’re talking like a local.', 'laughing')])]],
  'talk/met/2': ['The wall', [her('Sit. That wall’s warm till three.', 'happy'), tell('It’s a very good wall. You have half her lunch, and she has half of yours.'), her('Yours was better. I’m sorry. I didn’t like to say till it was gone.', 'laughing')]],
  'talk/met/3': ['The pigeon', [her('That’s Geoffrey. Don’t look him in the eye.', 'thinking'), ask('bird', ['bow', 'Bow to Geoffrey.', tell('Geoffrey bows back.'), her('Three *years* I’ve fed that bird!', 'surprised')], ['eye', 'Look him in the eye.', tell('You get most of your sandwich back.')])]],
  'talk/met/4': ['A shortcut', [her('I’ll show you a shortcut.', 'determined'), tell('It’s twenty minutes longer. It goes past a dog she knows.'), her('Well, it’s short on *boredom*.', 'laughing')]],
  'talk/friend/1': ['Your seat', [her('That’s your seat, that is. I hit somebody with a bag for it.', 'happy'), ask('seat', ['who', 'Ask who.', her('A councillor. It was only a small bag.', 'laughing')], ['sit', 'Sit down at once.', her('Budge up. That end’s mine.', 'happy')])]],
  'talk/friend/2': ['Does this suit me?', [her('Be honest. No. Be kind. No, be *honest*.', 'thinking'), ask('coat', ['lovely', 'It’s lovely.', her('I’m wearing it for a week, then, and it’s your fault.', 'happy')], ['no', 'It’s a tent.', her('It *is* a tent! Oh, that’s such a relief.', 'laughing')])]],
  'talk/trusted/1': ['No, properly', [her('How are you? No, *properly*. I’ve got all morning, and I’ve locked the door.', 'tender'), tell('So you tell her. It takes most of the morning.')]],
  'talk/dating/1': ['Stocktaking', [her('I’ve been counting, and you’ve left four things at mine, and I’m not giving any of them back.', 'tender'), ask('four', ['which', 'Ask which four.', her('A glove, a pencil, a library book, and you. Nearly. You keep *leaving*.', 'shy')], ['five', 'Leave a fifth.', her('My *own* hat? You’re leaving me my own hat?', 'laughing')])]],
  'meal/1': ['The special', [her('Don’t have the special. It’s only special because nobody’s had it twice.', 'determined'), ask('order', ['special', 'Order the special.', tell('It comes under a lid. The waitress stands well back. It’s soup.')], ['her', 'Let her order for you.', her('Two of the pie, and one pudding, and I’ll tell you now that I cheat.', 'laughing')])]],
  ...evening(1, 'table', 'A small kitchen', [her('Mind the, yes, that. And the other one. It’s a small kitchen.', 'laughing'), tell('There’s a pan on, and a window open, and you keep having to go round each other. Neither of you’s in any hurry to find a better way.')],
    [tell('There’s one potato left, and nobody’s eaten it. That’s how you know it’s late.'), her('It’s raining. Listen. You’d get soaked.', 'shy'), tell('It isn’t raining.'), her('Stay. I’d like you to. That’s all, I haven’t got a clever way of saying it.', 'tender')], 'Stay.', 'Not tonight.',
    [her('Then you’ll have to take the potato. It’s the rules.', 'laughing'), tell('She waves you all the way to the corner, with the tea towel.')], [tell('Something’s burning. It’s toast. She’s very proud of it.'), her('I made you breakfast. Don’t look at the first four.', 'laughing'), her('I’ve told Geoffrey about us. He took it very well.', 'happy')]),
  ...evening(2, 'quiet', 'The end of the line', [tell('The last tram’s empty, and the driver’s pretending she can’t see you.'), her('Back window. It’s the best one. Everything goes *away* from you.', 'tender')],
    [tell('It’s her stop. It was her stop ten minutes ago.'), her('I don’t want to go in and have it be over.', 'shy'), her('So come in, and then it isn’t.', 'tender')], 'Go in with her.', 'Not tonight.',
    [her('Then we’ll go round once more. She won’t charge us.', 'happy'), tell('The driver doesn’t charge you.')], [tell('There’s a note on the kettle.'), her('I wrote you a note, and then I thought, I’m *right here*.', 'laughing')]),
  ...evening(3, 'walk', 'The long way home', [her('I know a quick way.', 'happy'), tell('She doesn’t move.'), her('I know a slow way, as well.', 'shy')],
    [tell('You’ve walked past her door twice. The curtain opposite has moved both times.'), her('Mrs. Whoever-it-is has got money on this. I’d hate her to lose it.', 'laughing'), her('Come up. I’d like it if you did.', 'tender')], 'Go up with her.', 'Not tonight.',
    [her('Then walk slowly, so I can wave.', 'happy'), tell('She does, too. From the window. With a saucepan.')], [tell('Somebody’s left a pie on her step, with a ribbon on.'), her('Oh, no. The whole *street* knows. It’s apple. I’m not even cross.', 'laughing')]),
}
const PERKS = { friend: 'Get behind me, love. I’ve got this one.', trusted: 'I’ve had my turn. You have it, and make it *loud*.', dating: 'I’ve got somebody to get home to.', 'true-love': 'Lantern up, my heart. Every light in the place.' }

export function demoPieces(): Piece[] {
  const piece = (id: string, kind: string, data: unknown) => ({ id, kind, source: 'stand-in', data }) as Piece
  const ids = CAST.map(([id]) => id)
  return [
    ...CAST.map(([id, name, work, colour, area, job], i) => piece(`person/${id}`, 'person', { name, work, colour, area, job, party: Math.floor(i / 5) + 1, ties: [ids[(i + 5) % 10]!, ids[(i * 3 + 1) % 10]!].filter((t) => t !== id) })),
    ...CAST.flatMap(([id]) => [
      ...Object.entries(ROAD).map(([name, [title, steps, time]]) => piece(`heroine/${id}/${name}`, 'scene', { title, place: 'here', ...(time && { time }), cast: [id], steps } satisfies Scene)),
      ...Object.entries(DATE_LIST).map(([n, kind]) => piece(`heroine/${id}/date/${n}`, 'date', { title: ROAD[`date/${n}/together`]![0], place: 'here', anyDay: true, kind })),
      ...Object.entries(PERKS).map(([perk, line]) => piece(`heroine/${id}/perk/${perk}`, 'line', { say: 'her', line })),
    ]),
  ]
}
/** A sample portrayal with restricted relationship content: the friendship route if the pack has one, or her opening and her fights. */
export const HELD = 'petra'
/** The same ten women on the stand-in story's own roads, one written for anyone and one for a friend (roads.mjs). */
export function roadPieces(road: Piece[]): Piece[] {
  const own = demoPieces().filter((p) => p.kind === 'person'), serves = ['opening-1', 'opening-2', 'gathering', 'battle/*']
  const of = (who: string, id: string): Piece[] => JSON.parse(JSON.stringify(road.filter((p) => p.id.startsWith(`heroine/${who}/`))).replaceAll(`heroine/${who}/`, `heroine/${id}/`).replaceAll(`fact/${who}.`, `fact/${id}.`).replaceAll(`"${who}"`, `"${id}"`)) as Piece[]
  const served = (id: string) => (p: Piece) => serves.some((s) => p.id === `heroine/${id}/${s}` || (s.endsWith('*') && p.id.startsWith(`heroine/${id}/${s.slice(0, -1)}`)))
  const friend = of('friend', HELD), openings = of('anyone', HELD).filter(served(HELD)).filter((p) => !friend.some((f) => f.id === p.id))
  return [
    ...own, ...road.filter((p) => !p.id.startsWith('heroine/') && p.id !== 'person/anyone'),
    ...CAST.flatMap(([id]) => (id === HELD ? [...friend, ...openings] : of('anyone', id))),
    { id: 'hold/stand-in', kind: 'hold', source: 'stand-in', data: { heroines: [HELD], serves, why: 'A friend, and no more.' } } as Piece,
  ]
}
export async function demoPack(game: Game, road?: Piece[]) {
  const { ref, files } = await buildPack({ game, source: 'stand-in', release: 'life-demo', pieces: road ? roadPieces(road) : demoPieces() })
  return { ref, read: memoryFiles(files) }
}
