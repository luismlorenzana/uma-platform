// Writes each game's standard front (UC39, UC49): BOOK.json, README.md, CANON.md, and a pointer in the book's root.
// node docs/canon/fronts.mjs   The canon session's tool: run it after a book moves or a UC call changes a sync list.
import { writeFileSync, existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { storyContent } from './content.mjs'
const content = process.argv[2] ?? storyContent()
const BUCKET = 'gs://uma-platform-authoring/authoring'
const books = {
  farm: {
    title: 'Uma Farm', session: 'Uma Farm Story', book: 'farm/book', calls: 'farm/book/calls.md',
    roles: {
      bibles: ['farm/book/bibles'], registers: ['farm/book/registers'], kit: ['farm/book/kit'], packets: ['farm/book/packets'],
      text: ['farm/book/text'], archives: ['farm/book/archives'],
    },
    gates: ['farm/book/kit/nb2-check.mjs'],
    sliceTool: 'farm/book/kit/nb2-slice.mjs',
    sandbox: { env: 'farm/book/sandbox.env', url: null, note: 'None yet for the new book (sandbox.env says so); the Valley preview (farm/archives/old-book/sandbox-valley.env, http://127.0.0.1:4325) reads the frozen old book' },
    game: { repo: 'uma-farm', tool: 'scripts/story', variable: 'UMA_FARM_CONTENT', default: 'farm/story' },
    live: [
      { path: 'farm/story', reader: "the released old book (release 25): uma-farm's scripts/story, uma-platform's Studio and Story app read it until the game cuts over to this book" },
      { path: 'farm/candidates/night-preview', reader: "the Valley preview (:4325, its env in farm/archives/old-book/); never moved, its pack never touched" },
    ],
    links: [],
    archives: { path: 'farm/archives', holds: 'old-book/: the W1–W115 book\'s working folders (candidates, packets, plans, duo-reviews, session-start.md, sandbox-valley.env) and its 71 dated snapshots (snapshots/). This book\'s own accepted states and its NB1 packets are in farm/book/archives/' },
    move: 'Moved on 18 December 2026, at the re-pin (W131). The old book went to farm/archives/old-book/ the same day (UC49); farm/story stays until the game cuts over.',
    state: 'Re-pinned to the canon on 18 December (W131). Lanternwell\'s first release (teams 1–10, W134) is accepted and live. Next is the two-party release (UC58): teams 1 and 2, handed back on 21 December. Team 2\'s five endings wait for a review; the daily dates need no canon change (UC57). NB2, the whole book, goes on.',
  },
  quest: {
    title: 'Uma Quest', session: 'Uma Quest Story', book: 'quest/book', calls: 'quest/book/calls.md',
    roles: {
      bibles: ['quest/book/bibles'], registers: ['quest/book/registers'], kit: ['quest/book/kit'], packets: ['quest/book/packets'],
      text: ['quest/book/text'], archives: ['quest/book/archives'],
    },
    gates: ['quest/book/kit/qs1-check.mjs'],
    sliceTool: 'quest/book/kit/qs1-slice.mjs',
    sandbox: { env: 'quest/book/sandbox.env', url: 'http://127.0.0.1:4322', note: 'The Story Sandbox hub (it reads quest/stories, the link)' },
    game: { repo: 'uma-quest', tool: 'tools/story-delivery', variable: 'UMA_QUEST_CONTENT', default: 'quest' },
    live: [
      { path: 'quest/book/setting.json, world.json, tags.json, relationships.json, counts-notes.json, game/, bundles/, packs/, roadmap.md', reader: "the first direction's live registers and text: the Story Sandbox parses them strictly (parseWorld) and uma-quest's export reads them, so they stay at the book's root" },
    ],
    links: [{ path: 'quest/stories', target: 'quest/book', reader: "uma-quest's tools/story-delivery, the Quest Story Sandbox, uma-farm's import-pack, uma-cyberpunk's import-cast and uma-platform's Story app all read content/quest/stories" }],
    archives: { path: 'quest/archives', holds: 'library-passes/: QW1–QW4\'s packets, prompts, reviews, reports, the game handover and its reply, the two intakes, and their gates. The book\'s own snapshots are in quest/book/archives/' },
    move: 'Moved on 18 December 2026 (UC49); quest/stories is a link to it. QS1 sorted its inside the same day (kit/moves/): the canon\'s registers, kit, packets and text in their folders, the first direction\'s live files at the root.',
    state: 'Five slice receipts are accepted, Mirrorgate and Aldenmark\'s first four parties among them. Next is the two-party release (UC58): Tuskbridge and Ribbonlock, handed back on 21 December. Ten openings wait for a review; the daily dates need no canon change (UC57). Calls QN13–QN50.',
  },
  cyberpunk: {
    title: 'Uma Cyberpunk', session: 'Uma Cyberpunk Story', book: 'cyberpunk/book', calls: 'cyberpunk/book/stories/bibles/edition-direction.md',
    status: 'cyberpunk/book/status.json',
    roles: {
      bibles: ['cyberpunk/book/stories/bibles'], registers: ['cyberpunk/book/registers', 'cyberpunk/book/stories/casting.json'],
      kit: ['cyberpunk/book/kit'], packets: ['cyberpunk/book/packets'], text: ['cyberpunk/book/stories/chapters', 'cyberpunk/book/stories/worlds', 'cyberpunk/book/relationships'],
      archives: ['cyberpunk/book/kit/snapshots', 'cyberpunk/book/archives/packets'],
    },
    gates: ['cyberpunk/book/kit/ne-check.mjs', 'cyberpunk/book/kit/rl-check.mjs', 'cyberpunk/book/kit/uc43-check.mjs'],
    sliceTool: 'cyberpunk/book/kit/uc43-slice.mjs',
    sandbox: { env: 'cyberpunk/book/sandbox.env', url: 'http://127.0.0.1:4326/cyberpunk/', note: 'The edition sandbox' },
    game: { repo: 'uma-cyberpunk', tool: 'scripts/story', variable: 'UMA_CYBER_STORIES', default: 'cyberpunk/stories' },
    live: [
      { path: 'cyberpunk/stories', reader: "the four-act book: the game's check, pack and import-cast default, the :4322 sandbox's cyberpunk/server.ts, and ne-check's E2" },
      { path: 'cyberpunk-four-pillars', reader: "the four-pillars handoff: the game's art prompts read its README" },
      { path: 'cyberpunk-four-pillars-handoff.json', reader: 'the old status file; nothing writes it now (the status is cyberpunk/book/status.json)' },
    ],
    links: [{ path: 'cyberpunk-edition', target: 'cyberpunk/book', reader: "the game's scripts/story/edition.ts --dir default, until GH8 reads BOOK.json" }],
    archives: { path: 'cyberpunk/archives', holds: 'edition-428/ (the edition before the re-cut), restructure-kit/ (RS1 and the four-act era\'s tools), fa4-9191582930b9/, rw-retired/. The held plan canon/moves/2026-12-18-uc43-archive.json adds four-pillars/, four-pillars-handoff.json and four-act/ (cyberpunk/stories), with links, once no ChatGPT process holds them' },
    move: 'Moved on 18 December 2026, after the game reported GH6 phase B and GH7 live (plan canon/moves/2026-12-18-uc43.json); cyberpunk-edition is a link to it, and its finished packets are in book/archives/packets/.',
    state: 'UC43, the sync, was accepted on 20 December and is live. Next is the two-party release (UC58): the Awning Line and the Landings, handed back on 21 December. Nine endings wait for a review; the daily dates need no canon change (UC57). Calls CN1–CN52.',
  },
}
const sync = {
  farm: [
    ['UC28–UC30, UC16, UC38', '**Carried (W131).** The ten covens on the 90 slots, Heralds, the new city names and Stillwell, in every id, register, bible and written scene'],
    ['UC31', '**Carried (W131)** in the base: every heroine\'s element, the covens\' weaknesses, the foundation\'s combat. **NB2 Part S** writes the fights and blooms in elements and the foes\' pact forms (text/foes.json)'],
    ['UC34', '**NB2 Part S:** four perk lines per heroine (bible.perks), in her voice; the story never names Spark'],
    ['UC35', '**Carried (W131)** in the notes; **NB2 Part S** and the gate hold "you", never "he", in the text'],
    ['UC36', '**Carried (W131):** the Prism in root-lore.md and secret.md; four Prism beats on the plan. **NB2** writes them and text/world/true-ending.json'],
    ['UC37', '**Carried (W131):** the relationship routes. Apply the authored adult portrayal and consent standard (UC10, UC68) to new work. Ten Heroines take the friendship route, listed in uma-platform\'s `packages/stand-in-story/src/hold.ts`: Friend and Trusted, then an ending of their own, with no courtship, date or night. NB2\'s items for them write that route'],
    ['UC39–UC41, UC44', '**Carried (W131):** the move to farm/book/, the five homes and the hub; NB2 restarted'],
    ['UC45, UC46, UC48', '**NB2 Part S:** every date a date night (you pick it; she makes the move; Ember at the notch; "not tonight" taken lightly); married nights at Ember'],
    ['UC47', 'Heroines everywhere (already the Farm\'s word)'],
    ['UC49', '**Done:** the old book\'s folders and snapshots in farm/archives/old-book/, the NB1 packets in book/archives/packets/'],
    ['UC52', '**Conforms (W133):** slice receipts in book/kit/slices/, nb2-slice.mjs, Part F locks; NB2\'s --accept supersedes them'],
    ['UC54', 'Her opening is her first Bloom chapter: the Hollow breaks in, she blooms. Written for teams 1–10; NB2 writes the rest to the same shape'],
    ['UC55', 'The tiers on her Home route: arrival, f1, f3, the confession, the wedding. No text changes'],
    ['UC56', 'Spouse 5 stops being the endings\' gate: Team 1\'s receipt is reissued with the wedding and the move-in, and Team 2\'s is issued that way. No line changes'],
    ['UC57', 'Replaces W129-3\'s weekly rule. a-night-in is the date that fits any day; date-crafting and the other work dates start in her shift. **This is the canon decision the two-party handback asks for:** no amendment is needed (canon/release.html)'],
    ['UC58', 'Teams 1 and 2 first: ten openings, ten endings, and the pair\'s story past Act I once the owner settles whether a pair stands on its own'],
    ['UC61', 'The neighbour\'s voice (voice.md) for all new and revised text, NB2 included: its column, its model passage and its numbers go in the next packet. Check the bibles against it and report where they differ. Fewer shared phrases on date nights. Accepted text stays locked'],
    ['UC63–UC65', 'For new text: more than one love, openly; the wedding is the Farm\'s rite; life goes on after her ending'],
    ['UC69', 'Nothing to change: the world file\'s festival dates are the canon\'s. The new edition takes them'],
    ['UC70–UC72', 'The new edition\'s battles and days: each coven\'s one rule, a coven woman\'s offer, losing costs nothing, four visits and an evening. Stand-ins cover them today (UC62); what the book writes later is listed in canon/combat.html'],
  ],
  quest: [
    ['UC4', 'Re-cut from the 50 (revision 428) to the Ranker\'s 40: 40 castles crowned, 10 held as the powers\' strongholds'],
    ['UC28–UC30', 'The roster: 250 personal antagonists re-cut to the 90 slots under the ten powers\' own names; Queen, Herald, Lieutenant'],
    ['UC24, UC35', 'The Crownbearer (a draft) and the player rule'],
    ['UC32–UC34', 'The Crownwheel calendar in registers/crownwheel.json (QN24; world.json stays the first direction\'s live register); Vow and the rank perks; battles off the calendar'],
    ['UC36', 'The Prism: four beats and one true ending'],
    ['UC37', 'Every Heroine has a relationship route under UC10 and UC68. Ten Heroines take the friendship route, listed in uma-platform\'s `packages/stand-in-story/src/hold.ts`: Friend and Trusted, then an ending of their own, with no courtship, date or night'],
    ['UC38', 'The Hollow Night to the Silencing, the Pale Court to the Dimmed, Keeper titles to Mistress; keep the capitals and the ten powers'],
    ['UC7', 'The vanished queens: bound by the Gloaming, never turned'],
    ['UC39, UC40, UC49', '**Done:** moved to quest/book/ (quest/stories is a link), QW1–QW4 archived, the inside sorted by QS1; snapshots with snapshot.mjs to authoring/quest-story/'],
    ['UC44', 'The Hub and five kingdoms, one court each'],
    ['UC45, UC46', 'Fan-service first at the notch; dates at the Hub or an inn, each ending in a night; Vow refilled by dates and nights'],
    ['UC47', 'Heroines everywhere'],
    ['UC48', 'Every date night Ember: you pick the date on the Crownwheel, she makes the move (the inn\'s key and your hand); her Ember night fills Vow to full'],
    ['UC52', 'Slice receipts replace QN36: a closed, clean slice gets book/kit/slices/<id>.json before the full gate passes; a slice tool, a lock in qs1-check, QS1\'s --accept supersedes; the Elarion slice is re-judged on the UC52 bar'],
    ['UC54', 'Her opening: her town is attacked, she defends it, and she answers the call. Ten drafted for Tuskbridge and Ribbonlock; every later Prologue takes the same shape'],
    ['UC55', 'Met, Friend, Trusted, Dating, True Love on her authored scenes; her four rank scenes are steps inside Dating'],
    ['UC56', 'True Love opens her ending; her town defended is its one story beat'],
    ['UC57', 'Replaces QN26\'s rest-day rule and updates registers/crownwheel.json\'s weekly note. The sixth day stays the rest day. Every Heroine has a Mirrorgate date that fits any day. **This is the amendment the first two parties\' handback asks for:** none is needed (canon/release.html)'],
    ['UC58', 'Tuskbridge and Ribbonlock first: ten openings, both towns held, ten endings'],
    ['UC61', 'The tavern storyteller\'s voice (voice.md), the furthest from today\'s text. Read the two-party handback against it before its receipt, and say what must change now and what can wait. Its column, model passage and numbers go in every packet. Check the style bible against it and report where they differ'],
    ['UC63–UC65', 'For new text: more than one love, openly; an oath on the Empty Crown, never called a wedding; life goes on after her ending'],
    ['UC69', 'Nothing to change: the Crownwheel\'s festival dates are the canon\'s, five Crown Days included'],
    ['UC70–UC72', 'The new edition\'s battles and days: each power\'s one hook, her flirt and her losing scene, one town a day, wagers. Stand-ins cover them today (UC62); what the book writes later is listed in canon/combat.html'],
  ],
  cyberpunk: [
    ['UC29', 'Generals become Heralds, in the registers, the bibles and the delivered text (a rename pass; the game renames its label)'],
    ['UC37', 'The relationship lane follows UC37 and UC68. Ten Heroines take the friendship route, listed in uma-platform\'s `packages/stand-in-story/src/hold.ts`: Friend and Trusted, then an ending of their own, with no courtship, date or night'],
    ['UC36', 'The Relay becomes the Prism (CN31, CN35): four beats and one true ending'],
    ['UC34', 'Morale over CN32\'s edge; a perk line in her voice per rank'],
    ['UC35', 'The player rule (already the Captain\'s: they by default)'],
    ['UC13, UC38', 'Quest\'s signature words in E9 and R7 beside the Farm\'s'],
    ['UC39, UC40, UC49', '**Moved** to cyberpunk/book/ (cyberpunk-edition is a link), finished packets archived. **Held:** the four-pillars handoff and cyberpunk/stories go to cyberpunk/archives/ by canon/moves/2026-12-18-uc43-archive.json once no ChatGPT process holds them'],
    ['UC44', 'The Homestretch and five systems, one court each'],
    ['UC45, UC46', 'Fan-service first at the notch; dates on Free watches and shore leave, each ending in a night; Morale refilled by dates and nights'],
    ['UC47', 'Officers become Heroines in the docs and the game\'s label (aboard, a heroine can still hold an officer\'s post)'],
    ['UC48', 'Every date night Ember, the relationship lane\'s nights included: you pick the date on the Captain\'s Calendar, she makes the move (keys her hatch open); her Ember night fills Morale to full'],
    ['UC52', 'Slice receipts replace CN49 where they differ: a closed, clean slice gets book/kit/slices/<id>.json; a slice tool, a lock in uc43-check, uc43-accept supersedes; no partial registers (CN49 stands there); GH8C re-decided on the UC52 bar'],
    ['UC54', '**Carried:** the 200 Homes and Errands are the canon\'s model'],
    ['UC55', 'Aboard, the bond chapter, Deep Trust, Romance and True Love carry the five tiers. Her personal night (Ember) opens at Dating'],
    ['UC56', 'True Love opens her ending; Lark is its one story beat until the owner settles whether a pair stands on its own'],
    ['UC57', 'Replaces CN43\'s weekly rule. Each Heroine needs one date aboard that fits any day, wherever the ship is: dates 1 to 3 all need a port. In port, same-day shore leave counts when her duty takes the only Free watch. **This is the amendment the Rainward handback asks for:** none is needed (canon/release.html)'],
    ['UC58', 'The Awning Line and the Landings first: ten openings, the pair\'s story, ten endings'],
    ['UC61', 'The open channel\'s voice (voice.md) for all new and revised text: short lines, and the 160-character limit is a ceiling, never a target. Its column, model passage and numbers go in the next packet. Check the edition direction against it and report where they differ. Accepted text stays locked'],
    ['UC63–UC65', 'For new text: more than one love, openly; a vow aboard, never called a wedding; life goes on after her ending'],
    ['UC66', 'In the new edition the Captain is a voice on her channel until the ship reaches her home: that call is Met, Friend can be earned there, Trusted waits until she\'s aboard'],
    ['UC69', '**To settle by this book:** names for three festivals. The drafts are Dead Air (Signal 16), The Long Watch (Longlight 15) and Engines Down (Farwake 29). The Charter Table stays Keel 1'],
    ['UC70–UC72', 'The new edition\'s battles and days: each people\'s one habit (check canon/antagonists.html against edition-peoples), a Lieutenant who remembers the arm you broke, the watch bill and two port days a week. Stand-ins cover them today (UC62); what the book writes later is listed in canon/combat.html'],
  ],
}
// UC51: what each game's code carries from the canon (read by the game's sessions through content/story-authoring/)
const gameSync = {
  farm: { repo: 'uma-farm', rows: [
    ['UC28–UC30', 'One roster of 90 slots (per coven 1 Queen, 3 Heralds, 5 Lieutenants), ten covens; the label is Herald, never General'],
    ['UC31', 'Persona-style battles, five a side: ten elements in opposed pairs, a weakness hit leaves her Dazzled, the striker Kindles or passes the light, Full Bloom, Duo Bloom at the top bond, Guttered; each heroine\'s `element` is in the registers'],
    ['UC32, UC33', 'Two halves: the calendar runs only the bond half (Lanternwell); battles happen off the calendar'],
    ['UC34', 'Spark, her romance bar: the Hollow draws it down; a talk or a meal refills a little, a date and its night the most; every bond rank unlocks a perk with a line of hers (`bible.perks`: early, middle, romance, top). The story never names the bar'],
    ['UC35', 'The player is "you": the player sets the pronouns; story text has no pronoun token for the player, only `{farmer}` for the name'],
    ['UC36', 'The Prism: four beats inside chapters (`prism` on the plan) and `text/world/true-ending.json`, played after lantern night once all six sides are lit'],
    ['UC37', 'The relationship routes follow UC37 and UC68. Ten Heroines take the friendship route, listed in uma-platform\'s `packages/stand-in-story/src/hold.ts`: Friend and Trusted, then an ending of their own, with no courtship, date or night'],
    ['UC44', 'Lanternwell is the hub; five cities are the homes, one court each'],
    ['UC46, UC48', 'Once she\'s dating you, a date is open every day (UC57), one a day: an evening, a day off, or a work date in her shift; the player picks the date; every date event is a date night with her move, a yes and a "not tonight"; a date night fills Spark to full'],
    ['UC54–UC56, UC58', 'Her opening from Chapters → Party → Heroine and from her page. The same five tier names everywhere: Met, Friend, Trusted, Dating, True Love, each earned by a scene. True Love opens her ending, with one named story beat at most. Parties 1 and 2 are the first full release (canon/bonds.html, canon/release.html)'],
    ['UC47', 'Heroines in every menu and label'],
    ['UC40, UC49', 'The import reads the new book\'s `text/` (its path in BOOK.json) at the cutover; today `farm/story` (release 25)'],
    ['UC52', 'A slice of the book ships before the whole book only on a slice receipt (BOOK.json `slices`, `book/kit/slices/<id>.json`): stage exactly its pieces and strings, run the book\'s slice tool first (it must print pass), and move to the whole book when its acceptance supersedes the receipt. Story builds no partial registers for a slice'],
    ['UC67–UC72', 'The new edition (`/next`): its own RPG definition; one rule for each enemy people; one level for the cast; losing costs nothing; four visits and an evening; festivals on the book\'s dates (canon/combat.html, canon/duality.html, canon/antagonists.html)'],
  ] },
  quest: { repo: 'uma-quest', rows: [
    ['UC28–UC30', 'One roster of 90 slots under Quest\'s ten powers (Queen, Herald, Lieutenant), from the re-sync (UC42)'],
    ['UC24, UC35', 'The Crownbearer is "you": the player sets the pronouns, and story text has no pronoun token for the player'],
    ['UC32–UC34', 'The Crownwheel calendar (`registers/crownwheel.json`) on the bond half; Vow, her romance bar, with a perk line per rank; battles off the calendar'],
    ['UC36', 'The Prism: four beats and one true ending'],
    ['UC37', 'Every Heroine has a relationship route under UC10 and UC68. Ten Heroines take the friendship route, listed in uma-platform\'s `packages/stand-in-story/src/hold.ts`: Friend and Trusted, then an ending of their own, with no courtship, date or night'],
    ['UC44', 'The Hub and five kingdoms, one court each'],
    ['UC46, UC48', 'Once she\'s dating you, a date is open every day (UC57), one a day: at the Hub or an inn; the player picks the date; every date ends in a night she asks for; Vow full after'],
    ['UC54–UC56, UC58', 'Her opening from Chapters → Party → Heroine and from her page. The same five tier names everywhere: Met, Friend, Trusted, Dating, True Love, each earned by a scene. True Love opens her ending, with one named story beat at most. Parties 1 and 2 are the first full release (canon/bonds.html, canon/release.html)'],
    ['UC47', 'Heroines in every menu and label'],
    ['UC40, UC49', 'The import reads `content/quest/stories` (a link to `quest/book`), whose root keeps the first direction\'s live files; QS1\'s text lands in `book/text/` for the game\'s next handoff'],
    ['UC52', 'A slice of the book ships before the whole book only on a slice receipt (BOOK.json `slices`, `book/kit/slices/<id>.json`): stage exactly its pieces and strings, run the book\'s slice tool first (it must print pass), and move to the whole book when its acceptance supersedes the receipt. Story builds no partial registers for a slice'],
    ['UC67–UC72', 'The new edition (`/next`): its own RPG definition; one rule for each enemy people; one level for the cast; losing costs nothing; four visits and an evening; festivals on the book\'s dates (canon/combat.html, canon/duality.html, canon/antagonists.html)'],
  ] },
  cyberpunk: { repo: 'uma-cyberpunk', rows: [
    ['UC29', 'Generals become Heralds in labels and data'],
    ['UC34', 'Morale, her romance bar, with a perk line per rank; the story never names the bar'],
    ['UC35', 'The Captain is "you" (they by default); story text has no pronoun token for the player'],
    ['UC36', 'The Prism: four beats and one true ending (replacing the Relay)'],
    ['UC37', 'The relationship routes follow UC37 and UC68. Ten Heroines take the friendship route, listed in uma-platform\'s `packages/stand-in-story/src/hold.ts`: Friend and Trusted, then an ending of their own, with no courtship, date or night'],
    ['UC44', 'The Homestretch and five systems, one court each'],
    ['UC46, UC48', 'Once she\'s dating you, a date is open every day (UC57), one a day, on a Free watch or shore leave on the Captain\'s Calendar; the player picks the date; every date ends in a night she asks for (she keys her hatch open); Morale full after'],
    ['UC54–UC56, UC58', 'Her opening from Chapters → Party → Heroine and from her page. The same five tier names everywhere: Met, Friend, Trusted, Dating, True Love, each earned by a scene. True Love opens her ending, with one named story beat at most. Parties 1 and 2 are the first full release (canon/bonds.html, canon/release.html)'],
    ['UC47', 'Officers become Heroines in the docs and labels (aboard, a heroine can still hold an officer\'s post)'],
    ['UC40, UC49', 'The import reads `content/cyberpunk-edition` (a link to `cyberpunk/book`) today; GH8 reads its paths from BOOK.json'],
    ['UC52', 'A slice of the book ships before the whole book only on a slice receipt (BOOK.json `slices`, `book/kit/slices/<id>.json`): stage exactly its pieces and strings, run the book\'s slice tool first (it must print pass), and move to the whole book when its acceptance supersedes the receipt. Story builds no partial registers for a slice'],
    ['UC67–UC72', 'The new edition (`/next`): its own RPG definition; one rule for each enemy people; one level for the cast; losing costs nothing; four visits and an evening; festivals on the book\'s dates (canon/combat.html, canon/duality.html, canon/antagonists.html)'],
  ] },
}
for (const [game, b] of Object.entries(books)) {
  const map = {
    schema: 1, game, title: b.title, session: b.session, updated: '2026-12-21',
    book: { now: b.book, standard: `${game}/book`, move: b.move },
    front: { readme: `${game}/README.md`, canon: `${game}/CANON.md`, canonCopy: `${game}/canon` },
    calls: b.calls, ...(b.status ? { status: b.status } : {}), roles: b.roles, gates: b.gates, sandbox: b.sandbox,
    canon: 'uma-platform/docs/canon/ (UC59; linked at content/canon/)',
    publish: { game: b.game, snapshot: `${BUCKET}/${game}-story/`, tool: 'node content/canon/snapshot.mjs ' + game + ' <what>' },
    live: b.live, links: b.links, archives: b.archives,
    paths: 'Every path is relative to uma-story-authoring/content/.',
  }
  const sdir = `${b.book}/kit/slices`
  const receipts = existsSync(join(content, sdir)) ? readdirSync(join(content, sdir)).filter((f) => f.endsWith('.json')).map((f) => {
    const x = JSON.parse(readFileSync(join(content, sdir, f), 'utf8'))
    return { id: x.id, status: x.status, consumer: x.consumer, call: x.call, issued: x.issued ?? null, pieces: x.pieces?.length ?? 0, path: `${sdir}/${f}` }
  }) : []
  map.slices = { rule: 'UC52', dir: sdir, tool: b.sliceTool, check: 'node content/canon/slices.mjs', receipts }
  b.receipts = receipts
  writeFileSync(join(content, game, 'BOOK.json'), JSON.stringify(map, null, 2) + '\n')
  const r = (a) => a.map((p) => '`' + p + '`').join(', ')
  const readme = `# ${b.title} · story authoring

> **The game's front page (UC39).** Every game's folder has the same front: this page, \`BOOK.json\` (the map of every
> role's path), \`CANON.md\` (what this book still has to carry from the shared canon) and \`canon/\` (a read-only copy
> of the canon pages). Paths are relative to \`uma-story-authoring/content/\`.

## The book

| | |
|---|---|
| **The session** | ${b.session} |
| **The book** | \`${b.book}/\`${b.book === game + '/book' ? '' : ' (today; its standard home is \`' + game + '/book/\`)'} |
| **Its move** | ${b.move} |
| **Where it stands** | ${b.state} |

## Read it

| | |
|---|---|
| **The shared canon** | Home: \`uma-platform/docs/canon/\` (UC59), linked at \`content/canon/\`. \`${game}/canon/index.html\` is a copy; live at http://127.0.0.1:4327 |
| **The whole workspace** | \`uma-platform/docs/ecosystem/\`: every repo, path, session and release route |
| **The Sandbox** | ${b.sandbox.url ? b.sandbox.url + ' · ' : ''}${b.sandbox.note} |
| **In the game repo** | \`${gameSync[game].repo}/content/story-authoring/\`: a local link to this folder (UC51), git-ignored there; the repo's \`CLAUDE.md\` and \`AGENTS.md\` point to it |

## Write it

| Role | Today |
|---|---|
| **Calls** | \`${b.calls}\` |${b.status ? '\n| **Status** | `' + b.status + '` |' : ''}
| **Bibles** | ${r(b.roles.bibles)} |
| **Registers** | ${r(b.roles.registers)} |
| **Packets** | ${b.roles.packets.length ? r(b.roles.packets) : b.noPackets} |
| **Text** (what the game imports) | ${r(b.roles.text)} |

## Check it

| Gate | |
|---|---|
${b.gates.length ? b.gates.map((g) => '| `' + g + '` | `--all` the whole book; `--partial` mid-run; `--accept` pins an accepted state |').join('\n') : '| None | ' + b.noGates + ' |'}
| **Slices (UC52)** | Receipts in \`${b.book}/kit/slices/\`; tool ${b.sliceTool ? '`' + b.sliceTool + '`' : 'to add'}; ${b.receipts.length ? b.receipts.map((x) => '`' + x.id + '` ' + x.status).join(', ') : 'none yet'}. \`node content/canon/slices.mjs\` checks every book |

## Publish it (UC40)

| Step | |
|---|---|
| **Snapshot** | \`node content/canon/snapshot.mjs ${game} <what>\`: \`${b.roles.archives[0]}/\` and \`${BUCKET}/${game}-story/\` |
| **Handoff** | A packet for the game's session, in the packets folder |
| **Import** | ${b.game.repo}'s \`${b.game.tool}\`, pointed by \`${b.game.variable}\` (default \`${b.game.default}\`) |

## Archives, live paths and links (UC49)

- **Archives:** \`${b.archives.path}/\`: ${b.archives.holds}. Read only; its index is \`${b.archives.path}/README.md\`.
${b.live.map((l) => '- **Live:** `' + l.path + '`: ' + l.reader + '. Stays where it is read until that reader moves.').join('\n')}
${b.links.map((l) => '- **Link:** `' + l.path + '` → `' + l.target + '/`: ' + l.reader + '. A junction; never delete it while a reader looks there.').join('\n')}
`
  writeFileSync(join(content, game, 'README.md'), readme)
  const canon = `# ${b.title} and the shared canon

> **Read before any new packet.** The three story books share one canon. Its home is \`uma-platform/docs/canon/\` (UC59),
> linked here as \`content/canon/\`; a copy is in this folder's \`canon/\`, or read it at http://127.0.0.1:4327.
> 18–22 December 2026: UC1–UC72 ([all calls](canon/calls.html)). This page lists what this book still has to carry.

## Shared by every book

One cast (UC3), one party list (UC4), one web (UC5) with a relationship route for every Heroine (UC37) and
consistent adult portrayals in text and art (UC68); the Prism (UC36) and the one truth, "the dark can bind an Uma, never turn her" (UC7); one player rule (UC35); one enemy roster of 90 slots, Queen,
Herald, Lieutenant (UC28, UC29); two halves, with the calendar only on the bond half (UC32, UC33); romance powering
battle through the romance bar (UC34); one hub and five homes (UC44); fan-service first at one ceiling, the Farm's notch (UC45);
a date every day, each ending in a night (UC46, UC57), every one an Ember night she starts (UC48); her own opening, one
ladder from Met to True Love, and her ending (UC54–UC56); two parties first (UC58); the canon's home (UC59); one roster in five groups (UC60); three voices (UC61); stand-in stories until hers is written (UC62);
more than one love, openly, a rite of each world's own, and life after an ending (UC63–UC65); the new editions (UC66–UC72); the Heroines (UC47); our own stories, the lines, and nobody playable dies (UC9–UC11); no names across
worlds (UC13); one authoring layout and one publishing path (UC39, UC40), one tree with archives (UC49), and four sessions: the
Canon session keeps this canon and the structure, and each book's session writes its own packets and reviews (UC50).

## Sync items for this book

| Call | What this book carries |
|---|---|
${sync[game].map(([c, w]) => '| ' + c + ' | ' + w + ' |').join('\n')}

## What the game's code carries (UC51)

${gameSync[game].repo} reads this page through its local link, \`content/story-authoring/CANON.md\` (never committed). The
game's own session decides when each lands; these rows say what the canon asks of the code.

| Call | What ${gameSync[game].repo} carries |
|---|---|
${gameSync[game].rows.map(([c, w]) => '| ' + c + ' | ' + w + ' |').join('\n')}
`
  writeFileSync(join(content, game, 'CANON.md'), canon)
  const ptr = `# ${b.title} and the shared canon

> **Moved (UC39, 18 December 2026).** This book's canon sync list is now \`${game === 'cyberpunk' ? 'content/cyberpunk/CANON.md' : 'content/' + game + '/CANON.md'}\`, beside the
> game's \`README.md\`, \`BOOK.json\` and \`canon/\` (a copy of the shared canon). Read those before any new packet.
`
  const bookCanon = join(content, b.book, 'CANON.md')
  if (existsSync(bookCanon)) writeFileSync(bookCanon, ptr)
  console.log(game, 'ok')
}
