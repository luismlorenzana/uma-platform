import { createHash } from 'node:crypto'
// pnpm pack:build <game|all> [--out <folder>]        compiles and checks; with --out, writes what a game's content/packs/ serves
//   --fairs                                          lists the year's festivals by id, and which have a fair of their own
// pnpm pack:release <game> dev [--dry-run]           compiles, checks, and releases to the game's own private bucket
// pnpm pack:release <game> prod --release <name>     gives production the release dev has, on the owner's yes
//   --pictures first|all                             with approved art from the library: Parties 1 and 2's, or everybody's. The owner's yes
// pnpm art:coverage <game|all> [--list]              what the first release shows in approved art, and what's still a stand-in
// What's printed is kinds and counts, never the story's words. A finding can quote a word: keep it on this machine.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { GAMES, type Game } from '@luismlorenzana/uma-engine'
import { writePack } from '@luismlorenzana/uma-engine/node'
import { check } from './check.ts'
import { build, counts, festivalsOf, hasFair, read, RELEASED } from './compile.ts'
import { coverage, firstRelease } from './coverage.ts'
import { artKey } from '@luismlorenzana/uma-engine'
import { closest, placeApproved } from './protected.ts'
import { checkPackFiles, packOutput } from './output.ts'
import { addFoePictures, readFoeShelf } from './foes.ts'
import { makePictures, readShelf, slotOf } from './pictures.ts'
import { bucket, CHANNELS, enemies, library, promote, release, requireMapped, releaseFolder, type Channel, type Outcome } from './release.ts'

const [command, ...rest] = process.argv.slice(2).filter((arg) => arg !== '--')
const option = (name: string) => { const at = rest.indexOf(name); return at < 0 ? undefined : rest[at + 1] }
const stop = (says: string): never => { console.error(says); process.exit(1) }

