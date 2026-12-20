
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { existsSync, lstatSync, realpathSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { randomUUID } from 'node:crypto'
import { parseArgs } from 'node:util'
import { ENEMY_GAMES, enemyRosterFromStory, parseEnemyAuthoring, withEnemyRanking } from '../../packages/tiers/src/enemy-authoring.ts'

const { positionals: [action], values } = parseArgs({ allowPositionals: true, options: {
  story: { type: 'string' }, file: { type: 'string' }, art: { type: 'string' },
} })
const json = (value) => JSON.stringify(value, null, 2) + '\n'
const read = async (file) => JSON.parse((await readFile(file, 'utf8')).replace(/^\uFEFF/, ''))
const sections = { 'base-art': 'fullBodyAssets', expressions: 'assets', 'splash-art': 'assets', sprites: 'fullBodyAssets' }
const create = async (file, value) => {
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, json(value), { flag: 'wx' }).catch(error => { if (error.code !== 'EEXIST') throw error })
}

if (action === 'seed' && values.story && values.file) {
  const roster = enemyRosterFromStory(await read(values.story))
  await writeFile(resolve(values.file), json(withEnemyRanking({ schemaVersion: 1, kind: 'enemy-authoring', revision: 0, roster }, {}, [])), { flag: 'wx' })
  console.log(JSON.stringify({ slots: roster.slots.length, reserved: roster.slots.filter(slot => slot.reserved).length, games: ENEMY_GAMES.length }))
} else if (action === 'albums' && values.file && values.art) {
  const input = await read(values.file)
  const shared = parseEnemyAuthoring(input.enemyAuthoring ?? input)
  const art = realpathSync(values.art)
  const safe = file => {
    for (let parent = file; parent !== art; parent = dirname(parent)) {
      const path = relative(art, parent)
      if (!path || path === '..' || path.startsWith('..' + sep) || /(?:^|[/\\])(?:owner-private|owner-only|private-variants|private-art-outbox|art-private)(?:[/\\]|$)|\.private\./i.test(path) ||
          (existsSync(parent) && lstatSync(parent).isSymbolicLink())) throw new Error('Unexpected path in the local enemy authoring tree.')
    }
    return file
  }
  for (const game of ENEMY_GAMES) {
    const root = join(art, 'uma-' + game, 'enemies', 'authoring')
    for (const { variants, ...slot } of shared.roster.slots) {
      const folder = join(root, slot.id)
      await create(safe(join(folder, 'slot.json')), { schemaVersion: 1, game, ...slot, variant: variants[game] })
      for (const [section, field] of Object.entries(sections)) {
        await create(safe(join(folder, section, 'active-study.json')), { schemaVersion: 1, activeVersion: 'v001', ownerApproved: false })
        await create(safe(join(folder, section, 'v001', 'manifest.json')), { schemaVersion: 1, section, [field]: [] })
      }
    }
    const file = safe(join(root, 'index.json'))
    const index = {
      schemaVersion: 1, kind: 'enemy-authoring-albums', game, revision: shared.revision, sourceDate: shared.roster.sourceDate,
      courts: shared.roster.courts.map(({ system, home }) => ({ system, home: home[game] })),
      slots: shared.roster.slots.map(({ variants, ...slot }) => ({ ...slot, variant: variants[game] })),
    }
    const pending = safe(file + '.' + randomUUID() + '.tmp')
    try {
      await writeFile(pending, json(index), { flag: 'wx' })
      await rename(pending, file)
    } finally {
      const { rm } = await import('node:fs/promises')
      await rm(pending, { force: true })
    }
  }
  console.log(JSON.stringify({ games: 3, albumsPerGame: shared.roster.slots.length, sectionsPerAlbum: Object.keys(sections).length }))
} else {
  throw new Error('Use seed --story <roster.json> --file <output> or albums --file <plan or board> --art <art content root>.')
}
