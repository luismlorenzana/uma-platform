import { fill, perkPiece, TIERS, type HeroineId, type PerkName, type Tier } from '@luismlorenzana/uma-engine'
import { heroinesOf, Picture, useWords, workOf } from '@luismlorenzana/uma-engine/react'
import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { birthdayOf, bondOf, calendarOf, closeTo, COURTSHIP_LIMIT, isCourtshipRestricted, dateOf, eveningWith, freeTonight, hasTier, isOff, knowsHer, moodOf, nextWith, PERK_ORDER, perksOf, readingOf, skyOf, wishOf, tieOf, whereIs, areaOf, type LifeState } from '../index.js'
import { Beads, Face, FACES, Lights, Said } from './bits.js'
import { say, type Life } from './life.js'
import { useMoments } from './sound.js'

const LIFE_TABS = ['her', 'perks', 'road', 'ties'] as const
/** Her page: how is she today, what's next with her, when can I see her. No scrolling for any of it. */
export function Her({ it, her }: { it: Life; her: HeroineId }) {
  const { game, name, go, state: life, story, config, person, library, dev } = it, state = life!, sky = useMemo(() => skyOf(state, game), [state, game])
  const onLine = it.away(her), words = it.wordsFor(her), entry = state.cast[her]
  const bond = bondOf(state, her), next = nextWith(state, game, her), mood = moodOf(sky, her, state.day), reading = readingOf(state, her), at = whereIs(sky, her, state.day, state.part)
  const theirs = useMemo(() => config.extensions.flatMap((e) => e.heroineTabs ?? []).map((t) => ({ ...t, View: lazy(t.load) })), [config.extensions])
  useEffect(() => { if (bond.tier) it.refresh(her) }, [bond.tier, it.refresh, her]) // eslint-disable-line react-hooks/exhaustive-deps -- as her page opens
  const [tab, setTab] = useState<string>('her'), [standIn, setStandIn] = useState(false)
  useEffect(() => { void library.list(`heroine/${her}`).then((rows) => setStandIn(rows.some((r) => r.source === 'stand-in')), () => undefined) }, [library, her])
  const tier = bond.tier, perks = tier && perksOf(tier, bond.bar), known = tier && reading !== 'tell', { weekdays, seasons } = calendarOf(game)
  const played = story?.played.filter((p) => p.heroine === her) ?? [], booked = state.plans.find((p) => p.heroine === her), birthday = birthdayOf(game, her)
  const Extra = theirs.find((t) => t.id === tab), moment = useMoments()
  const tonight = tier && !state.evening && !state.plans.some((p) => p.day === state.day) && freeTonight(state, game).includes(her) ? eveningWith(state, her) : undefined
  const soon = tier && !tonight && !hasEveningLeft(state) && !state.plans.some((p) => p.day === state.day + 1) ? eveningWith(state, her) : undefined
  return (
    <section className="ul-page">
      <Picture slot={{ kind: 'place', subject: at.spot }} className="ul-place" /><div className="ul-warm" aria-hidden />
      <Picture slot={{ kind: 'portrait', subject: her, mood: known ? FACES[mood] : 'neutral' }} className="ul-page-her" alt={name(her)} />
      {dev && standIn && <span className="ue-mark ul-standin">Stand-in story</span>}
      <div className="ul-name"><h1>{knowsHer(state, her) || entry?.unwritten ? name(her) : 'Somebody new'}</h1><p>{[tier && config.words.tiers[tier], tier && workOf(person, her)].filter(Boolean).join(' · ')}</p>
        {tier && <Ladder tier={tier} ended={played.some((p) => p.earned.includes('ending'))} upTo={isCourtshipRestricted(state.cast, her) || library.restrictsCourtship(her) ? COURTSHIP_LIMIT : 'true-love'} names={config.words.tiers} />}</div>
      <div className="ul-tabs" role="tablist">{[...LIFE_TABS.map((id) => ({ id: id as string, title: { her: 'Her', perks: 'Perks', road: 'Road', ties: 'Ties' }[id] })), ...theirs].map((t) => <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}>{t.title}</button>)}
        <button type="button" onClick={() => go('home')} aria-label="Close">✕</button></div>
      <div className="ul-sheet">
        {tab === 'her' && !tier && entry?.unwritten && <div className="ul-unwritten"><b>{words.restricted.none}</b><p>{words.restricted.noneLine}</p></div>}
        {tab === 'her' && (tier || !entry?.unwritten) && <div className="ul-four">
          <div><small>Today</small><b>{known ? words.moods[mood] : 'Hard to say yet'}</b><p><Said>{!tier ? 'Ask her yourself.' : reading === 'reason' || reading === 'told' ? it.tell(her, mood).why : it.tell(her, mood).see[0]}</Said></p></div>
          <div><small>{words.bar}</small><Lights bar={bond.bar} name={words.bar} /><p>{perks && PERK_ORDER.some((p) => perks[p]) ? `${PERK_ORDER.filter((p) => perks[p]).length} of her perks lit` : bond.bar ? 'Good company. Nothing to light yet' : 'Resting'}{hasTier(tier, 'friend') && !state.keepsakes.some((k) => k.to === her && k.gift === wishOf(game, state.seed, her)) && <><br />{say(words.gift.after, { what: words.gifts[wishOf(game, state.seed, her)] })}</>}</p></div>
          <div><small>Next with her</small>{next && !tier ? <><b>{say(words.threads.first, { her: name(her) })}</b><p>{onLine ? 'Stay on the channel' : 'Go and find her'}</p></> : next ? <><b>{next.ready ? say('She has {what}', { what: words.steps[next.step] }) : words.steps[next.step]}</b><Beads done={next.done} of={next.of} />
            <p>{next.ready ? 'Go and find her' : next.waits ? words.waits[next.waits] : `${next.of - next.done} more time${next.of - next.done > 1 ? 's' : ''} together`}</p></> : entry?.unwritten ? <><b>{words.restricted.none}</b><p>{words.restricted.noneLine}</p></> : hasTier(tier, 'true-love') ? <><b>Nothing to wait for</b><p>Every day’s yours now</p></> : <><b>{words.restricted.friend}</b><p>{words.restricted.friendLine}</p></>}</div>
          <div><small>When you can see her</small>{onLine ? <><b>{words.when}</b><p>{booked ? (booked.day === state.day ? 'Tonight’s booked' : 'You’ve got something booked') : words.whenLine}</p></> : <><span className="ul-days">{Array.from({ length: weekdays.length }, (_, i) => { const day = state.day + i; return <i key={day} data-off={isOff(sky, her, day) || undefined} data-booked={booked?.day === day || undefined}>{weekdays[dateOf(game, day).weekday]![0]}</i> })}</span>
            <p>{booked ? (booked.day === state.day ? 'Tonight’s booked' : 'You’ve got something booked') : `${it.placeName(at.area)}, just now`}{hasTier(tier, 'friend') && ` · birthday ${seasons[birthday.season]} ${birthday.day}`}</p></>}</div>
        </div>}
        {tab === 'perks' && <Perks it={it} her={her} />}
        {tab === 'road' && <ol className="ul-road-list">{next && <li data-next><Beads done={next.done} of={next.of} />{words.steps[next.step]}</li>}
          {state.keepsakes.filter((k) => k.to === her).map((k) => <li key={k.gift + k.day} data-kept>{words.gift.shelf}: {words.gifts[k.gift] ?? k.gift}</li>)}
          {/* The latest first, and a scene you've had twice only once. */}
          {[...new Set(played.map((p) => p.scene).reverse())].map((scene) => <li key={scene}><Titled it={it} scene={scene} /></li>)}{!played.length && <li>It starts with hello.</li>}</ol>}
        {tab === 'ties' && <PartyName it={it} her={her} />}
        {tab === 'ties' && <div className="ul-tie-list">{closeTo(state.cast, her).slice(0, 8).map((id) => { const met = !!bondOf(state, id).tier; return <button key={id} type="button" onClick={() => go(`life/her/${id}`)} disabled={!met}>{met ? <Face id={id} size={3} /> : <span className="ul-unknown">?</span>}<span><b>{met ? name(id) : 'Someone you haven’t met'}</b><small>{words.ties[tieOf(state, her, id)]}</small></span></button> })}</div>}
        {Extra && <Suspense fallback={<div className="ue-wait"><i /></div>}><Extra.View heroine={her} /></Suspense>}
      </div>
      <div className="ul-acts">{tonight && <button type="button" className="ul-main" autoFocus onClick={() => { if (it.act({ type: 'life/plan', plan: { day: state.day, heroine: her, as: tonight } })) moment('plan-pin') }}>{tonight === 'supper' ? words.acts.supper : words.acts.tonight}</button>}
        {soon && <button type="button" className="ul-main" autoFocus onClick={() => { if (it.act({ type: 'life/plan', plan: { day: state.day + 1, heroine: her, as: soon } })) moment('plan-pin') }}>{words.acts.tomorrow}</button>}
        {booked?.day === state.day && <span className="ul-pinned">{booked.as === 'supper' ? words.friends.tonight : words.evening.two}</span>}<button type="button" className={tonight || soon ? 'ul-small' : 'ul-main'} onClick={() => go('home')}>{state.part === 'evening' ? 'Back to the evening' : state.visited.includes(her) || entry?.unwritten ? 'Back to the day' : 'Find her'}</button>{tier && <button type="button" className="ul-small" onClick={() => go('life/calendar')}>Plan a day</button>}{!tonight && !soon && <button type="button" className="ul-small" onClick={() => go('life/book')}>Everyone</button>}</div>
      <span hidden>{heroinesOf(library).length}</span>
    </section>
  )
}
/** Where the two of you are, of five, or as far as hers goes. */
function Ladder({ tier, upTo, ended, names }: { tier: Tier; upTo: Tier; ended: boolean; names: Record<Tier, string> }) {
  const steps = TIERS.slice(0, TIERS.indexOf(upTo) + 1)
  return <span className="ul-ladder" role="img" aria-label={`${names[tier]}, ${TIERS.indexOf(tier) + 1} of ${steps.length}${ended ? '. Her ending\u2019s played' : ''}`}>{steps.map((t) => <i key={t} data-on={hasTier(tier, t) || undefined} />)}{ended && <b>Her ending</b>}</span>
}

