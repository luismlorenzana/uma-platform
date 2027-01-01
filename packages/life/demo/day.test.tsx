// @vitest-environment jsdom
// Plays the first day the way a player does, in the engine's own shell, from the title to the second morning: the Farm's,
// which opens in the morning, and Uma Cyberpunk's, which opens on a call at 0140.
import 'fake-indexeddb/auto'
import type { Game, Piece } from '@luismlorenzana/uma-engine'
import { GameApp } from '@luismlorenzana/uma-engine/react'
import { samplePack } from '@luismlorenzana/uma-engine/sample'
import { playOpening } from '@luismlorenzana/uma-engine/testing'
import { act, useEffect } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, expect, it, vi } from 'vitest'
import { lifeExtension, lifeWith, type DayPlaceProps } from '../src/react/index.js'
import { calendarOf, DAY_MOODS, DEFAULT_MAPS, life, placeLife, STALLS, type LifeState } from '../src/index.js'
import { drawnLayer } from './draw.js'
import { demoPack, demoPieces } from './pack.js'

let root: Root | undefined
afterEach(() => { act(() => root?.unmount()); document.body.innerHTML = '' })
const tiers = { met: 'Met', friend: 'Friends', trusted: 'Trusted', dating: 'Together', 'true-love': 'Promised' }
const words = { title: 'Uma Farm', tagline: '', office: 'the mayor', askName: 'Name?', askHeroine: 'Who?', begin: 'New game', tiers }
const nap = (ms = 20) => act(() => new Promise<void>((r) => { setTimeout(r, ms) }))
const labelled = (b: Element) => (b.getAttribute('aria-label') ?? b.textContent ?? '').trim()
const find = (what: RegExp) => [...document.querySelectorAll<HTMLButtonElement>('button')].find((b) => !b.disabled && what.test(labelled(b)))
async function tap(what: RegExp) {
  for (let i = 0; i < 150; i++) { const b = find(what); if (b) { await act(async () => { b.click() }); await nap(); return } await nap() }
  throw new Error(`No button says ${what}. There were: ${[...document.querySelectorAll('button')].map(labelled).join(' | ')}`)
}
/** Any of Life's own screens. A scene is over when the game's next one is up, however long that took to fetch. */
const NEXT = '.ul-day, .ul-page, .ul-visit, .ul-evening, .ul-done, .ul-door, .ul-first'
/** Reads a scene to its end, taking the first answer each time, and past whatever it earned. */
async function read() {
  for (let i = 0; i < 40 && !document.querySelector('.ue-scene'); i++) await nap()
  for (let i = 0; i < 1500; i++) {
    const next = document.querySelector<HTMLButtonElement>('.ue-choices button, .ue-tap, .ue-earned, .ul-tier')
    if (!next && document.querySelector(NEXT)) return
    if (next) await act(async () => { next.click() })
    await nap(document.querySelector('.ue-choices') ? 360 : 5)
  }
  throw new Error(`The scene never ended. On screen: ${document.body.textContent?.slice(0, 200)}`)
}

