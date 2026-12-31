import { TIERS, type HeroineId, type PieceId } from '@luismlorenzana/uma-engine'
import { Picture } from '@luismlorenzana/uma-engine/react'
import { useEffect, useMemo, useState } from 'react'
import { bondOf, CHANNEL, choosePiece, dateOf, DAYS_A_YEAR, eveningWith, freeTonight, hasTier, itemOf, knowsHer, mayMeet, moodOf, nextWith, placeOf, plainName, readingOf, ringFor, ringsIn, sinceBirthday, skyOf, spotOf, STEPS, TUNINGS, waysFor, whereIs, wishOf, type Plan, type VisitKind, type Way } from '../index.js'
import { Beads, FACES, Lights, Said } from './bits.js'
import { piecesOf, say, variant, type Life } from './life.js'
import { Hull, Wave } from './Ship.js'
import { Hand } from './plays/Hand.js'
import { useMoments } from './sound.js'

/** One visit: what you see, how you come to her, and what it gives. */
export function Visit({ it, her, to, onDone, onLeave }: { it: Life; her: HeroineId; /** Uma Quest: the town you're walking to together. */ to?: string | undefined; onDone: () => void; onLeave: () => void }) {
  const { game, name, act, play, library, trouble, story } = it, state = it.state!, moment = useMoments()
  const sky = useMemo(() => skyOf(state, game), [state, game]), { refresh } = it, met = !!bondOf(state, her).tier
  useEffect(() => { if (met) refresh(her) }, [met, refresh, her])
  // Today's mood and ways, fixed as you walk in.
  const [now] = useState(() => ({ mood: moodOf(sky, her, state.day), ways: waysFor(sky, her, state.day), reading: readingOf(state, her), at: to ? { heroine: her, area: to, spot: 'the-road', doing: 'free' as const } : placeOf(state, game, her), bar: bondOf(state, her).bar }))
  // Down a line, you see her and she only hears you.
  const call_ = now.at.area === CHANNEL, words = it.wordsFor(her), on = game === 'cyberpunk' ? (call_ ? 'air' as const : 'ship' as const) : undefined
  const [done, setDone] = useState<{ as: VisitKind; way?: Way; piece?: PieceId | undefined; first: boolean; gift?: string }>()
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
      // Both are set in a room with her in it, so on the channel it's just you, a cake and a click.
      const names = sinceBirthday(game, her, state.day) > 0 ? ['late-birthday', 'birthday'] : ['birthday']
      for (const name of names) if ((await piecesOf(library, her, name, on)).includes(`heroine/${her}/${name}`) && await play(`heroine/${her}/${name}`, her)) return
      setDone({ as, first })
      return
    }
    setDone({ as, first, ...(way && { way }), piece })
  }
  /** Talks for the tier you're in, and the older ones once you've heard those. */
  const talks = async () => {
    // Each season has a piece of its own, once a year, and life after her ending has a few.
    const { season, day } = dateOf(game, state.day), now_ = hasTier(tier, 'friend') ? (await piecesOf(library, her, 'season', on)).filter((id) => id.endsWith(`/season/${season + 1}`) && state.day - (state.heard[id] ?? -DAYS_A_YEAR) >= day) : []
    if (now_.length) return now_
    const after = bond.steps >= STEPS.length ? (await piecesOf(library, her, 'after', on)).filter((id) => !state.heard[id]) : []
    if (after.length) return after
    const mine = await piecesOf(library, her, `talk/${tier}`, on)
    if (mine.some((id) => !state.heard[id])) return mine
    return (await Promise.all(TIERS.filter((t) => hasTier(tier, t)).map((t) => piecesOf(library, her, `talk/${t}`, on)))).flat()
  }
  useEffect(() => { if (done) moment(landed ? 'visit-lands' : 'visit-fine') }, [done]) // eslint-disable-line react-hooks/exhaustive-deps -- once, as it lands
  const onward = async () => {
    if (done?.first && !state.taught.includes('bar')) act({ type: 'life/taught', word: 'bar' })
    if (!done?.piece || !await play(done.piece, her)) onDone()
  }

  // Something in your pocket that's hers by rights, or something you made, or failing that, anything you'd part with; and a piece
  // of jewellery, if you carry one (pillars.md, B1, B4).
  const wish = wishOf(game, state.seed, her), open = tier && !done && !call_ && (bond.gift === undefined || state.day - bond.gift >= TUNINGS[game].giftEvery || sinceBirthday(game, her, state.day) === 0)
  const pocket = open ? [...state.pocket.filter((gift) => itemOf(gift).kind === 'gift' && (gift === wish || !Object.keys(state.bonds).some((id) => id !== her && bondOf(state, id).tier && state.cast[id] && wishOf(game, state.seed, id) === gift && !state.keepsakes.some((k) => k.to === id && k.gift === gift))))
    .sort((a, b) => Number(b === wish) - Number(a === wish) || Number(itemOf(b).crafted) - Number(itemOf(a).crafted)).slice(0, 1), ...state.pocket.filter((gift) => itemOf(gift).kind === 'jewellery').slice(0, 1)] : []
  // Her ring, once she's asked and before the wedding (B3), and what the wedding waits for without one.
  const promise = state.promises?.[her], ring = tier && !done && !call_ && promise && !promise.married && !promise.ring ? ringsIn(state.pocket)[0] : undefined
  const wedding = next?.ready && next.step === 'true-love' && !ringFor(state, her)
  /** What a thing is called: the game's word for it, or its own name. */
  const what = (gift: string) => words.gifts[gift] ?? words.gifts[itemOf(gift).name] ?? `the ${plainName(itemOf(gift).name).toLowerCase()}`
  const give = async (gift: string) => {
    const piece = choosePiece(state, await piecesOf(library, her, 'gift', on)), first = bond.bar === 0
    if (!act({ type: 'life/give', gift, to: her, ...(piece && { piece }) })) return
    if (!act({ type: 'life/visit', with: [her], as: 'talk', ...(to && { to }) })) return
    moment('gift'); setDone({ as: 'talk', piece, first, gift })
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
      <Picture slot={{ kind: 'portrait', subject: her, mood: landed && now.mood === 'worn-out' ? 'tender' : face }} className="ul-her" alt={knowsHer(state, her) ? name(her) : ''} />

      <div className="ul-tell ul-paper">
        <p><Said>{tier && told && !done ? sees.told : variant(sees.see, her, state.day)}</Said></p>
        {tier && known && <span className="ul-mood" data-of={now.mood}>{words.moods[now.mood]}</span>}
        {tier && (now.reading === 'reason' || now.reading === 'told') && !done && <small><Said>{sees.why}</Said></small>}
      </div>
      <div className="ul-plate"><b>{knowsHer(state, her) ? name(her) : words.acts.who}</b><small>{to ? words.road!.to : spot && it.placeName(spot.id)}</small>
        {tier && <Lights name={words.bar} bar={bond.bar} {...(done && { from: now.bar })} onLight={(n) => moment(`light-${n}`)} />}</div>

      {done ? (
        <button type="button" className="ul-after" autoFocus onClick={() => { void onward() }}>
          <p><Said>{say(done.gift ? itemOf(done.gift).kind === 'ring' ? words.gift.ringed : variant(done.gift === wish || itemOf(done.gift).crafted ? words.gift.loved : words.gift.liked, her, state.day) : done.as === 'eat' || done.as === 'hand' || done.as === 'outing' || done.as === 'birthday' ? words.did[done.as] : variant(landed ? words.landed[now.mood] : words.fine[done.way ?? 'quiet'], her, state.day), names)}</Said></p>
          <Extras it={it} />
          {done.first && !state.taught.includes('bar') && <p className="ul-teach"><b>{words.bar}</b><Said>{say(words.spark, names)}</Said></p>}
          <span className="ul-go">Go on</span>
        </button>
      ) : !tier ? (
        <div className="ul-ways" data-one><button type="button" autoFocus onClick={() => { void call('meet') }}><small>{knowsHer(state, her) ? words.acts.there : words.acts.new}</small>{words.acts.hello}</button></div>
      ) : (
        <>
          <div className="ul-do">
          {!done && next && !next.ready && tier && <p className="ul-next"><Beads done={next.done} of={next.of} />{next.waits ? words.waits[next.waits] : say('then {what}', { what: words.steps[next.step] })}</p>}
          {!done && wedding && <p className="ul-next" data-waits="ring"><Beads done={next.done} of={next.of} />{words.waits.ring}</p>}
          <div className="ul-also">
            {next?.ready && !wedding && <button type="button" className="ul-road" onClick={() => { void call('road') }}><i className="ul-dot" data-of="way" />{say('{her} has {what}', { ...names, what: words.steps[next.step] })}</button>}
            {birthday && <button type="button" onClick={() => { void call('birthday') }}>{words.acts.happy}</button>}
            {table && <button type="button" onClick={() => { void call('eat', now.ways[0]) }}>{words.acts.eat}{company.length > 0 && <small> with {company.map(name).join(' and ')}</small>}</button>}
            {now.at.doing === 'work' && <button type="button" onClick={() => { moment('play-tick'); setHelping(true) }}>{words.acts.hand}</button>}
            {!to && state.visitsLeft === TUNINGS[game].visits && <button type="button" onClick={() => { void call('outing') }}>{words.acts.outing}</button>}
            {pocket.map((gift) => <button key={gift} type="button" className="ul-give" onClick={() => { void give(gift) }}>{say(words.gift.give, { what: what(gift) })}</button>)}
            {ring && <button type="button" className="ul-give" data-ring onClick={() => { void give(ring) }}>{words.gift.ring}</button>}
            {state.plans.some((p) => p.day === state.day && p.heroine === her) && <span className="ul-pinned" role="status">{state.plans.some((p) => p.day === state.day && p.heroine === her && p.as === 'supper') ? words.supperTonight : words.evening.two}</span>}
            {tonight && <button type="button" onClick={() => { if (act({ type: 'life/plan', plan: { day: state.day, heroine: her, as: tonight } })) moment('plan-pin') }}>{tonight === 'supper' ? words.acts.supper : words.acts.tonight}</button>}
          </div>
          <div className="ul-ways">{now.ways.map((way) => <button key={way} type="button" onClick={() => { void call('talk', way) }}><small>{words.ways[way].name}</small><Said>{variant(words.ways[way].say, her, state.day, way)}</Said></button>)}</div>
          </div>
        </>
      )}
      {!done && <button type="button" className="ul-back" onClick={onLeave} aria-label={words.acts.leave}>‹</button>}
      {trouble && !story?.run && <p className="ul-trouble" role="alert">{trouble}</p>}
    </section>
  )
}

/** What else came of it: something in your pocket, a wager, a supper paid for. */
export function Extras({ it }: { it: Life }) {
  const { words, game } = it, state = it.state!, last = state.last
  if (!last) return null
  const wager = last.wager && words.wagers?.list[last.wager.n % words.wagers.list.length], her = last.with[0]!, names = { her: it.name(her) }
  const after = last.found && Object.keys(state.bonds).find((id) => bondOf(state, id).tier && state.cast[id] && wishOf(game, state.seed, id) === last.found && !state.keepsakes.some((k) => k.to === id && k.gift === last.found))
  return (
    <>
      {wager && <p className="ul-extra"><Said>{say(`${wager.bet} ${wager[last.wager!.owes]}`, names)}</Said></p>}
      {last.paid && words.wagers && <p className="ul-extra">{words.wagers.paid}</p>}
      {last.found && <p className="ul-extra" data-found><Said>{say(words.gift.found, { what: words.gifts[last.found] })}</Said>{after && ` ${say(words.gift.wants, { her: it.name(after) })}`}</p>}
    </>
  )
}
