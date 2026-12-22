import { createHash } from 'node:crypto'
import { constants } from 'node:fs'
import { copyFile, lstat, mkdir, readFile, readdir, realpath, unlink } from 'node:fs/promises'
import { dirname, join, resolve, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

const root = fileURLToPath(new URL('../..', import.meta.url))
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const info = path => lstat(path).catch(error => {
  if (error.code !== 'ENOENT') throw error
  return null
})
const below = (root, path) => {
  const child = relative(root, path)
  return child && child !== '..' && !child.startsWith('..' + sep) && resolve(root, child) === path
}

async function sourceFile(base, path) {
  const stat = await info(path)
  if (!stat) return false
  const existing = await realpath(path)
  if (!stat.isFile() || stat.isSymbolicLink() || !below(base, existing) || relative(path, existing)) {
    throw new Error('An old handoff is outside its expected checkout.')
  }
  return true
}

/** Only retire duplicated raw Ranker snapshots. Story packs, approved images and game release pins stay in place. */
export async function archiveLegacyHandoffs({ platform = root, story = resolve(platform, '../uma-story-authoring'), apply = false, tierCopy = false }) {
  const platformRoot = await realpath(platform)
  const storyRoot = await realpath(story)
  const check = async (path, name) => {
    if (JSON.parse(await readFile(join(path, 'package.json'), 'utf8')).name !== name) throw new Error('An expected repository is missing.')
  }
  await Promise.all([check(platformRoot, 'uma-platform'), check(storyRoot, 'uma-story-authoring')])
  const [platformContent, storyContent] = await Promise.all([
    realpath(join(platformRoot, 'content')), realpath(join(storyRoot, 'content')),
  ])
  const ranker = await realpath(join(platformContent, 'authoring/ranker'))
  if (!below(platformContent, ranker)) throw new Error('Ranker escaped its content directory.')
  const archive = join(ranker, 'archive/legacy-handoffs')
  const packs = await realpath(join(storyContent, 'quest/stories/packs')).catch(error => {
    if (error.code !== 'ENOENT') throw error
    return null
  })
  if (packs && !below(storyContent, packs)) throw new Error('The Quest pack directory escaped its content root.')
  const entries = packs ? await readdir(packs, { withFileTypes: true }) : []
  const candidates = []
  for (const entry of entries) {
    if (!entry.isDirectory() || !/^ranker-\d{4}-\d{2}-\d{2}(?:-[a-z0-9-]+)?$/.test(entry.name)) continue
    for (const file of ['plan.json', 'profiles.json']) {
      const source = join(packs, entry.name, 'ranker', file)
      if (await sourceFile(packs, source)) candidates.push([source, join(archive, 'quest', entry.name, file)])
    }
  }
  if (tierCopy) {
    const source = join(platformContent, 'authoring/tiers/plan.json')
    if (await sourceFile(platformContent, source)) candidates.push([source, join(archive, 'former-tier-mirror', 'plan.json')])
  }
  let moved = 0
  for (const [source, destination] of candidates) {
    if (!apply) continue
    await mkdir(dirname(destination), { recursive: true })
    if (!below(await realpath(ranker), await realpath(dirname(destination)))) throw new Error('The archive destination escaped Ranker.')
    const before = sha(await readFile(source))
    await copyFile(source, destination, constants.COPYFILE_EXCL).catch(error => {
      if (error.code !== 'EEXIST') throw error
    })
    if (!await sourceFile(ranker, destination) || sha(await readFile(destination)) !== before ||
        sha(await readFile(source)) !== before) throw new Error('The archive copy failed verification. The source was kept.')
    await unlink(source)
    moved++
  }
  return { candidates: candidates.length, moved }
}

async function main() {
  const { values } = parseArgs({ options: { platform: { type: 'string' }, story: { type: 'string' }, apply: { type: 'boolean' },
    'legacy-tier-copy': { type: 'boolean' } } })
  console.log(JSON.stringify(await archiveLegacyHandoffs({ platform: values.platform, story: values.story, apply: values.apply, tierCopy: values['legacy-tier-copy'] })))
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main().catch(error => { console.error(error.message); process.exitCode = 1 })
}