// The tier's screen is fetched when it's first needed, which can take a phone a moment. It does here too, every time.
const slowly = (life = lifeExtension): typeof lifeExtension => ({ ...life, earned: { load: async () => { await new Promise((r) => { setTimeout(r, 400) }); return life.earned!.load() } } })
const heard = vi.fn()
async function start(game: Game, her: string, road?: Piece[], life = lifeExtension, unwritten?: readonly string[]) {
  heard.mockClear()
  // Sound is parked, so nothing of Life's may ask for a note.
  vi.stubGlobal('AudioContext', class { constructor() { heard(new Error().stack); throw new Error('No sound on this device') } })
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }))
  const { ref, read: file } = await demoPack(game, road, unwritten), box = document.body.appendChild(document.createElement('div'))
  root = createRoot(box)
  await act(async () => { root!.render(<MemoryRouter initialEntries={['/new']}><Routes><Route path="/*" element={
    <GameApp game={game} words={words} opening={`heroine/${her}/opening-1`} owner={`test-${game}`} headers={async () => ({})} sample={{ ref, read: file }} extensions={[slowly(life), { id: 'drawn', art: [drawnLayer] }]} open={{ cloud: false }} />} /></Routes></MemoryRouter>) })
  for (let i = 0; i < 100 && !document.querySelector('input'); i++) await nap()
  await type('input', 'Ren')
  await tap(/That’s me/); await read()
  // The moment you know anybody her page opens: who she is, where to find her, and nothing the two of you haven't got yet.
  expect(shown('.ul-page h1').toLowerCase()).toBe(her)
  expect(shown('.ul-four')).toMatch(/Next with her.*(?:Go and find her|Stay on the channel)/)
  expect(find(/^Plan a day$|tonight$/)).toBeUndefined()
  await tap(/^(?:Find her|Back to the evening)$/)
}
async function type(where: string, what: string) {
  const input = document.querySelector<HTMLInputElement>(where)!
  await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, what); input.dispatchEvent(new Event('input', { bubbles: true })) })
}
/** The demo's own road, filed the way the stand-in story files one. */
const forAnyone = (more: Record<string, [kind: string, data: unknown]> = {}): Piece[] => [
  ...JSON.parse(JSON.stringify(demoPieces().filter((p) => p.id.startsWith('heroine/hanne/'))).replaceAll('"hanne"', '"anyone"').replaceAll('heroine/hanne/', 'heroine/anyone/')) as Piece[],
  ...Object.entries(more).map(([id, [kind, data]]) => ({ id, kind, source: 'stand-in', data }) as Piece),
]
const shown = (where: string) => document.querySelector(where)?.textContent ?? ''

it('plays the opening the way a game’s own test does, with Life’s screen for a new tier', { timeout: 30_000 }, async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }))
  const { ref, read: file } = await samplePack('farm'), box = document.body.appendChild(document.createElement('div'))
  const played = await playOpening({
    open: async () => {
      act(() => root?.unmount())
      root = createRoot(box)
      await act(async () => { root!.render(<MemoryRouter initialEntries={['/']}><Routes><Route path="/*" element={
        <GameApp game="farm" words={words} owner="test-opening" headers={async () => ({})} sample={{ ref, read: file }} extensions={[slowly(), { id: 'drawn', art: [drawnLayer] }]} open={{ cloud: false }} />} /></Routes></MemoryRouter>) })
    },
    settle: nap, act: async (work) => { await act(async () => { work() }) },
  })
  expect(played.cameBackAt).toBe(played.leftAt)
  expect(played.end).toBe(tiers.met)
  expect(played.home).not.toBe('')
  vi.unstubAllGlobals()
})

it('gives a new player someone to meet, her page, an evening and a second morning', { timeout: 30_000 }, async () => {
  await start('farm', 'hanne')
  // One thing to do on the first morning, and she's already on the street.
  await tap(/^Hanne, /); await tap(/Say hello/); await read()
  // Her page opens by itself, and says what's next.
  expect(document.querySelector('.ul-page')?.textContent).toContain('2 more times together')
  await tap(/Supper tonight/); await tap(/Back to the day/)
  await tap(/On to the afternoon/); await tap(/On to the evening/); await tap(/^Go on$|kettle/)
  if (find(/kettle/)) await tap(/kettle/)
  await vi.waitFor(() => expect(document.querySelector('.ul-done')?.textContent).toContain('Spark'), { timeout: 4000 })
  // Her first light catches a moment after the plates are down.
  await nap(600)
  expect(document.querySelectorAll('.ul-lights i[data-on]')).toHaveLength(1)
  await tap(/Goodnight/)
  for (let i = 0; i < 100 && !/Spring 2/.test(document.querySelector('.ul-ribbon')?.textContent ?? ''); i++) await nap(30)
  // Somebody has something to show you, and somebody new is asking for you.
  const list = document.querySelector('.ul-today')!.textContent!
  expect(list).toContain('Hanne has something to show you')
  expect(list).toContain('asking for you')
  expect(heard.mock.calls.filter(([from]) => String(from).includes('/life/src/'))).toEqual([])
  vi.unstubAllGlobals()
})

