// The canon roster feed: `neutral-roster/` in the app's bucket, or its local copy in dev. Story and Character Art read the
// same file, so both name and place every Heroine alike.
import { resolve } from 'node:path'
import { blobStore, type BlobStore } from './blob-store'

export const ROSTER_FILE = 'v2.json'

export const rosterFeed = (): BlobStore => blobStore({
  bucket: process.env.CONTENT_BUCKET, prefix: 'neutral-roster/',
  dir: resolve(process.cwd(), process.env.NEUTRAL_ROSTER_DIR ?? '../../content/authoring/neutral-roster'),
})
