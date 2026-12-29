import { ANYONE, type Chapter, type Piece, type Scene, type Step } from '@luismlorenzana/uma-engine'
import type { BookContext, Released } from '../books.ts'

export function manuscript<T>(file: Released): T {
  let value: unknown
  try {
    value = JSON.parse(file.text)
  } catch {
    throw new Error(`${file.path}: expected UTF-8 JSON`)
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('Invalid book record')
  // The release receipt hashes the complete file, including its editorial header.
  if (!('schemaVersion' in value) && !('header' in value)) return value as T
  if (!('schemaVersion' in value) || value.schemaVersion !== 1 || !('header' in value) || !value.header || typeof value.header !== 'object' ||
      !('body' in value) || !value.body || typeof value.body !== 'object' || Array.isArray(value.body)) {
    throw Error('Invalid book envelope or unsupported version')
  }
  if (!('id' in value.header) || value.header.id !== file.id) throw Error('Receipt and book header disagree')
  return value.body as T
}

export const authoredScene = (id: string, data: Scene): Piece<'scene'> => ({ id, kind: 'scene', source: 'authored', data })
export const authoredChapter = (id: string, data: Chapter): Piece<'chapter'> => ({ id, kind: 'chapter', source: 'authored', data })

export function note(journal: string, thread?: string): Step {
  return { note: journal, ...(thread && { thread }) }
}

export function scenePlace(context: BookContext, id: string): string {
  const fallback = id.startsWith('heroine/') ? `heroine/${ANYONE}/${id.split('/').slice(2).join('/')}` : id
  return context.scene(id)?.place ?? context.scene(fallback)?.place ?? 'here'
}

export const roadId = (who: string, suffix: string) => `heroine/${who}/${suffix}`

/** Include incidental speakers inside answer branches as well as the chapter's main cast. */
export function sceneCast(cast: readonly string[], steps: readonly Step[]): string[] {
  const people = new Set(cast)
  const include = (list: readonly Step[]): void => {
    for (const step of list) {
      if ('say' in step) people.add(step.say)
      else if ('choice' in step) step.options.forEach(({ then }) => include(then ?? []))
      else if ('when' in step) { include(step.then); include(step.else ?? []) }
      else if ('battle' in step) { include(step.won ?? []); include(step.lost ?? []) }
    }
  }
  include(steps)
  return [...people]
}