it('opens her page by itself with nothing to press on the way: the day never shows between the scene and her page', { timeout: 30_000 }, async () => {
  await start('farm', 'hanne')
  await tap(/^Hanne, /); await tap(/Say hello/)
  // A tap on the day in that moment would walk off to a visit and leave her page for later. On a slow phone there's time for one.
  let day = false
  const watch = new MutationObserver((records) => {
    for (const r of records) for (const n of r.addedNodes) if (n instanceof Element && (n.matches('.ul-day') || n.querySelector('.ul-day'))) day = true
  })
  watch.observe(document.body, { childList: true, subtree: true })
  try {
    for (let i = 0; i < 40 && !document.querySelector('.ue-scene'); i++) await nap()
    for (let i = 0; i < 1500 && !document.querySelector('.ul-page'); i++) {
      const next = document.querySelector<HTMLButtonElement>('.ue-choices button, .ue-tap, .ue-earned, .ul-tier')
      if (next) await act(async () => { next.click() })
      await nap(document.querySelector('.ue-choices') ? 360 : 5)
    }
  } finally { watch.disconnect() }
  expect(shown('.ul-page')).toContain('2 more times together')
  expect(day).toBe(false)
  vi.unstubAllGlobals()
})

it('has everybody in the album by party, and says on her page how far you’ve come and what each perk is', { timeout: 30_000 }, async () => {
  await start('farm', 'hanne', [...forAnyone(), { id: 'party/1', kind: 'party', source: 'stand-in', data: { number: 1, name: 'The Early Shift', members: ['odile', 'hanne', 'bryn', 'maren', 'sunniva'] } } as Piece])
  // You meet her, and her page opens by itself.
  await tap(/^Hanne, /); await tap(/Say hello/); await read()
  await tap(/^Close$/); await tap(/^Menu$/); await tap(/^Everyone$/); await tap(/^All of them$/)
  for (let i = 0; i < 20 && !shown('.ul-album').includes('The Early Shift'); i++) await nap()
  // The one who leads is first. A name is there once you've met her.
  expect(shown('.ul-album li')).toMatch(/The Early ShiftTeam 1 · 1 of 5 met\?Hanne\?/)
  expect(document.querySelectorAll('.ul-album button')).toHaveLength(10)
  await tap(/^Hanne$/)
  expect(document.querySelector('.ul-ladder')?.getAttribute('aria-label')).toBe('Met, 1 of 5')
  await tap(/^Perks$/)
  expect([...document.querySelectorAll('.ul-perks li')].map((li) => li.textContent)).toEqual(['FriendsNot yet', 'TrustedNot yet', 'TogetherNot yet', 'PromisedNot yet'])
  await tap(/^Ties$/)
  for (let i = 0; i < 20 && !shown('.ul-party'); i++) await nap()
  expect(shown('.ul-party')).toBe('The Early Shift · Team 1')
  expect(shown('.ul-page')).not.toContain('Stand-in')
  vi.unstubAllGlobals()
})

it('gives a festival its whole day, on the pack’s date and with its own stalls, and ends it at dusk', { timeout: 30_000 }, async () => {
  await start('farm', 'hanne', forAnyone({
    'calendar/year': ['calendar', { ...calendarOf('farm'), festivals: [{ id: 'cheese-day', name: 'Cheese Day', season: 0, day: 2, small: true }] }],
    'fair/cheese-day': ['fair', { stalls: Array.from({ length: STALLS }, (_, i) => [`Cheese ${i + 1}`, `{her} likes number ${i + 1}.`, `{met} likes number ${i + 1}.`]), dusk: { go: 'On to the big one', line: 'They bring it out.', ask: 'Where do you cut it?', picks: ['Here', 'There', '{b}, stand back'], then: 'It’s enormous.' } }],
  }))
  await tap(/^Hanne, /); await tap(/Say hello/); await read()
  await tap(/Back to the day|^Close$/); await tap(/On to the afternoon/); await tap(/On to the evening/); await tap(/early night/); await tap(/Goodnight/)
  for (let i = 0; i < 100 && !document.querySelector('.ul-fair'); i++) await nap(30)
  // It's the first thing about the day, and an ordinary one is a tap away and a tap back.
  expect(shown('.ul-fair h2')).toBe('Cheese Day')
  await tap(/^Just an ordinary day/); expect(shown('.ul-today')).toContain('Cheese Day is today')
  await tap(/^Cheese Day is today/); await tap(/^Go with Hanne$/)
  await vi.waitFor(() => expect(shown('.ul-booths')).toContain('Cheese 7'))
  await tap(/^Cheese 3$/)
  expect(shown('.ul-told-here')).toContain('Hanne likes number 3.')
  expect(shown('.ul-told-here')).toContain('time for 3 more')
  for (const n of [1, 5, 7]) await tap(new RegExp(`^Cheese ${n}$`))
  expect(find(/^Cheese 2$/)).toBeUndefined()
  await tap(/^On to the big one$/)
  // Nobody else is about, so there's nobody to tell to stand back.
  expect([...document.querySelectorAll('.ul-picks button')].map((b) => b.textContent)).toEqual(['Here', 'There'])
  await tap(/^Here$/); expect(shown('.ul-said')).toContain('It’s enormous.')
  await tap(/^Walk home/)
  await vi.waitFor(() => expect(shown('.ul-done')).toContain('Hanne'))
  await nap(600)
  expect(document.querySelectorAll('.ul-lights i[data-on]')).toHaveLength(1)
  await tap(/Goodnight/)
  for (let i = 0; i < 100 && !/Spring 3/.test(shown('.ul-ribbon')); i++) await nap(30)
  expect(shown('.ul-ribbon')).toContain('Spring 3')
  vi.unstubAllGlobals()
})