const TIER_OF = { friend: 'friend', trusted: 'trusted', dating: 'dating', trueLove: 'true-love' } as const satisfies Record<PerkName, Tier>
/** Her four perks: what each does, whether it's lit, and what she says of it. One that isn't hers yet says only how it comes. */
function Perks({ it, her }: { it: Life; her: HeroineId }) {
  const { library, config, save, state } = it, words = it.wordsFor(her), bond = bondOf(state!, her), filled = useWords(her)
  const friend = isCourtshipRestricted(state!.cast, her) || library.restrictsCourtship(her), all = PERK_ORDER.filter((perk) => !friend || hasTier(COURTSHIP_LIMIT, TIER_OF[perk])), lit = bond.tier ? perksOf(bond.tier, bond.bar) : undefined
  const [lines, setLines] = useState<Partial<Record<PerkName, string>>>({})
  useEffect(() => {
    let here = true
    void Promise.all(all.map(async (perk) => [perk, (await library.find(perkPiece(her, perk), 'line').catch(() => undefined))?.data.line] as const)).then((found) => { if (here) setLines(Object.fromEntries(found.filter(([, line]) => line))) })
    return () => { here = false }
  }, [library, her]) // eslint-disable-line react-hooks/exhaustive-deps -- hers don't change while her page is open
  return (
    <ol className="ul-perks">{all.map((perk) => {
      const tier = TIER_OF[perk], hers = hasTier(bond.tier, tier), on = !!lit?.[perk], means = words.tier[tier].battle
      return <li key={perk} data-on={on || undefined} data-hers={hers || undefined}><i aria-hidden /><div><b>{config.words.tiers[tier]}</b><small>{on ? 'Lit' : hers ? `Resting. Her ${words.bar.toLowerCase()} lights it` : 'Not yet'}</small>
        {hers && means && <p><Said>{say(means, { bar: words.bar })}</Said></p>}{hers && lines[perk] && save && <p className="ul-perk-line"><Said>{`“${fill(lines[perk], save.player, filled)}”`}</Said></p>}</div></li>
    })}</ol>
  )
}

/** Whose she is: her party, by its name when it has one. */
function PartyName({ it, her }: { it: Life; her: HeroineId }) {
  const n = it.person(her)?.party, [name, setName] = useState<string>()
  useEffect(() => { let here = true; if (n !== undefined) void it.library.find(`party/${n}`, 'party').then((p) => { if (here) setName(p?.data.name) }, () => undefined); return () => { here = false } }, [it.library, n])
  return n === undefined ? null : <p className="ul-party">{[name, say(it.words.five, { n: String(n) })].filter(Boolean).join(' · ')}</p>
}

function Titled({ it, scene }: { it: Life; scene: string }) {
  const [title, setTitle] = useState('')
  useEffect(() => { void it.library.find(scene, 'scene').then((p) => setTitle(p?.data.title ?? ''), () => undefined) }, [it.library, scene])
  return <>{title || '…'}</>
}
/** Tonight's still there to be spent. */
const hasEveningLeft = (state: LifeState) => !state.evening
export type { LifeState }
