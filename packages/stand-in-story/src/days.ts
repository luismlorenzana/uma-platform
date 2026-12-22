// The small pieces that make a day: how she is (`tell/<mood>`) and the street's news (`news/<n>`). They're lines, not scenes,
// so they have a format of their own, in `roads/<game>/9-days.lines`.
import type { News, Tell } from './contracts.ts'
import { RoadError } from './parse.ts'

export const DAY_MOODS = ['sunny', 'fired-up', 'worn-out', 'elsewhere', 'restless', 'soft'] as const
export const NEWS = 40
export const NEWS_DAYS = 4

export interface Days { tells: { id: string; line: number; data: Tell }[]; news: { id: string; line: number; data: News }[] }

export function parseDays(text: string, file: string): Days {
  const days: Days = { tells: [], news: [] }
  const blocks: { id: string; title: string; line: number; rows: string[] }[] = []
  text.split(/\r?\n/).forEach((raw, index) => {
    if (!raw.trim() || raw.startsWith('%')) return
    const head = /^# (\S+)(?: \| (.+))?$/.exec(raw)
    if (head) blocks.push({ id: head[1]!, title: head[2] ?? '', line: index + 1, rows: [] })
    else if (!blocks.length) throw new RoadError(file, index + 1, 'a line before the first piece')
    else blocks.at(-1)!.rows.push(raw.trim())
  })
  for (const { id, title, line, rows } of blocks) {
    if (id.startsWith('tell/')) {
      const after = (key: string) => rows.find((row) => row.startsWith(`${key}: `))?.slice(key.length + 2) ?? ''
      const see = rows.filter((row) => row.startsWith('- ')).map((row) => row.slice(2))
      if (see.length !== 2 || rows.length !== 4 || !after('why') || !after('told')) throw new RoadError(file, line, `${id} needs two "- " lines, a "why:" and a "told:"`)
      days.tells.push({ id, line, data: { see: [see[0]!, see[1]!], why: after('why'), told: after('told') } })
    } else if (id.startsWith('news/')) {
      if (!title || rows.length !== NEWS_DAYS) throw new RoadError(file, line, `${id} needs a title and ${NEWS_DAYS} days`)
      days.news.push({ id, line, data: { title, days: rows } })
    } else throw new RoadError(file, line, `${id} isn't a tell or a piece of news`)
  }
  return days
}