it('opens Uma Cyberpunk on a call, lights the mess, and says plainly when a story is missing', { timeout: 30_000 }, async () => {
  const road = forAnyone()
  // Set on the channel, as the stand-in story files them, so they can play before the ship comes.
  for (const p of road) if (/\/(met|friend-1|meal|talk\/met)/.test(p.id)) (p.data as { place: string }).place = 'channel'
  await start('cyberpunk', 'runa', road, lifeExtension, ['petra'])

  // It's the middle of the night, and nobody's aboard but you.
  expect(shown('.ul-first')).toContain('0140')
  await tap(/^Answer$/); await read()
  expect(shown('.ul-page')).toContain('She leaves the channel open')
  await tap(/Same time tomorrow/); await tap(/Back to the evening/); await tap(/Till tomorrow/)
  for (let i = 0; i < 100 && !/First season 2/.test(shown('.ul-ribbon')); i++) await nap(30)
  expect(shown('.ul-today')).toContain('you promised Runa')
  expect(document.querySelectorAll('.ul-room[data-lit]')).toHaveLength(1)

  await tap(/^Runa, Channel/); await tap(/^Eat with her/)
  expect(shown('.ul-after')).toContain('It seats forty')
  await tap(/^MoraleThere|Go on/); await read()

  // Petra has an opening in this pack, and nothing after it.
  await tap(/^Menu$/); await tap(/^Everyone$/); await type('.ul-find input', 'petra'); await tap(/^Petra/)
  expect(shown('.ul-page')).toContain('Her story isn’t here yet')
  expect(shown('.ul-page')).not.toContain('Same time tomorrow')
  vi.unstubAllGlobals()
})

it('takes Uma Quest down the road with company, on the story’s own tells, news and evenings out', { timeout: 30_000 }, async () => {
  await start('quest', 'bryn', forAnyone({
    ...Object.fromEntries(DAY_MOODS.map((mood) => [`heroine/anyone/tell/${mood}`, ['tell', { see: ['She’s told a horse it’s lovely.', 'She’s told a horse it’s lovely.'], why: 'A coin.', told: 'Come here.' }]])),
    // What this pack calls the day, the year and one of its towns.
    'calendar/year': ['calendar', { ...calendarOf('quest'), seasons: ['Bud', 'Leaf', 'Seed', 'Frost'], parts: { first: 'Early', second: 'Midday', evening: 'Late' } }],
    'place/mill-town': ['place', { name: 'Cogsby' }],
    'news/1': ['news', { title: 'The fish', days: Array(4).fill('{a} caught a fish, and it was {b}.') }],
    'heroine/anyone/out/1': ['scene', { title: 'A nice quiet walk', place: 'here', cast: ['anyone'], steps: [{ narrate: 'There’s a man behind that tree with a lute.' }] }],
  }))
  // Nobody to walk with yet, and she's in one of the four towns.
  expect(shown('.ul-beside')).toContain('Just you and the Crown')
  expect(shown('.ul-towns')).toContain('Cogsby'); expect(shown('.ul-towns')).toContain('Orchard wall')
  await tap(/^Set out$/); await tap(/^Bryn, /); await tap(/Say hello/); await read()
  expect(shown('.ul-page')).toContain('She’s told a horse it’s lovely')
  await tap(/Supper tonight/); await tap(/Back to the day/)
  expect(shown('.ul-news')).toMatch(/caught a fish/)
  await tap(/On to Midday/); await tap(/On to Late/); await tap(/Pull up a bench/); await tap(/Goodnight/)
  for (let i = 0; i < 100 && !/Bud 2/.test(shown('.ul-ribbon')); i++) await nap(30)

  // She walks with you the next morning, and what she's got for you happens on the way.
  expect(shown('.ul-beside')).toContain('Bryn has something for you')
  await tap(/^Set out$/)
  expect(shown('.ul-plate')).toContain('On the road')
  await tap(/^Bryn has something/); await read()
  expect(shown('.ul-with')).toContain('Bryn walked here with you')
  await tap(/On to Midday/); await tap(/On to Late/); await tap(/Knock on her door/)
  for (let i = 0; i < 40 && !document.querySelector('.ue-scene'); i++) await nap()
  expect(document.body.textContent).toContain('A nice quiet walk')
  await read()
  expect(shown('.ul-done')).toContain('She’s the one with the sword')
  vi.unstubAllGlobals()
})

