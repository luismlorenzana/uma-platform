export interface DialogueFrame {
  path: string
  sha256: string
  bytes: number
  width: number
  height: number
}

export interface DialoguePortraitRequest {
  release: string
  actorId: string
  outfitId: string
  expressionId: string
  consumer: string
}

export interface DialoguePortraitOutfit extends Omit<DialoguePortraitRequest, 'expressionId'> {
  neutral: DialogueFrame
  expressions: Readonly<Record<string, DialogueFrame>>
  defaultNeutral?: true
}

export interface DialoguePortraitChoice {
  kind: 'expression' | 'outfit-neutral' | 'default-neutral'
  frame: DialogueFrame
}

const opaque = (id: unknown): id is string => typeof id === 'string' && id.length > 0 && id.length <= 128 &&
  /^[a-z0-9][a-z0-9._:-]*$/.test(id)

export function validDialogueFrame(frame: DialogueFrame): boolean {
  return !!frame && typeof frame.path === 'string' && frame.path.length <= 300 &&
    /^[a-zA-Z0-9][a-zA-Z0-9/._-]*$/.test(frame.path) &&
    frame.path.split('/').every(part => part && part !== '.' && part !== '..') &&
    /^[a-f0-9]{64}$/.test(frame.sha256) && [frame.bytes, frame.width, frame.height].every(n => Number.isSafeInteger(n) && n > 0) &&
    frame.bytes <= 20 * 1024 * 1024 && frame.width <= 8192 && frame.height <= 8192
}

const scope = ({ release, consumer, actorId }: Omit<DialoguePortraitRequest, 'expressionId' | 'outfitId'>) =>
  JSON.stringify([release, consumer, actorId])

/** Construct once per verified catalog. Native IDs and the authenticated byte reader belong to the caller. */
export function createDialoguePortraitResolver(rows: readonly DialoguePortraitOutfit[]) {
  const outfits = new Map<string, Map<string, DialoguePortraitOutfit>>()
  const defaults = new Map<string, DialogueFrame>()
  for (const row of rows) {
    if (![row.release, row.consumer, row.actorId, row.outfitId].every(opaque) || !validDialogueFrame(row.neutral) ||
        (row.defaultNeutral !== undefined && row.defaultNeutral !== true)) throw new Error('Invalid dialogue portrait outfit')
    for (const [expression, frame] of Object.entries(row.expressions)) {
      if (!opaque(expression) || expression === 'neutral' || !validDialogueFrame(frame) ||
          frame.width !== row.neutral.width || frame.height !== row.neutral.height) {
        throw new Error('Dialogue expression must use its approved Neutral frame')
      }
    }
    const id = scope(row)
    const group = outfits.get(id) ?? new Map<string, DialoguePortraitOutfit>()
    if (group.has(row.outfitId) || row.defaultNeutral && defaults.has(id)) throw new Error('Duplicate dialogue portrait binding')
    group.set(row.outfitId, row)
    outfits.set(id, group)
    if (row.defaultNeutral) defaults.set(id, row.neutral)
  }
  return (request: DialoguePortraitRequest): DialoguePortraitChoice[] => {
    const id = scope(request)
    const outfit = outfits.get(id)?.get(request.outfitId)
    const expression = outfit && Object.hasOwn(outfit.expressions, request.expressionId) ? outfit.expressions[request.expressionId] : undefined
    const fallback = defaults.get(id)
    const choices: DialoguePortraitChoice[] = []
    if (expression) choices.push({ kind: 'expression', frame: expression })
    if (outfit) choices.push({ kind: 'outfit-neutral', frame: outfit.neutral })
    if (fallback) choices.push({ kind: 'default-neutral', frame: fallback })
    const unique = new Set<string>()
    return choices.filter(({ frame }) => {
      const key = frame.sha256
      if (unique.has(key)) return false
      unique.add(key)
      return true
    })
  }
}

export type ReadDialogueFrame = (frame: DialogueFrame) => Promise<Uint8Array>

/** A stale swap cannot publish an image or continue through its fallback list. */
export async function loadDialogueFrame(choices: readonly DialoguePortraitChoice[], read: ReadDialogueFrame,
  open: (bytes: Uint8Array, frame: DialogueFrame) => Promise<string>, close: (url: string) => void, signal: AbortSignal) {
  for (const { frame } of choices) {
    if (signal.aborted) return
    try {
      const bytes = await read(frame)
      if (signal.aborted) return
      if (bytes.byteLength !== frame.bytes) continue
      const url = await open(bytes, frame)
      if (!signal.aborted) return url
      close(url)
      return
    } catch { /* The next approved frame or the native stand-in stays available. */ }
  }
}
