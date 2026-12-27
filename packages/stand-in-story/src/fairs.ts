// A festival's own seven stalls and its one thing at dusk, `fair/<festival>`, in the shape Life plays (its `calendar.ts`). They're small
// lines and not a scene, so they have a file of their own: `golden/<game>/fairs.lines`. The format is in README.md.
import type { Fairground } from './contracts.ts'
import { RoadError } from './parse.ts'

/** As many stalls as Life sets out. You get to four of them in a day. */
export const FAIR_STALLS = 7
export const FAIR_PICKS = 3
export interface Fair { id: string; line: number; data: Fairground }

const PARTS = ['go', 'line', 'ask', 'then'] as const
export function parseFairs(text: string, file: string): Fair[] {
  const fairs: Fair[] = [], blocks: { id: string; line: number; rows: { text: string; line: number }[] }[] = []
  text.split(/\r?\n/).forEach((raw, index) => {
    if (!raw.trim() || raw.startsWith('%')) return
    const head = /^# (\S+)(?: \| .+)?$/.exec(raw)
    if (head) blocks.push({ id: head[1]!, line: index + 1, rows: [] })
    else if (!blocks.length) throw new RoadError(file, index + 1, 'a line before the first festival')
    else blocks.at(-1)!.rows.push({ text: raw.trim(), line: index + 1 })
  })
  for (const { id, line, rows } of blocks) {
    if (!/^fair\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) throw new RoadError(file, line, `${id} isn't a festival's: it's "# fair/<festival>"`)
    const stalls: [string, string, string][] = [], picks: string[] = [], said = new Map<string, string>()
    for (const row of rows) {
      if (row.text.startsWith('- ')) {
        const parts = row.text.slice(2).split(' | ').map((part) => part.trim())
        if (parts.length !== 3 || parts.some((part) => !part)) throw new RoadError(file, row.line, 'a stall needs "- its name | with whoever you’re with | by yourself"')
        stalls.push(parts as [string, string, string])
        continue
      }
      const [, key, words] = /^([a-z]+): (.+)$/.exec(row.text) ?? []
      if (key === 'pick') picks.push(words!)
      else if (key && (PARTS as readonly string[]).includes(key) && !said.has(key)) said.set(key, words!)
      else throw new RoadError(file, row.line, key && said.has(key) ? `${id} says "${key}:" twice` : `a festival has stalls ("- "), "go:", "line:", "ask:", three of "pick:" and "then:"`)
    }
    const gone = PARTS.find((part) => !said.has(part))
    if (gone) throw new RoadError(file, line, `${id} has no "${gone}:"`)
    fairs.push({ id, line, data: { stalls, dusk: { go: said.get('go')!, line: said.get('line')!, ask: said.get('ask')!, picks, then: said.get('then')! } } })
  }
  return fairs
}

/** Every line of one, with the names it may fill in and the most words it may have. */
export const fairLines = ({ data: { stalls, dusk } }: Fair): { text: string; most: number; tokens: readonly string[] }[] => [
  ...stalls.flatMap(([name, together, alone]) => [{ text: name, most: 5, tokens: [] }, { text: together, most: 30, tokens: ['her'] }, { text: alone, most: 30, tokens: ['met'] }]),
  { text: dusk.go, most: 6, tokens: [] }, { text: dusk.line, most: 45, tokens: [] }, { text: dusk.ask, most: 12, tokens: [] },
  ...dusk.picks.map((text) => ({ text, most: 10, tokens: ['a', 'b'] })), { text: dusk.then, most: 45, tokens: [] },
]
