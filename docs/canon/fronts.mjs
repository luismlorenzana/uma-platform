// Writes each game's BOOK.json, the map of every role's path that the game's tools read.
// node docs/canon/fronts.mjs   Run it after a book moves or a slice receipt changes. An existing BOOK.json keeps its
// hand-kept fields. Each book's README.md and CANON.md are kept by hand.
import { writeFileSync, existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { storyContent } from './content.mjs'
const content = process.argv[2] ?? storyContent()
const BUCKET = 'gs://uma-platform-authoring/authoring'
const books = {
  farm: {
    title: 'Uma Farm', session: 'Uma Farm Story', book: 'farm/book',
    roles: {
      bibles: ['farm/book/bibles'], registers: ['farm/book/registers'], kit: ['farm/book/kit'], packets: ['farm/book/packets'],
      text: ['farm/book/text'], archives: ['farm/book/archives'],
    },
    gates: ['farm/book/kit/nb2-check.mjs'],
    sliceTool: 'farm/book/kit/nb2-slice.mjs',
    sandbox: { env: 'farm/book/sandbox.env', url: 'http://127.0.0.1:4322/farm/story-notes', note: 'The Story Sandbox serves Farm canon notes' },
    game: { repo: 'uma-farm', tool: 'pnpm lanternwell:compile-checked', variable: '--source', default: 'farm/book' },
    live: [{ path: 'farm/book', reader: 'the Lanternwell compiler reads the current book' }],
    links: [],
    archives: { path: 'farm/book/archives', holds: "The current Lanternwell book's own accepted states and packets" },
    move: 'Lanternwell is the current Farm book.',
  },
  quest: {
    title: 'Uma Quest', session: 'Uma Quest Story', book: 'quest/book',
    roles: {
      bibles: ['quest/book/bibles'], registers: ['quest/book/registers'], kit: ['quest/book/kit'], packets: ['quest/book/packets'],
      text: ['quest/book/text'], archives: ['quest/book/archives'],
    },
    gates: ['quest/book/kit/qs1-check.mjs'],
    sliceTool: 'quest/book/kit/qs1-slice.mjs',
    sandbox: { env: 'quest/book/sandbox.env', url: 'http://127.0.0.1:4322/quest/', note: 'Quest canon backstories' },
    game: { repo: 'uma-quest', tool: 'pnpm stories:stage-elarion --canon', variable: '--campaign', default: 'Compiled canon campaign' },
    live: [{ path: 'quest/canon/backstories.json', reader: 'the Quest canon reader resolves names and parties by soul ID' }],
    links: [],
    archives: { path: 'quest/book/archives', holds: 'Future accepted states of the current book' },
    move: 'Quest authoring lives in quest/book/.',
  },
  cyberpunk: {
    title: 'Uma Cyberpunk', session: 'Uma Cyberpunk Story', book: 'cyberpunk/book',
    status: 'cyberpunk/book/status.json',
    roles: {
      bibles: ['cyberpunk/book/stories/bibles'], registers: ['cyberpunk/book/registers', 'cyberpunk/book/stories/casting.json'],
      kit: ['cyberpunk/book/kit'], packets: ['cyberpunk/book/packets'], text: ['cyberpunk/book/stories/chapters', 'cyberpunk/book/stories/worlds', 'cyberpunk/book/relationships'],
      archives: ['cyberpunk/book/kit/snapshots', 'cyberpunk/book/archives/packets'],
    },
    gates: ['cyberpunk/book/kit/ne-check.mjs'],
    sandbox: { env: 'cyberpunk/book/sandbox.env', url: 'http://127.0.0.1:4326/cyberpunk/', note: 'The edition sandbox' },
    game: { repo: 'uma-cyberpunk', tool: 'pnpm campaign:edition check', variable: '--book', default: 'cyberpunk/BOOK.json' },
    live: [{ path: 'cyberpunk/book/stories', reader: 'the Story Sandbox reads the current Campaign Edition stories' }],
    links: [{ path: 'cyberpunk-edition', target: 'cyberpunk/book', reader: 'the Campaign Edition tools' }],
    archives: { path: 'cyberpunk/book/archives', holds: 'Future accepted states of the current book' },
    move: 'The current Campaign Edition book is cyberpunk/book/.',
  },
}
for (const [game, b] of Object.entries(books)) {
  const map = {
    schema: 1, game, title: b.title, session: b.session, updated: '2026-12-21',
    book: { now: b.book, standard: `${game}/book`, move: b.move },
    front: { readme: `${game}/README.md`, canon: `${game}/CANON.md`, canonCopy: `${game}/canon` },
    ...(b.status ? { status: b.status } : {}), roles: b.roles, gates: b.gates, sandbox: b.sandbox,
    canon: `uma-canon (private workspace): pages/ and games/${game}/, read in the canon viewer at http://127.0.0.1:4328; Platform tools at content/canon/`,
    publish: { game: b.game, snapshot: `${BUCKET}/${game}-story/`, tool: 'node content/canon/snapshot.mjs ' + game + ' <what>' },
    live: b.live, links: b.links, archives: b.archives,
    paths: 'Every path is relative to uma-story-authoring/content/.',
  }
  const sdir = `${b.book}/kit/slices`
  const receipts = existsSync(join(content, sdir)) ? readdirSync(join(content, sdir)).filter((f) => f.endsWith('.json')).map((f) => {
    const x = JSON.parse(readFileSync(join(content, sdir, f), 'utf8'))
    return { id: x.id, status: x.status, consumer: x.consumer, call: x.call, issued: x.issued ?? null, pieces: x.pieces?.length ?? 0, path: `${sdir}/${f}` }
  }) : []
  map.slices = { dir: sdir, tool: b.sliceTool, check: 'node content/canon/slices.mjs', receipts }
  // An existing BOOK.json keeps its hand-kept fields: only the canon pointer and the slice receipts are refreshed.
  const file = join(content, game, 'BOOK.json')
  const kept = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null
  const out = kept ? { ...kept, canon: map.canon, slices: { ...kept.slices, ...map.slices } } : map
  if (out.slices) delete out.slices.rule
  writeFileSync(file, JSON.stringify(out, null, 2) + '\n')
  console.log(game, kept ? 'refreshed' : 'written')
}
