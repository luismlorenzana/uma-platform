// The review's words as they read in its docs: bold, code, emphasis and links, from inline Markdown. Built as React
// elements, never as HTML, so nothing in a doc can add markup to the page. Only http(s) links become links.
import type { ReactNode } from 'react'

const TOKEN = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)|`([^`]+)`|(?<![\w*])\*(?!\s)([^*]+?)\*(?![\w*])|(?<![\w_])_(?!\s)([^_]+?)_(?![\w_])/g

export function inline(text: string, key = 'i'): ReactNode[] {
  const out: ReactNode[] = []
  let last = 0, n = 0
  for (const m of text.matchAll(TOKEN)) {
    if (m.index > last) out.push(text.slice(last, m.index))
    const k = `${key}.${n++}`
    if (m[1] !== undefined) out.push(<strong key={k} className="font-semibold text-ink">{inline(m[1], k)}</strong>)
    else if (m[2] !== undefined) {
      const href = m[3]!
      out.push(/^https?:\/\//.test(href)
        ? <a key={k} href={href} target="_blank" rel="noreferrer" className="font-medium text-ink underline decoration-hairline-strong underline-offset-2 hover:decoration-accent">{inline(m[2], k)}</a>
        : <span key={k}>{inline(m[2], k)}</span>)
    } else if (m[4] !== undefined) out.push(<code key={k} className="rounded-xs bg-sunken px-1 text-[0.92em]">{m[4]}</code>)
    else out.push(<em key={k}>{inline((m[5] ?? m[6])!, k)}</em>)
    last = m.index + m[0].length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

/** A line of a doc's words, with its Markdown drawn. */
export function Inline({ text }: { text: string }) {
  return <>{inline(text)}</>
}
