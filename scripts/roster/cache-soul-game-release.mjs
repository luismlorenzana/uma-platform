import { createHash } from 'node:crypto'
import { constants } from 'node:fs'
import { copyFile, link, lstat, mkdir, readFile, readdir, realpath, rename, writeFile } from 'node:fs/promises'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { parseArgs } from 'node:util'

const releases = {
  'uma-farm': { selector: 'lanternwell/release.json', sidecars: ['lanternwell/canon-roster-v2.json', 'lanternwell/derived-visuals.json'] },
  'uma-quest': { selector: 'elarion/canon/index.json', sidecars: ['elarion/canon-roster-v2.json'] },
  'uma-cyberpunk': { selector: 'edition/selected.json', sidecars: ['edition/canon-roster-v2.json', 'campaign/base-art.json', 'campaign/derived-media.json'] },
}
const safe = /^(?:lanternwell\/book\.[a-f0-9]{64}\.json|elarion\/(?:releases\/[a-z0-9-]+\.[a-f0-9]{64}\.json|files\/(?:presentation|campaign)\.[a-f0-9]{64}\.json)|edition\/(?:releases\/soul-edition-r[0-9]+-[a-f0-9]{8}\.json|files\/pack\.[a-f0-9]{64}\.json)|campaign\/files\/pack\.[a-f0-9]{64}\.json)$/
const art = /^elarion\/art\/[a-z][a-z0-9-]{0,63}\.([a-f0-9]{64})\.(?:png|webp|json)$/
const protectedPath = /(?:owner-only|owner-private|private-variants|private-art-outbox|art-private|\.private\.)/i
const json = bytes => JSON.parse(bytes.toString('utf8'))
const sha = bytes => createHash('sha256').update(bytes).digest('hex')

const optional = path => lstat(path).catch(error => {
  if (error.code !== 'ENOENT') throw error
})
async function normal(root, key, existing = false) {
  if (protectedPath.test(key) || key.split('/').some(part => !/^[a-z0-9][a-z0-9.-]*$/.test(part))) throw new Error('Unexpected release file path.')
  const path = join(root, key)
  for (let current = existing ? path : dirname(path); current !== root; current = dirname(current)) {
    const stat = await optional(current)
    if (stat?.isSymbolicLink()) throw new Error('The selected release path is redirected.')
  }
  return path
}
async function collect(root, path = '') {
  const result = []
  for (const entry of await readdir(join(root, path), { withFileTypes: true })) {
    const key = path ? path + '/' + entry.name : entry.name
    if (protectedPath.test(key) || entry.isSymbolicLink()) continue
    if (entry.isDirectory()) result.push(...await collect(root, key))
    else if (entry.isFile() && safe.test(key)) result.push(key)
  }
  return result
}
function pin(world, body) {
  if (world === 'uma-cyberpunk') return sha(body)
  const value = json(body)
  return world === 'uma-quest' ? value.selected.manifest.sha256 : value.release
}
async function cacheCopy(from, to, expectedSize) {
  const seen = await optional(to)
  if (seen) {
    if (!seen.isFile() || seen.size !== expectedSize) throw new Error('A local immutable object differs.')
    return
  }
  await mkdir(dirname(to), { recursive: true })
  try { await link(from, to) }
  catch (error) {
    if (!['EXDEV', 'ENOSYS', 'EOPNOTSUPP', 'EPERM'].includes(error.code)) throw error
    await copyFile(from, to, constants.COPYFILE_EXCL)
  }
  if ((await lstat(to)).size !== expectedSize) throw new Error('A cached copy did not match its approved length.')
}

async function main() {
  const { values } = parseArgs({ options: { content: { type: 'string' }, stage: { type: 'string' }, game: { type: 'string' }, select: { type: 'boolean' } } })
  const { game } = values
  if (!Object.hasOwn(releases, game ?? '') || !values.stage) throw new Error('Choose one staged game.')
  const physical = await realpath(resolve(values.content ?? 'content/authoring'))
  const source = await realpath(join(physical, values.stage, game))
  const target = await realpath(join(physical, 'game-releases', game))
  const child = relative(physical, source)
  if (!child || child.startsWith('..' + sep) || /^[a-z]:/i.test(child)) throw new Error('The staged release is outside the content folder.')
  const { selector, sidecars } = releases[game]
  const manifest = json(await readFile(join(source, 'cutover.json')))
  if (manifest.world !== game) throw new Error('Stage is for a different game.')
  const old = await readFile(await normal(target, selector, true))
  const next = await readFile(await normal(source, selector, true))
  if (pin(game, next) !== manifest.release || ![manifest.previous, manifest.release].includes(pin(game, old))) {
    throw new Error('The staged candidate no longer matches the local release.')
  }
  const immutable = await collect(source)
  await Promise.all(immutable.map(async key => {
    const from = await normal(source, key, true), to = await normal(target, key)
    const bytes = await readFile(from), expected = key.match(/\.([0-9a-f]{64})\.json$/)?.[1]
    if (expected && sha(bytes) !== expected) throw new Error('A staged game file no longer matches its digest.')
    if ((await optional(to)) && !(await readFile(to)).equals(bytes)) throw new Error('A local immutable game file differs.')
    await cacheCopy(from, to, bytes.length)
  }))
  for (let step = 0; step < manifest.media.length; step += 20) {
    await Promise.all(manifest.media.slice(step, step + 20).map(async image => {
      if (art.exec(image.before)?.[1] !== image.sha256 || art.exec(image.after)?.[1] !== image.sha256) {
        throw new Error('The staged local media pin has an unexpected route.')
      }
      const from = await normal(target, image.before, true), to = await normal(target, image.after)
      if ((await lstat(from)).size !== image.bytes) throw new Error('The verified local media source changed.')
      await cacheCopy(from, to, image.bytes)
    }))
  }
  if (values.select) {
    if (!(await readFile(join(target, selector))).equals(old)) throw new Error('The local selector changed during the cutover.')
    for (const key of [...sidecars, selector]) {
      const from = await normal(source, key, true)
      if (!(await optional(from))) continue
      const path = await normal(target, key)
      const bytes = await readFile(from)
      const tmp = path + '.soul-' + process.pid
      await writeFile(tmp, bytes, { flag: 'wx' })
      await rename(tmp, path)
      if (!(await readFile(path)).equals(bytes)) throw new Error('The selected local file failed readback.')
    }
  }
  console.log(JSON.stringify({ world: game, immutable: immutable.length, art: manifest.media.length, selected: Boolean(values.select) }))
}

await main().catch(error => {
  console.error(error.code ? 'Local release sync failed (' + error.code + ').' : error.message)
  process.exitCode = 1
})
