// `pnpm roster:pull`: the canon roster feed, from the app's bucket into this computer's content folder, for Story and Art
// Authoring. It holds soul IDs, canon names, placements, parties and the games' release bindings.
import { mkdir, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { bucketURL, cloudClient, query } from '../storage/cloud.mjs'

const destination = fileURLToPath(new URL('../../content/authoring/neutral-roster', import.meta.url))
const cloud = cloudClient()
const feeds = await Promise.all(['v2.json', 'editions-v2.json'].map(async name => {
  const bytes = Buffer.from(await cloud(query(bucketURL('uma-platform-content') + '/o/' + encodeURIComponent('neutral-roster/' + name),
    { alt: 'media' }), { binary: true }))
  const { schemaVersion, rosterRevision, placementRevision } = JSON.parse(bytes)
  if (schemaVersion !== 1 || !rosterRevision || !placementRevision) throw new Error(name + ' is not a roster feed.')
  return { name, bytes, rosterRevision, placementRevision }
}))
await mkdir(destination, { recursive: true })
for (const { name, bytes } of feeds) {
  const file = join(destination, name)
  await writeFile(file + '.partial', bytes)
  await rename(file + '.partial', file)
}
console.log(`Pulled the canon roster into ${destination} (roster ${feeds[0].rosterRevision}, placement ${feeds[0].placementRevision}).`)
