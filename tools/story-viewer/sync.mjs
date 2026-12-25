// The story's one copy in the cloud: gs://uma-platform-content/uma-story/, which the Uma Platform app's /story page reads.
//   node tools/story-viewer/sync.mjs status            what differs between this folder and the bucket
//   node tools/story-viewer/sync.mjs pull [--dry-run]  bring the bucket's changes into this folder (made if missing)
//   node tools/story-viewer/sync.mjs push [--dry-run]  send this folder's changes, and the file list (manifest.json)
//   node tools/story-viewer/sync.mjs push --to <folder> write what push would send into a local folder instead
// Options: --story <folder> (default: UMA_STORY, else ../uma-story beside this repo), --force.
// What moves is in model.mjs: the books, the golden stories, the reports, the README and the verdicts. Verdicts changed
// on both sides merge item by item on pull. How a sync decides which way each file goes is in tools/sync/sync.mjs.
import { realpathSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { run } from '../sync/sync.mjs'
import { manifest, mergeReviews, storyAllowed, storyFiles } from './model.mjs'

const here = dirname(fileURLToPath(import.meta.url))

export const STORY = {
  name: 'story', command: 'tools/story-viewer/sync.mjs', readme: 'tools/story-viewer/README.md',
  bucket: 'gs://uma-platform-content/uma-story', state: '.story-sync.json',
  folder: join(here, '..', '..', '..', 'uma-story'), flag: '--story', env: 'UMA_STORY',
  files: storyFiles, allowed: storyAllowed, manifest, needs: 'README.md', reads: "The Uma Platform app's /story page",
  merge: { 'reviews.json': mergeReviews },
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) run(STORY)
