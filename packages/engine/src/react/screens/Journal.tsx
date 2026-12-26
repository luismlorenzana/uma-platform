import { useEffect, useMemo, useState } from 'react'
import type { Piece } from '../../pack.js'
import { fill } from '../../player.js'
import { readScene, skipTo } from '../../read.js'
import type { StoryState } from '../../story.js'
import { useGame } from '../context.js'
import { Picture } from '../picture.js'
import { Presenter } from '../Presenter.js'
import { ago } from '../road.js'
import { unstarred } from '../typing.js'
import { useWords } from './LiveScene.js'

/** Whose thread it is: a chapter's, or a scene's own. */
const chapterOf = (scene: string) => (/^(?:party|pair|home|story)\//.test(scene) ? scene.split('/').slice(0, scene.startsWith('story/') ? 2 : 3).join('/') : scene)

/** Everything played, newest first. Each one replays the version that was played. */
export function Journal() {
  const { state, session, person, go, back, save, config, dev } = useGame()
  const played = state<StoryState>('story')?.played ?? []
  /** A note says the player's name and hers, like any line. */
  const said = (text: string, heroine?: string) => (save ? unstarred(fill(text, save.player, { title: config.words.office, ...(heroine && { her: person(heroine)?.short ?? person(heroine)?.name ?? '' }) })) : text)
  // What's next, in the story's own words: the newest few, and only from scenes nothing newer has answered.
  const threads = played.filter((p, i) => p.note?.thread && !played.slice(i + 1).some((later) => chapterOf(later.scene) === chapterOf(p.scene))).slice(-3).reverse()
  const [titles, setTitles] = useState<Record<string, string>>({})
  useEffect(() => {
    let live = true
    void Promise.all(played.map(async (p) => [p.piece, (await session.played(p).catch(() => null))?.piece.data.title ?? ''] as const)).then((rows) => { if (live) setTitles(Object.fromEntries(rows)) })
    return () => { live = false }
  }, [session, played.length]) // eslint-disable-line react-hooks/exhaustive-deps -- a journal only grows
  return (
    <section className="ue-pick">
      <header><button type="button" className="ue-button" onClick={() => back()}>Back</button><h2>Journal</h2></header>
      {!played.length && <p>Scenes you finish are kept here, just as you played them.</p>}
      {threads.length > 0 && <ul className="ue-threads" aria-label="What’s next">{threads.map((p) => <li key={`${p.scene}:${p.when}`}>{said(p.note!.thread!, p.heroine)}</li>)}</ul>}
      <ul className="ue-journal">{played.map((p, i) => ({ p, i })).reverse().map(({ p, i }) => (
        <li key={i}><button type="button" onClick={() => go(`journal/${i}`)}>
          {p.heroine && <Picture slot={{ kind: 'expression', subject: p.heroine }} />}
          <span><b>{titles[p.piece] || '…'}</b>{p.note && <q>{said(p.note.line, p.heroine)}</q>}<small>{[p.earned.includes('ending') && 'Her ending', p.heroine && person(p.heroine)?.name, ago(p.when), dev && p.source === 'stand-in' && 'Stand-in story'].filter(Boolean).join(' · ')}</small></span>
        </button></li>))}</ul>
    </section>
  )
}

export function Replay({ n }: { n: number }) {
  const { state, session, go } = useGame()
  const row = state<StoryState>('story')?.played[n]
  const [found, setFound] = useState<{ piece: Piece<'scene'>; same: boolean } | null>()
  const [at, setAt] = useState(0)
  useEffect(() => { let live = true; if (row) void session.played(row).then((f) => { if (live) setFound(f) }, () => { if (live) setFound(null) }); return () => { live = false } }, [session, row])
  const reading = useMemo(() => row && found ? readScene(found.piece.data, row.answers, row.heroine, (q) => row.asked[q]) : undefined, [row, found])
  const words = useWords(row?.heroine, found?.piece.data.place)
  if (!row || found === null) return <div className="ue-center"><p>This scene can’t be opened right now.</p><button type="button" className="ue-button" onClick={() => go('journal')}>Back to the Journal</button></div>
  if (!reading || !found) return <div className="ue-wait" role="status"><i /></div>
  const move = (to: number) => { if (to >= reading.beats.length) go('journal'); else setAt(Math.max(0, to)) }
  return <Presenter reading={reading} at={at} title={found.piece.data.title} heroine={row.heroine} words={words} mode="replay" maySkip
    onNext={() => move(at + 1)} onBack={() => move(at - 1)} onSkip={() => { const to = skipTo(reading, at); move(to === at ? at + 1 : to) }} onAnswer={() => move(at + 1)} onLeave={() => go('journal')} />
}
