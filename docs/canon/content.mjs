// Where the private story tree is (UC59). The canon lives here, in uma-platform/docs/canon/; the books it checks and
// writes fronts for live in uma-story-authoring/content/, which is never in git.
//   UMA_STORY_CONTENT   names the folder outright (a worktree outside the workspace needs it)
//   otherwise           the nearest uma-story-authoring/content beside this checkout or above it
import { existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const here = dirname(fileURLToPath(import.meta.url))

export function findContent() {
  if (process.env.UMA_STORY_CONTENT) return resolve(process.env.UMA_STORY_CONTENT)
  for (let dir = resolve(here, '..', '..'); ; dir = dirname(dir)) {
    const at = join(dirname(dir), 'uma-story-authoring', 'content')
    if (existsSync(at)) return at
    if (dirname(dir) === dir) return null
  }
}

/** The story tree, or a clear stop: every tool but build.mjs needs it. */
export function storyContent() {
  const at = findContent()
  if (at && existsSync(at)) return at
  console.error('The private story tree was not found. Set UMA_STORY_CONTENT to uma-story-authoring/content.')
  process.exit(2)
}