/** Approved art for the first release's ten, or for everybody, when it's asked for. */
async function withPictures(game: Game) {
  const sources = read(game), who = option('--pictures')
  const bindings = option('--date-art')
  if (rest.includes('--date-art')) {
    if (!bindings || !who || !/^[a-f0-9]{64}$/.test(option('--date-art-sha256') ?? '')) stop('Date art needs approved pictures and an approved manifest digest')
    const bytes = readFileSync(bindings!)
    if (createHash('sha256').update(bytes).digest('hex') !== option('--date-art-sha256')) stop('Date binding manifest changed')
    const sheet = JSON.parse(bytes.toString('utf8'))
    if (sheet?.version !== 1 || sheet.game !== game || sheet.accepted !== true || !Array.isArray(sheet.rows) || !sheet.rows.length) stop('Unapproved or mismatched date map')
    sources.reviewedDateArt = sheet.rows
  }
  if (!who) return sources
  if (who !== 'first' && who !== 'all') stop('--pictures takes first or all')
  const shelf = await readShelf(game, library), opening = firstRelease(sources.registers), ten = new Set(opening.heroines)
  const wanted = shelf.approved.filter(({ slot }) => who === 'all' || ten.has(slot.subject) || slot.subject === 'title')
  console.log(`  Making ${wanted.length} pictures from the library`)
  const pictures = await makePictures(game, wanted, library)
  // Every foe the Enemy Art board has published: foes aren't Heroines, so there's no first ten to choose from.
  const foes = await readFoeShelf(game, enemies, sources.registers.foes.map(({ slot }) => slot))
  if (foes.approved.length) { console.log(`  Making ${foes.approved.length} foe pictures from Enemy Art`); await addFoePictures(pictures, foes.approved, enemies) }
  const { held } = coverage(game, opening, shelf)
  const reused = await placeApproved(pictures, held, opening.heroines[0]!)
  if (reused) console.log(`  Used approved portraits in ${reused} protected slots`)
  return { ...sources, pictures }
}
async function checked(game: Game) {
  const sources = await withPictures(game), problems = await check(sources), { standIn, authored } = await build(sources), c = counts(sources)
  const size = (files: ReadonlyMap<string, Uint8Array>) => `${Math.round([...files.values()].reduce((sum, bytes) => sum + bytes.byteLength, 0) / 1024)} KB`
  console.log(`\n${game}: ${standIn.ref.release}, ${sources.standIn.length} pieces, ${size(standIn.files)}${authored ? ` · ${authored.ref.release}, ${c.authored} pieces, ${size(authored.files)}` : ' · nothing in the book is released yet, so everything plays golden'}`)
  console.log(`  ${c.heroines} Heroines in ${c.parties} parties, ${c.foes} foes · a new game can start with anybody in ${RELEASED.length === 1 ? 'party' : 'parties'} ${RELEASED.join(' and ')}`)
  console.log(`  Battle sheets: ${c.sheets.heroines} of ${c.heroines} Heroines, ${c.sheets.foes} of ${c.foes} foes. A game deals one to whoever has none`)
  console.log(`  Festivals with stalls and a dusk of their own: ${c.festivals.have} of ${c.festivals.of}. Any other has the game's`)
  if (rest.includes('--fairs')) for (const id of festivalsOf(sources)) console.log(`    ${hasFair(sources, id) ? '✓' : '·'} fair/${id}`)
  if (c.pictures) console.log(`  ${c.pictures} approved pictures`)
  if (c.unnamed) console.log(`  ${c.unnamed} places on the game's map have no name yet, and read as their id`)
  if (sources.unread?.length) console.log(`  Book items without a pack mapping: ${sources.unread.map(({ kind, count }) => `${count} ${kind}`).join(' · ')}`)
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
  const out = option('--out')
  if (rest.includes('--out') && (!out || out.startsWith('--'))) stop('--out needs a folder')
  const root = out && packOutput(out)
  const destinations = (game === 'all' ? GAMES : [game as Game]).map((one) => ({
    one, folder: root && packOutput(game === 'all' ? join(root, one) : root),
  }))
  for (const { one, folder } of destinations) {
    const { standIn, authored } = await checked(one)
    if (folder) {
      checkPackFiles(folder, [...standIn.files.keys(), ...authored?.files.keys() ?? []])
      await writePack(folder, standIn.files)
      if (authored) await writePack(folder, authored.files)
      console.log(`  Written to ${folder}`)
    }
  }
} else if (command === 'release') {
  const channel = rest[1] as Channel
  if (!GAMES.includes(game as Game) || !CHANNELS.includes(channel)) stop(`pnpm pack:release <${GAMES.join('|')}> <${CHANNELS.join('|')}>`)
  const one = game as Game
  if (channel === 'dev') {
    const { sources } = await checked(one)
    requireMapped(sources)
    if (rest.includes('--dry-run')) console.log(`  Dry run: nothing sent to ${releaseFolder(one, channel)}`)
    else told(one, channel, await release(sources, bucket(one, channel)))
  } else {
    const name = option('--release')
    if (!name) stop('Production is the owner’s yes, for one release they’ve seen on dev: add --release <its name>.')
    told(one, channel, await promote(one, bucket(one, 'dev'), bucket(one, channel), name!))
  }
} else if (command === 'coverage') {
  if (game !== 'all' && !GAMES.includes(game as Game)) stop(`Which game? ${GAMES.join(', ')} or all`)
  for (const one of game === 'all' ? GAMES : [game as Game]) {
    const { registers } = read(one), shelf = await readShelf(one, library), first = firstRelease(registers), { rows, left, held, unnamed } = coverage(one, first, shelf)
    console.log(`\n${one}: ${first.heroines.length} Heroines and ${first.foes.length} foes in the first release`)
    const outfits = shelf.approved.filter(p => p.slot.kind === 'portrait')
    const moods = shelf.approved.filter(p => p.slot.kind === 'expression')
    const count = (rows: typeof outfits) => new Set(rows.map(p => p.slot.subject)).size
    console.log('  Full roster:', count(outfits), 'with labeled outfits,', outfits.length, 'distinct outfits,',
      outfits.filter(p => p.profile).length, 'profile frames,', shelf.spare, 'spares,',
      count(moods), 'expression sets,', moods.length, 'selected squares')
    console.log('  Slot                 Need   Approved   Stand-in   Held back')
    for (const { kind, need, approved: done, key } of rows) console.log(`  ${kind.padEnd(18)} ${String(need).padStart(6)} ${String(done).padStart(10)} ${String(need - done - key).padStart(10)} ${String(key).padStart(11)}`)
    const available = new Set(shelf.approved.map(item => artKey(item.slot)))
    const heldBack = held.filter(key => !closest(slotOf(key), first.heroines[0]!, candidate => available.has(candidate)))
    console.log(`  Protected placements: ${held.length - heldBack.length} reusing approved portraits, ${heldBack.length} held back.`)
    if (unnamed) console.log(`  ${unnamed} published pictures don't say which outfit they are, so none of them is used.`)
    if (rest.includes('--list')) for (const key of left) console.log(`    ${key}`)
  }
} else stop('pnpm pack:build <game|all>, pnpm pack:release <game> <dev|prod>, or pnpm art:coverage <game|all>')
