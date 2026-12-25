// Where the private story tree is. The canon's tools live here, in uma-platform/docs/canon/; the books they check and
// write fronts for live in the story's home, uma-story/books/ beside this checkout (never in git), pulled from its bucket
// with tools/story-viewer/sync.mjs.
//   UMA_STORY_CONTENT   names the books folder outright (a worktree outside the workspace needs it)
//   otherwise           the nearest uma-story/books beside this checkout or above it
import { existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const here = dirname(fileURLToPath(import.meta.url))

export function findContent() {
  if (process.env.UMA_STORY_CONTENT) return resolve(process.env.UMA_STORY_CONTENT)
  for (let dir = resolve(here, '..', '..'); ; dir = dirname(dir)) {
    const at = join(dirname(dir), 'uma-story', 'books')
    if (existsSync(at)) return at
    if (dirname(dir) === dir) return null
  }
}

/** The story tree, or a clear stop: every tool but build.mjs needs it. */
export function storyContent() {
  const at = findContent()
  if (at && existsSync(at)) return at
  console.error('The story\'s books were not found. Pull them (node tools/story-viewer/sync.mjs pull) or set UMA_STORY_CONTENT to uma-story/books.')
  process.exit(2)
}