it('offers Uma Quest only the towns that are open: a shut capital joins the road once it opens', { timeout: 60_000 }, async () => {
  placeLife('quest', {}, { areas: [{ id: 'capital-north', closed: true, spots: [{ id: 'capital-inn-north', indoors: true, table: true }] }] })
  try {
    const road = forAnyone({ 'place/capital-north': ['place', { name: 'Northgate' }] })
    const towns = () => [...document.querySelectorAll('.ul-town')]
    await start('quest', 'bryn', road)
    expect(towns()).toHaveLength(DEFAULT_MAPS.quest.areas.length)
    expect(shown('.ul-towns')).not.toContain('Northgate')
    expect(towns().filter((t) => t.getAttribute('aria-pressed') === 'true')).toHaveLength(1)
    act(() => root?.unmount()); document.body.innerHTML = ''

    await start('quest', 'bryn', road, { ...lifeExtension, module: { ...life, start: (world) => ({ ...life.start(world), opened: ['capital-north'] }) } })
    expect(towns()).toHaveLength(DEFAULT_MAPS.quest.areas.length + 1)
    expect(shown('.ul-towns')).toContain('Northgate')
  } finally { placeLife('quest'); vi.unstubAllGlobals() }
})

it('labels the selected day on both sides of a saved year-count boundary', { timeout: 30_000 }, async () => {
  const planner = lifeWith({ yearChangedOn: ({ state }) => (state.life as LifeState & { eraDay: number }).eraDay })
  await start('quest', 'bryn', forAnyone({
    'calendar/year': ['calendar', { ...calendarOf('quest'), years: { before: 'Velnik', after: 'Dorel' } }],
  }), { ...planner, module: { ...life, start: (world) => ({ ...life.start(world), day: 60, eraDay: 61 }) } })
  await tap(/^Menu$/); await tap(/^Crownwheel$/)
  expect(shown('.ul-leaf h2 small')).toContain('Velnik · 1')
  await tap(/^A day on$/)
  expect(shown('.ul-leaf h2 small')).toContain('Dorel · 1')
  await tap(/^A day back$/)
  expect(shown('.ul-leaf h2 small')).toContain('Velnik · 1')
  vi.unstubAllGlobals()
})

it('keeps a road visit and its wager open when the destination mounts', { timeout: 30_000 }, async () => {
  const Town = ({ area, busy, people, onVisit }: DayPlaceProps) => (
    <div data-town={area} data-busy={busy}>
      {people.filter((p) => p.may).map((p) => (
        <button key={p.heroine} type="button" disabled={busy} onClick={() => onVisit(p.heroine)}>{`Meet ${p.heroine}`}</button>
      ))}
    </div>
  )
  const extension = lifeWith({ place: async () => ({ default: Town }) })
  // With this seed, the second morning's road talk starts a wager.
  const road = forAnyone().filter((piece) => !piece.id.includes('/talk/'))
  await start('quest', 'bryn', road, { ...extension, module: { ...life, start: (world) => ({ ...life.start(world), seed: 1 }) } })
  await tap(/^Set out$/); await tap(/^Meet bryn$/); await tap(/Say hello/); await read()
  await tap(/Supper tonight/); await tap(/Back to the day/)
  await tap(/On to Afternoon/); await tap(/On to Evening/); await tap(/Pull up a bench/); await tap(/Goodnight/)

  await tap(/^Set out$/)
  const visit = document.querySelector('.ul-visit')
  expect(visit).not.toBeNull()
  expect(document.querySelector('[data-town]')).toBeNull()
  await act(async () => { visit!.querySelector<HTMLButtonElement>('.ul-ways button')!.click() })
  await vi.waitFor(() => expect(document.querySelector('.ul-visit[data-done]')).toBe(visit))
  expect(shown('.ul-after')).toMatch(/owes? (you|her) supper/)
  await vi.waitFor(() => expect(document.querySelector('[data-town]')?.getAttribute('data-busy')).toBe('true'))

  const town = document.querySelector('[data-town]')
  await tap(/Go on$/)
  expect(document.querySelector('.ul-visit')).toBeNull()
  expect(document.querySelector('[data-town]')).toBe(town)
  expect(town?.getAttribute('data-busy')).toBe('false')
  vi.unstubAllGlobals()
})

