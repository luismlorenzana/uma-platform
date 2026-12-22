// The numbers in docs/canon/pages/voice.md ("What a gate can measure"), counted. They catch a flat scene; they never
// prove a good one.
import type { Step } from './contracts.ts'
import { walk } from './parse.ts'
import { TOKEN } from './tokens.ts'

export const words = (text: string): string[] =>
  text.replace(TOKEN, 'Name').replace(/[*_]/g, '').split(/[\s—]+/).filter((word) => /[\p{L}\p{N}]/u.test(word))

export interface Measures {
  narration: number      // share of all words
  line: number           // the average spoken line, in words
  short: number          // spoken lines of eight words or fewer, as a share
  iCan: number           // spoken lines that open "I can", as a share
  spoken: number
  words: number
}

export function measure(scenes: readonly (readonly Step[])[]): Measures {
  let narrated = 0, said = 0, spoken = 0, short = 0, iCan = 0
  for (const steps of scenes) for (const step of walk(steps)) {
    if ('narrate' in step) narrated += words(step.narrate).length
    if (!('say' in step)) continue
    const count = words(step.line).length
    said += count; spoken++
    if (count <= 8) short++
    if (/^i can\b/i.test(step.line)) iCan++
  }
  const total = narrated + said
  const share = (part: number, whole: number) => (whole ? part / whole : 0)
  return { narration: share(narrated, total), line: share(said, spoken), short: share(short, spoken), iCan: share(iCan, spoken), spoken, words: total }
}

/** Words on the longest path: what one player reads. */
export function longest(steps: readonly Step[]): number {
  let total = 0
  for (const step of steps) {
    if ('narrate' in step) total += words(step.narrate).length
    else if ('say' in step) total += words(step.line).length
    else if ('choice' in step) total += Math.max(0, ...step.options.map((option) => longest(option.then ?? [])))
    else if ('when' in step) total += Math.max(longest(step.then), longest(step.else ?? []))
  }
  return total
}

/** Voice rule 3: no three spoken lines in a row within three words of each other. A burst of very short lines is an
 *  exchange, not a flat patch (voice.md's own model has one), so the longest must pass six words to count. */
export function flatRuns(steps: readonly Step[]): string[] {
  const found: string[] = []
  const run = (list: readonly Step[]) => {
    let last: { count: number; line: string }[] = []
    for (const step of list) {
      if ('say' in step) {
        last = [...last, { count: words(step.line).length, line: step.line }].slice(-3)
        const counts = last.map((entry) => entry.count)
        const most = Math.max(...counts)
        if (last.length === 3 && most > 6 && most - Math.min(...counts) <= 3) found.push(`${counts.join('/')} "${last[2]!.line}"`)
      } else if ('choice' in step) { for (const option of step.options) run(option.then ?? []); last = [] }
      else if ('when' in step) { run(step.then); run(step.else ?? []); last = [] }
    }
  }
  run(steps)
  return found
}

/** Four-word phrases said more than `most` times, across a whole road. */
export function repeats(scenes: readonly (readonly Step[])[], most: number): { phrase: string; count: number }[] {
  const counts = new Map<string, number>()
  for (const steps of scenes) for (const step of walk(steps)) {
    const text = 'say' in step ? step.line : 'narrate' in step ? step.narrate : ''
    const list = words(text).map((word) => word.toLowerCase().replace(/[^\p{L}\p{N}']/gu, ''))
    for (let i = 0; i + 4 <= list.length; i++) {
      const phrase = list.slice(i, i + 4).join(' ')
      counts.set(phrase, (counts.get(phrase) ?? 0) + 1)
    }
  }
  return [...counts].filter(([, count]) => count > most).map(([phrase, count]) => ({ phrase, count })).sort((a, b) => b.count - a.count)
}

/** Words on the longest path before the first step of a kind, or all of them when there is none. */
export function before(steps: readonly Step[], kind: 'choice' | 'battle'): number {
  const at = steps.findIndex((step) => kind in step)
  return longest(at < 0 ? steps : steps.slice(0, at))
}
