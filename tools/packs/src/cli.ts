// pnpm pack:build <game|all> [--out <folder>]        compiles and checks; with --out, writes what a game's content/packs/ serves
// pnpm pack:release <game> dev [--dry-run]           compiles, checks, and releases to the game's own private bucket
// pnpm pack:release <game> prod --release <name>     gives production the release dev has, on the owner's yes
// What's printed is kinds and counts, never the story's words. A finding can quote a word: keep it on this machine.
import { join, resolve } from 'node:path'
import { GAMES, type Game } from '@luismlorenzana/uma-engine'
import { writePack } from '@luismlorenzana/uma-engine/node'
import { check } from './check.ts'
import { build, counts, read } from './compile.ts'
import { bucket, CHANNELS, promote, release, releaseFolder, type Channel, type Outcome } from './release.ts'

const [command, ...rest] = process.argv.slice(2).filter((arg) => arg !== '--')
const option = (name: string) => { const at = rest.indexOf(name); return at < 0 ? undefined : rest[at + 1] }
const stop = (says: string): never => { console.error(says); process.exit(1) }

async function checked(game: Game) {
  const sources = read(game), problems = await check(sources), { standIn, authored } = await build(sources), c = counts(sources)
  const size = (files: ReadonlyMap<string, Uint8Array>) => `${Math.round([...files.values()].reduce((sum, bytes) => sum + bytes.byteLength, 0) / 1024)} KB`
  console.log(`\n${game}: ${standIn.ref.release}, ${sources.standIn.length} pieces, ${size(standIn.files)}${authored ? ` · ${authored.ref.release}, ${c.authored} pieces, ${size(authored.files)}` : ' · nothing in the book is released yet, so everything plays golden'}`)
  console.log(`  ${c.heroines} Heroines in ${c.parties} parties, ${c.foes} foes · romance is open for ${c.approved} of ${c.heroines}${c.approved < c.heroines ? ', and the rest wait for their portrayal’s review' : ''}`)
  if (c.unnamed) console.log(`  ${c.unnamed} places Life uses have no name yet, and read as their id`)
  const left = c.golden.filter(({ have, of }) => have < of)
  if (left.length) console.log(`  Golden pieces not written yet: ${left.map(({ kind, have, of }) => `${of - have} ${kind}`).join(' · ')}`)
  for (const { rule, piece, says } of problems) console.error(`  ✗ ${rule} · ${piece} · ${says}`)
  if (problems.length) stop(`\n${problems.length} to fix before ${game} can be released.`)
  console.log('  Every check passes.')
  return { sources, standIn, authored }
}
const told = (game: Game, channel: Channel, done: Outcome[]) => { for (const { source, ref, done: how } of done) console.log(`  ${source}: ${ref.release} is ${how === 'released' ? 'released' : 'already'} on ${releaseFolder(game, channel)}\n    ${JSON.stringify(ref)}`) }

const game = rest[0] as Game | 'all' | undefined
if (command === 'build') {
  if (game !== 'all' && !GAMES.includes(game as Game)) stop(`Which game? ${GAMES.join(', ')} or all`)
  for (const one of game === 'all' ? GAMES : [game as Game]) {
    const { standIn, authored } = await checked(one), out = option('--out')
    if (out) { const folder = join(resolve(out), ...(game === 'all' ? [one] : [])); await writePack(folder, standIn.files); if (authored) await writePack(folder, authored.files); console.log(`  Written to ${folder}`) }
  }
} else if (command === 'release') {
  const channel = rest[1] as Channel
  if (!GAMES.includes(game as Game) || !CHANNELS.includes(channel)) stop(`pnpm pack:release <${GAMES.join('|')}> <${CHANNELS.join('|')}>`)
  const one = game as Game
  if (channel === 'dev') {
    const { sources } = await checked(one)
    if (rest.includes('--dry-run')) console.log(`  Dry run: nothing sent to ${releaseFolder(one, channel)}`)
    else told(one, channel, await release(sources, bucket(one, channel)))
  } else {
    const name = option('--release')
    if (!name) stop('Production is the owner’s yes, for one release they’ve seen on dev: add --release <its name>.')
    told(one, channel, await promote(one, bucket(one, 'dev'), bucket(one, channel), name!))
  }
} else stop('pnpm pack:build <game|all>, or pnpm pack:release <game> <dev|prod>')