it('hands the day to a place of the game’s own, keeps it there while a visit’s open, and draws the street when it can’t come', { timeout: 30_000 }, async () => {
  let built = 0, told!: DayPlaceProps
  const City = (props: DayPlaceProps) => {
    told = props
    useEffect(() => { built++ }, [])
    return <div className="city">{props.people.filter((p) => p.area === props.area).map((p) => <button key={p.heroine} type="button" disabled={!p.may || props.busy} onClick={() => props.onVisit(p.heroine)}>{`Walk up to ${p.known ? p.heroine : 'somebody'}`}</button>)}</div>
  }
  await start('farm', 'hanne', undefined, lifeWith({ place: async () => ({ default: City }) }))
  for (let i = 0; i < 40 && !document.querySelector('.city'); i++) await nap()
  // The street, its people and its tram are the game's now. The page is there on a fresh morning, until you set off.
  expect(document.querySelector('.ul-tram, .ul-people, .ul-signs')).toBeNull()
  expect(shown('.ul-today')).toContain('Hanne'); expect(shown('.ul-ticket')).toContain('On to the afternoon')
  await act(async () => { document.querySelector('.city')!.dispatchEvent(new Event('pointerdown', { bubbles: true })) })
  expect(document.querySelector('.ul-today')).toBeNull()
  await tap(/^Monday, Spring 1\. What’s on today$/); expect(shown('.ul-today')).toContain('Hanne')

  // Everybody the day would show, with one list until something changes, and only an area that's open.
  const hanne = told.people.find((p) => p.heroine === 'hanne')!, before = told.people
  expect(hanne).toMatchObject({ known: true, may: true, area: told.area })
  const home = told.area
  await act(async () => { told.onArea('nowhere') }); expect(told.area).toBe(home); expect(told.people).toBe(before)
  await act(async () => { told.onArea('rookhaven') }); expect(told.area).toBe('rookhaven'); expect(told.people.find((p) => p.heroine === 'hanne')!.may).toBe(false)
  await act(async () => { told.onArea(home) })

  // Walk up to her, change your mind, and the place was never built again.
  await tap(/^Walk up to hanne$/)
  expect(document.querySelector('.ul-visit')).not.toBeNull(); expect(told.busy).toBe(true); expect(document.querySelector('.ul-ticket')).toBeNull()
  await act(async () => { document.querySelector<HTMLButtonElement>('.ul-visit .ul-back')!.click() }); await nap()
  expect(document.querySelector('.ul-visit')).toBeNull(); expect([told.busy, built]).toEqual([false, 1])
  // Somebody nobody's looking for can't be called on, whoever asks: a map, a message or an old address.
  await act(async () => { told.onVisit('odile') }); await nap()
  expect(document.querySelector('.ul-visit')).toBeNull(); expect(shown('.ul-ticket')).toContain('On to the afternoon')

  act(() => root?.unmount()); document.body.innerHTML = ''
  const quiet = vi.spyOn(console, 'error').mockImplementation(() => {})
  await start('farm', 'hanne', undefined, lifeWith({ place: () => Promise.reject(new Error('No signal')) }))
  for (let i = 0; i < 40 && !document.querySelector('.ul-tram'); i++) await nap()
  expect(document.querySelector('.ul-tram')).not.toBeNull()
  await tap(/^Hanne, /); expect(document.querySelector('.ul-visit')).not.toBeNull()
  quiet.mockRestore(); vi.unstubAllGlobals()
})
