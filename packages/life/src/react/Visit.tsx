import { TIERS, type HeroineId, type PieceId } from '@luismlorenzana/uma-engine'
import { Picture } from '@luismlorenzana/uma-engine/react'
import { useEffect, useMemo, useState } from 'react'
import { bondOf, CHANNEL, choosePiece, eveningWith, freeTonight, hasTier, isHeld, knowsHer, mayMeet, moodOf, nextWith, readingOf, sinceBirthday, skyOf, spotOf, TUNINGS, waysFor, whereIs, type Plan, type VisitKind, type Way } from '../index.js'
import { Beads, FACES, Lights, Said } from './bits.js'
import { piecesOf, say, variant, type Life } from './life.js'
import { Hull, Wave } from './Ship.js'
import { Hand } from './plays/Hand.js'
import { useMoments } from './sound.js'

/** One visit: what you see, how you come to her, and what it gives (LF8 to LF10). */
export function Visit({ it, her, to, onDone }: { it: Life; her: HeroineId; /** Uma Quest: the town you're walking to together. */ to?: string | undefined; onDone: () => void }) {
  const { game, name, act, play, library, trouble, story } = it, state = it.state!, moment = useMoments()
  const sky = useMemo(() => skyOf(state, game), [state, game]), { refresh } = it, met = !!bondOf(state, her).tier
  useEffect(() => { if (met) refresh(her) }, [met, refresh, her])
  // Today's mood and ways, fixed as you walk in.
  const [now] = useState(() => ({ mood: moodOf(sky, her, state.day), ways: waysFor(sky, her, state.day), reading: readingOf(state, her), at: to ? { heroine: her, area: to, spot: 'the-road', doing: 'free' as const } : whereIs(sky, her, state.day, state.part), bar: bondOf(state, her).bar }))
  // Down a line, you see her and she only hears you (LF29).
  const call_ = now.at.area === CHANNEL, words = it.wordsFor(her), friend = isHeld(state.cast, her), on = game === 'cyberpunk' ? (call_ ? 'air' as const : 'ship' as const) : undefined
  const [done, setDone] = useState<{ as: VisitKind; way?: Way; piece?: PieceId | undefined; first: boolean }>()
  const [helping, setHelping] = useState(false)
  const bond = bondOf(state, her), next = nextWith(state, game, her), tier = bond.tier, spot = spotOf(game, now.at.spot)
  const sees = it.tell(her, now.mood), names = { her: name(her) }, told = tier && hasTier(tier, 'dating'), landed = !!done && !!state.last?.landed

  const table = spot?.table && now.at.doing !== 'work'
  const company = useMemo(() => to ? [] : Object.keys(state.bonds).filter((id) => id !== her && bondOf(state, id).tier && !state.visited.includes(id) && whereIs(sky, id, state.day, state.part).spot === now.at.spot && whereIs(sky, id, state.day, state.part).area === now.at.area).reduce<HeroineId[]>((at, id) => (at.length < 2 && mayMeet(state, game, [her, ...at, id]) ? [...at, id] : at), []), []) // eslint-disable-line react-hooks/exhaustive-deps -- who was there as you walked in

  const call = async (as: VisitKind, way?: Way) => {
    const pieces = as === 'talk' || as === 'hand' || as === 'outing' ? await talks() : as === 'eat' ? await piecesOf(library, her, 'meal', on) : []
    const piece = choosePiece(state, pieces), first = bond.bar === 0
    if (!act({ type: 'life/visit', with: as === 'eat' ? [her, ...company] : [her], as, ...(way && { way }), ...(piece && { piece }), ...(to && { to }) })) return
    if (as === 'meet') { if (!await play(`heroine/${her}/met`, her)) onDone(); return }
    if (as === 'road') { if (!await play(`heroine/${her}/${next!.step}`, her)) onDone(); return }
    if (as === 'birthday') {
      const late = sinceBirthday(game, her, state.day) > 0 && await play(`heroine/${her}/late-birthday`, her)
      if (!late && !await play(`heroine/${her}/birthday`, her)) setDone({ as, first })
      return
    }
    setDone({ as, first, ...(way && { way }), piece })
  }
  /** Talks for the tier you're in, and the older ones once you've heard those. */
  const talks = async () => {
    const mine = await piecesOf(library, her, `talk/${tier}`, on)
    if (mine.some((id) => !state.heard[id])) return mine
    return (await Promise.all(TIERS.filter((t) => hasTier(tier, t)).map((t) => piecesOf(library, her, `talk/${t}`, on)))).flat()
  }
  useEffect(() => { if (done) moment(landed ? 'visit-lands' : 'visit-fine') }, [done]) // eslint-disable-line react-hooks/exhaustive-deps -- once, as it lands
  const onward = async () => {
    if (done?.first && !state.taught.includes('bar')) act({ type: 'life/taught', word: 'bar' })
    if (!done?.piece || !await play(done.piece, her)) onDone()
  }

  const back = <Picture slot={{ kind: 'place', subject: now.at.spot, look: call_ || state.part === 'evening' ? 'night' : 'day' }} className="ul-place" />
  if (helping) return <Hand it={it} her={her} back={back} onDone={() => { setHelping(false); void call('hand', now.ways.find((w) => w === 'hand') ?? now.ways[0]) }} onLeave={() => setHelping(false)} />

  const tonight: Plan['as'] | undefined = state.plans.some((p) => p.day === state.day) || !tier || !freeTonight(state, game).includes(her) ? undefined : eveningWith(state, her)
  const birthday = tier && hasTier(tier, 'friend') && sinceBirthday(game, her, state.day) <= TUNINGS[game].lateBirthday && (bond.birthday ?? 0) < Math.ceil(state.day / 120) && sinceBirthday(game, her, state.day) < state.day
  const known = now.reading !== 'tell' || !!done
  const face = done ? (landed ? 'laughing' : 'happy') : tier ? FACES[now.mood] : 'neutral'
  return (
    <section className="ul-visit" data-landed={landed || undefined} data-call={call_ || undefined} data-done={!!done || undefined}>
      {back}<div className="ul-warm" aria-hidden />
      {call_ && <div className="ul-far-side" aria-hidden><Hull far lit={new Set(Object.values(state.bonds).some((b) => b.aboard) || done?.as === 'eat' ? ['mess'] : [])} /></div>}
      {call_ && <Wave live />}
      <Picture slot={{ kind: 'portrait', subject: her, mood: landed && now.mood === 'worn-out' && !friend ? 'tender' : face }} className="ul-her" alt={knowsHer(state, her) ? name(her) : ''} />

      <div className="ul-tell ul-paper">
        <p><Said>{tier && told && !done ? sees.told : variant(sees.see, her, state.day)}</Said></p>
        {tier && known && <span className="ul-mood" data-of={now.mood}>{words.moods[now.mood]}</span>}
        {tier && (now.reading === 'reason' || now.reading === 'told') && !done && <small><Said>{sees.why}</Said></small>}
      </div>
      <div className="ul-plate"><b>{knowsHer(state, her) ? name(her) : words.acts.who}</b><small>{to ? words.road!.to : spot?.name}</small>
        {tier && <Lights name={words.bar} bar={bond.bar} {...(done && { from: now.bar })} onLight={(n) => moment(`light-${n}`)} />}</div>

      {done ? (
        <button type="button" className="ul-after" autoFocus onClick={() => { void onward() }}>
          <p><Said>{say(done.as === 'eat' || done.as === 'hand' || done.as === 'outing' ? words.did[done.as] : landed ? words.landed[now.mood] : done.way ? words.fine[done.way] : words.landed.soft, names)}</Said></p>
          {done.first && !state.taught.includes('bar') && <p className="ul-teach"><b>{words.bar}</b><Said>{say(words.spark, names)}</Said></p>}
          <span className="ul-go">Go on</span>
        </button>
      ) : !tier ? (
        <div className="ul-ways" data-one><button type="button" autoFocus onClick={() => { void call('meet') }}><small>{knowsHer(state, her) ? words.acts.there : words.acts.new}</small>{words.acts.hello}</button></div>
      ) : (
        <>
          <div className="ul-also">
            {next?.ready && <button type="button" className="ul-road" onClick={() => { void call('road') }}><i className="ul-dot" data-of="way" />{say('{her} has {what}', { ...names, what: words.steps[next.step] })}</button>}
            {birthday && <button type="button" onClick={() => { void call('birthday') }}>{words.acts.happy}</button>}
            {table && <button type="button" onClick={() => { void call('eat', now.ways[0]) }}>{words.acts.eat}{company.length > 0 && <small> with {company.map(name).join(' and ')}</small>}</button>}
            {now.at.doing === 'work' && <button type="button" onClick={() => { moment('play-tick'); setHelping(true) }}>{words.acts.hand}</button>}
            {!to && !friend && state.visitsLeft === TUNINGS[game].visits && <button type="button" onClick={() => { void call('outing') }}>{words.acts.outing}</button>}
            {tonight && <button type="button" onClick={() => { if (act({ type: 'life/plan', plan: { day: state.day, heroine: her, as: tonight } })) moment('plan-pin') }}>{tonight === 'supper' ? words.acts.supper : words.acts.tonight}</button>}
          </div>
          <div className="ul-ways">{now.ways.map((way) => <button key={way} type="button" onClick={() => { void call('talk', way) }}><small>{words.ways[way].name}</small><Said>{variant(words.ways[way].say, her, state.day, way)}</Said></button>)}</div>
          <button type="button" className="ul-back" onClick={onDone} aria-label={words.acts.leave}>‹</button>
        </>
      )}
      {!done && next && !next.ready && tier && <p className="ul-next"><Beads done={next.done} of={next.of} />{next.waits ? words.waits[next.waits] : say('then {what}', { what: words.steps[next.step] })}</p>}
      {trouble && !story?.run && <p className="ul-trouble" role="alert">{trouble}</p>}
    </section>
  )
}
