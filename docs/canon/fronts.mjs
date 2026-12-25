// Writes each game's BOOK.json, the map of every role's path that the game's tools read, in the story's home
// (uma-story/books/<game>/BOOK.json). node docs/canon/fronts.mjs [<books folder>]   Run it after a book moves or a
// slice receipt changes, then push the home. An existing BOOK.json keeps its hand-kept fields. Each book's README.md
// and CANON.md are kept by hand.
import { writeFileSync, existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { storyContent } from './content.mjs'
const content = process.argv[2] ?? storyContent()
const HOME = 'gs://uma-platform-content/uma-story/'
const viewer = (game) => ({ url: `http://127.0.0.1:4329/#/books/${game}`, hosted: `https://uma-platform.web.app/story#/books/${game}`, note: 'The story viewer: node tools/story-viewer/serve.mjs in uma-platform' })
const books = {
  farm: {
    title: 'Uma Farm', session: 'Uma Farm Story', book: 'farm/book',
    roles: {
      bibles: ['farm/book/bibles'], registers: ['farm/book/registers'], kit: ['farm/book/kit'], packets: ['farm/book/packets'],
      text: ['farm/book/text'], archives: ['farm/book/archives'],
    },
    gates: ['farm/book/kit/nb2-check.mjs'],
    sliceTool: 'farm/book/kit/nb2-slice.mjs',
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
    gateRun: "node --import tsx ../uma-story/books/cyberpunk/book/kit/ne-check.mjs, from uma-cyberpunk (it loads the game's TypeScript)",
    game: { repo: 'uma-cyberpunk', tool: 'pnpm campaign:edition check', variable: '--book', default: 'cyberpunk/BOOK.json' },
    live: [{ path: 'cyberpunk/book/stories', reader: 'the Campaign Edition tools read the current stories' }],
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
    ...(b.status ? { status: b.status } : {}), roles: b.roles, gates: b.gates, ...(b.gateRun ? { gateRun: b.gateRun } : {}), viewer: viewer(game),
    canon: `uma-canon (private workspace): pages/ and games/${game}/, read in the canon viewer at http://127.0.0.1:4328; Platform tools at canon/ beside the books (a link to uma-platform/docs/canon)`,
    publish: { game: b.game, home: HOME, sync: 'node tools/story-viewer/sync.mjs pull | push, in uma-platform' },
    live: b.live, links: b.links, archives: b.archives,
    paths: 'Every path is relative to uma-story/books/.',
  }
  const sdir = `${b.book}/kit/slices`
  const receipts = existsSync(join(content, sdir)) ? readdirSync(join(content, sdir)).filter((f) => f.endsWith('.json')).map((f) => {
    const x = JSON.parse(readFileSync(join(content, sdir, f), 'utf8'))
    return { id: x.id, status: x.status, consumer: x.consumer, call: x.call, issued: x.issued ?? null, pieces: x.pieces?.length ?? 0, path: `${sdir}/${f}` }
  }) : []
  map.slices = { dir: sdir, tool: b.sliceTool, check: 'node canon/slices.mjs, from uma-story/books', receipts }
  // An existing BOOK.json keeps its hand-kept fields: only where things are (the canon, the viewer, the home, the paths)
  // and the slice receipts are refreshed. The retired Sandbox and snapshot fields go.
  const file = join(content, game, 'BOOK.json')
  const kept = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null
  const out = kept ? {
    ...kept, canon: map.canon, viewer: map.viewer, paths: map.paths, ...(map.gateRun ? { gateRun: map.gateRun } : {}),
    publish: { game: kept.publish?.game ?? map.publish.game, home: map.publish.home, sync: map.publish.sync },
    slices: { ...kept.slices, ...map.slices },
  } : map
  delete out.sandbox
  if (out.slices) delete out.slices.rule
  writeFileSync(file, JSON.stringify(out, null, 2) + '\n')
  console.log(game, kept ? 'refreshed' : 'written')
}
