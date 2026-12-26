import type { HeroineId, Party } from '@luismlorenzana/uma-engine'
import { useEffect, useMemo, useRef, useState } from 'react'
import { bondOf, hasTier } from '../index.js'
import { Face } from './bits.js'
import { say, type Life } from './life.js'
import { useMoments } from './sound.js'

/** Everybody there is, five by five, in the order they join the story. A name is there once you've met her. */
export function Album({ it }: { it: Life }) {
  const { state } = it, parties = useMemo(() => {
    const fives = new Map<number, HeroineId[]>()
    for (const [id, { party }] of Object.entries(state!.cast)) if (party !== undefined) fives.set(party, [...fives.get(party) ?? [], id])
    return [...fives].sort(([a], [b]) => a - b)
  }, [state])
  return <ul className="ul-album">{parties.map(([n, five]) => <Five key={n} it={it} n={n} five={five} />)}</ul>
}

/** One party. Its pictures and its name are read once it's near the screen: there are forty. */
function Five({ it, n, five }: { it: Life; n: number; five: HeroineId[] }) {
  const { library, words, name, go } = it, state = it.state!, moment = useMoments(), row = useRef<HTMLLIElement>(null)
  const [near, setNear] = useState(typeof IntersectionObserver === 'undefined'), [party, setParty] = useState<Party>()
  useEffect(() => {
    if (near || !row.current) return
    const seen = new IntersectionObserver((rows) => { if (rows.some((r) => r.isIntersecting)) setNear(true) }, { rootMargin: '240px' })
    seen.observe(row.current)
    return () => seen.disconnect()
  }, [near])
  useEffect(() => { let here = true; if (near) void library.find(`party/${n}`, 'party').then((p) => { if (here) setParty(p?.data) }, () => undefined); return () => { here = false } }, [near, library, n])
  // The one who leads is first, once the pack's said who that is.
  const order = party ? party.members.filter((id) => five.includes(id)) : [...five].sort(), met = five.filter((id) => bondOf(state, id).tier).length
  return (
    <li ref={row} data-party={n}>
      <div><b>{party?.name ?? say(words.five, { n: String(n) })}</b><small>{party?.name && `${say(words.five, { n: String(n) })} · `}{met ? `${met} of ${five.length} met` : 'Not met yet'}</small></div>
      {near && order.map((id) => {
        const known = !!bondOf(state, id).tier
        return <button key={id} type="button" data-known={known || undefined} aria-label={known ? name(id) : `Somebody in ${party?.name ?? say(words.five, { n: String(n) })}`} onClick={() => { moment('visit-open'); go(`life/her/${id}`) }}>
          <Face id={id} size={3.7} faint={!known} lit={hasTier(bondOf(state, id).tier, 'dating')} /><small>{known ? name(id) : '?'}</small></button>
      })}
    </li>
  )
}
