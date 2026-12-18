import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { gcloud, mirror, REMOTE } from './lib.js'
import { buildQuestPortraitPack } from './quest-portrait-pack.js'

const usage = 'Pass the normal high-fantasy album folder and optionally --publish.'
const args = process.argv.slice(2)
const positional = args.filter((arg) => !arg.startsWith('--') && arg !== '')
if (positional.length !== 1 || args.some((arg) => arg.startsWith('--') && arg !== '--publish')) throw new Error(usage)
const requireApi = createRequire(new URL('../../../apps/api/package.json', import.meta.url))
const { renderRankerPortrait } = requireApi('./dist/apps/ranker/ranker.portraits.js') as {
  renderRankerPortrait: (png: Uint8Array, closeUp: true) => Promise<Uint8Array>
}
const { index, images } = await buildQuestPortraitPack(resolve(positional[0]!), renderRankerPortrait)
const indexPath = 'quest-portraits/index.json'
const indexBody = JSON.stringify(index, null, 2) + '\n'

for (const [path, bytes] of images) {
  const file = join(mirror, path)
  mkdirSync(dirname(file), { recursive: true })
  try { writeFileSync(file, bytes, { flag: 'wx' }) }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error
    if (!readFileSync(file).equals(bytes)) throw new Error('The stored Quest portrait did not match its name.')
  }
}
const localIndex = join(mirror, indexPath)
mkdirSync(dirname(localIndex), { recursive: true })
const staged = `${localIndex}.${process.pid}.tmp`
writeFileSync(staged, indexBody)
renameSync(staged, localIndex)

if (args.includes('--publish')) {
  const remoteIndex = `${REMOTE}/${indexPath}`
  const generation = gcloud(['objects', 'describe', remoteIndex, '--format=value(generation)'], { allowFail: true }).trim() || '0'
  for (const [path, bytes] of images) {
    const remote = `${REMOTE}/${path}`
    const expected = createHash('md5').update(bytes).digest('base64')
    const md5 = () => gcloud(['objects', 'describe', remote, '--format=value(md5_hash)'], { allowFail: true }).trim()
    if (!md5()) gcloud(['cp', '--if-generation-match=0', join(mirror, path), remote])
    if (md5() !== expected) throw new Error('A published Quest portrait failed verification.')
  }
  if (generation === '0' || gcloud(['cat', remoteIndex]).trim() !== indexBody.trim()) {
    gcloud(['cp', `--if-generation-match=${generation}`, localIndex, remoteIndex])
  }
  if (gcloud(['cat', remoteIndex]).trim() !== indexBody.trim()) throw new Error('The published Quest portrait index changed.')
}
console.log(`Verified ${index.portraits.length} approved Quest neutral portraits.`)
