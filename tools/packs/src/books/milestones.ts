import type { Scene, Step, Piece, Earned } from '@luismlorenzana/uma-engine'

const awards = new Map<string, Earned>([
  ['met', 'tier/met'], ['friend-1', 'tier/friend'], ['trusted', 'tier/trusted'],
  ['courtship', 'tier/dating'], ['true-love', 'tier/true-love'], ['ending', 'ending'],
])

/** A reviewed address identifies the step. Never transpose a bonus from a date, a nearby answer or the fallback. */
export interface Agreement { choice: string; yes: string; later: string }

export function milestone(key: string, scene: Scene, agreement?: Agreement): Scene {
  const payment = awards.get(key)
  if (!payment) {
    if (agreement) throw Error('Decision on an unrelated step')
    return scene
  }
  if (key !== 'courtship' && key !== 'true-love') {
    if (agreement) throw Error('Unexpected decision on ordinary tier')
    return { ...scene, steps: [...scene.steps, { earn: payment }] }
  }
  if (!agreement || !agreement.choice || !agreement.yes || !agreement.later || agreement.yes === agreement.later)
    throw Error('Missing reviewed agreement')
  const ask = scene.steps.find(s => 'choice' in s && s.choice === agreement.choice)
  if (!ask || !('choice' in ask) || ask.options.length !== 2 || !ask.options.some(v => v.id === agreement.yes) ||
      !ask.options.some(v => v.id === agreement.later)) throw Error('Changed decision boundary')
  // Leave both arms, including the first response, exactly where they are. The engine applies this only at completion.
  const steps = scene.steps.map((s): Step => s === ask ? { ...ask, options: ask.options.map(o =>
    o.id === agreement.yes ? { ...o, then: [...(o.then ?? []), { earn: payment }] } : o) } : s)
  return { ...scene, steps }
}

export function grantSteps(pieces: ReadonlyMap<string, Piece>, agreements: ReadonlyMap<string, Agreement>) {
  const output = new Map(pieces)
  for (const [key, binding] of agreements) {
    if (!pieces.has(key) || !['courtship', 'true-love'].includes(key) || !binding) throw Error('Stray consent mapping')
  }
  for (const [name, piece] of pieces) {
    if (!awards.has(name)) continue
    if (piece.kind !== 'scene') throw Error('Milestone has no scene')
    output.set(name, { ...piece, data: milestone(name, piece.data as Scene, agreements.get(name)) })
  }
  return output
}
