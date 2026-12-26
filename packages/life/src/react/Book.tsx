import type { HeroineId } from '@luismlorenzana/uma-engine'
import { Picture } from '@luismlorenzana/uma-engine/react'
import { useMemo, useState } from 'react'
import { areaOf, bondOf, freeTonight, lightsOf, moodOf, skyOf, whereIs } from '../index.js'
import { shuffled } from '../dice.js'
import { Album } from './Album.js'
import type { Life } from './life.js'
import { useMoments } from './sound.js'

const ASKS = ['Who’s free tonight?', 'Who’s nearby?', 'Who asked after me?', 'Who haven’t I seen lately?', 'Surprise me'] as const
/** Two hundred women, and questions instead of filters. Faces, never a list of names. */
export function Book({ it }: { it: Life }) {
  const { game, words, name, act, go, trouble } = it, state = it.state!, moment = useMoments(), sky = useMemo(() => skyOf(state, game), [state, game])
  const [album, setAlbum] = useState(false), [ask, setAsk] = useState(0), [typed, setTyped] = useState(''), [luck, setLuck] = useState(0)
  const all = Object.keys(state.cast).sort(), met = all.filter((id) => bondOf(state, id).tier), at = (id: HeroineId) => whereIs(sky, id, state.day, state.part)
  const list = useMemo(() => {
    const q = typed.trim().toLowerCase()
    if (q) return all.filter((id) => name(id).toLowerCase().includes(q))
    const unmet = shuffled(all.filter((id) => !bondOf(state, id).tier), state.seed, state.day, 'book')
    switch (ask) {
      case 0: return [...freeTonight(state, game), ...unmet]
      case 1: return [...met.filter((id) => at(id).area === (state.at ?? at(met[0] ?? all[0]!).area)), ...unmet.filter((id) => at(id).area === (state.at ?? at(met[0] ?? all[0]!).area))]
      case 2: return met.filter((id) => lightsOf(bondOf(state, id).bar) === 4 || moodOf(sky, id, state.day) === 'soft')
      case 3: return [...met].sort((a, b) => (bondOf(state, a).seen ?? 0) - (bondOf(state, b).seen ?? 0))
      default: return shuffled(all, state.seed, state.day, 'luck', luck).slice(0, 1)
    }
  }, [ask, typed, luck, state, game]) // eslint-disable-line react-hooks/exhaustive-deps -- the rest follows from these
  return (
    <section className="ul-book">
      <header><button type="button" className="ul-back" onClick={() => go('home')} aria-label="Back to the day">‹</button>
        <button type="button" aria-pressed={album && !typed} onClick={() => { moment('play-tick'); setTyped(''); setAlbum(true) }}>All of them</button>
        {ASKS.map((q, i) => <button key={q} type="button" aria-pressed={!album && ask === i && !typed} onClick={() => { moment('play-tick'); setTyped(''); setAlbum(false); setAsk(i); if (i === 4) setLuck(luck + 1) }}>{q}</button>)}<button type="button" onClick={() => go('journal')}>Journal</button></header>
      <div className="ul-find"><input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Or say a name" aria-label="Say a name" autoComplete="off" spellCheck={false} /><span>{met.length} you know · {all.length - met.length} still to meet</span></div>
      {album && !typed ? <Album it={it} /> : <div className="ul-wall">{list.slice(0, 40).map((id) => {
        const known = !!bondOf(state, id).tier, asked = state.asked === id, blank = !known && !!state.cast[id]!.unwritten
        return (
          <button key={id} type="button" className="ul-port" data-known={known || undefined} disabled={asked} onClick={() => { if (known || blank) { moment('visit-open'); go(`life/her/${id}`) } else if (act({ type: 'life/ask', heroine: id })) moment('plan-pin') }}>
            <Picture slot={{ kind: 'portrait', subject: id, mood: known ? 'happy' : 'neutral' }} />
            <span><b>{known || typed || blank ? name(id) : 'Someone'}</b><small>{asked ? 'She’ll be about tomorrow' : blank ? words.restricted.none : known ? it.tell(id, moodOf(sky, id, state.day)).see[0].replaceAll('*', '') : `Often in ${it.placeName(at(id).area)}. Ask around`}</small></span>
          </button>
        )
      })}{!list.length && <p>{typed ? 'Nobody by that name.' : 'Nobody just now. Ask something else.'}</p>}</div>}
      {trouble && <p className="ul-trouble" role="alert">{trouble}</p>}
    </section>
  )
}
