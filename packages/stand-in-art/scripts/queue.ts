// The art queue as a page: what a game still shows a stand-in for.
//   pnpm --filter @luismlorenzana/uma-stand-in-art queue <game> --heroines ids.json [--index art-index.json] [--seen wanted.json]
// `ids.json` is a list of Heroine ids, `art-index.json` the authored layer's art part, `wanted.json` the resolver's `wanted()`.
import { readFileSync } from 'node:fs'
import { artQueue, GAMES, queueMarkdown, type Game } from '../src/index.js'
import { CLEARED, HELD } from '../test/roster.js'

const [game, ...rest] = process.argv.slice(2), file = (flag: string): unknown => { const i = rest.indexOf(flag); return i < 0 ? undefined : JSON.parse(readFileSync(rest[i + 1]!, 'utf8')) }
if (!(GAMES as readonly string[]).includes(game ?? '')) { console.error(`Which game: ${GAMES.join(', ')}?`); process.exit(1) }
const heroines = file('--heroines') as string[] | undefined, index = file('--index') as { files: Record<string, unknown> } | undefined, seen = file('--seen') as { key: string; count: number }[] | undefined
console.log(queueMarkdown(game as Game, artQueue(game as Game, { heroines: heroines ?? [...HELD, ...CLEARED] }, Object.keys(index?.files ?? {}), seen)))
