// Uma Cyberpunk, from the title: a prologue, the district and a battle. Then the ship, on a prepared save.
// Reaching the ship takes 28 chapters, so the walk writes them into the save as finished, boards by itself, and goes on
// from there. The screens after that are marked `prepared`: they show the ship works, not how long it takes to get there.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { CYBER_EDITION_ROOT } from '../lib/servers.mjs'

export function editionWalkPlan(root = CYBER_EDITION_ROOT) {
  const selected = JSON.parse(readFileSync(join(root, 'edition/selected.json'), 'utf8'))
  let catalog
  for (const page of selected.pages) {
    if (!/^edition\/files\/pack\.[a-f0-9]{64}\.json$/.test(page.path)) throw new Error('Invalid atlas edition page path.')
    const bytes = readFileSync(join(root, page.path))
    if (bytes.length !== page.bytes || createHash('sha256').update(bytes).digest('hex') !== page.sha256) {
      throw new Error('The atlas edition page differs from its selection.')
    }
    catalog = JSON.parse(bytes)['edition-catalog.json']
    if (catalog) break
  }
  const first = catalog?.parties.find(party => party.number === 1)
  const seat = first?.seats.find(member => member.board === 'group-1')
  if (!first || !seat) throw new Error('The opening atlas party needs its canon cast.')
  const sister = catalog.parties.find(party => party.number === first.sister)
  if (!sister) throw new Error('The opening atlas party has no sister party.')
  const firstChapterKinds = new Set(['home', 'errand', 'reunion'])
  const actOneKinds = new Set([...firstChapterKinds, 'strike', 'collared', 'lieutenant'])
  const chapterIds = (parties, kinds) => catalog.chapters.filter(chapter => parties.includes(chapter.party) && kinds.has(chapter.kind)).map(chapter => chapter.id)
  const pairs = catalog.pairs.filter(pair => pair.system === first.system)
  const boardChapter = catalog.chapters.find(chapter => chapter.kind === 'ship' && chapter.party === first.number)
  const bond = catalog.chapters.find(chapter => chapter.kind === 'bond' && chapter.member === seat.id)
  if (!boardChapter || !bond) throw new Error('The atlas cast needs arrival and bond chapters.')
  return {
    seat,
    beforeStrike: chapterIds([first.number], firstChapterKinds),
    beforeBoarding: chapterIds([first.number, sister.number], actOneKinds),
    beforeDate: [...chapterIds(pairs.flatMap(pair => pair.parties), actOneKinds), ...pairs.map(pair => pair.aboard), boardChapter.id, bond.id],
    onboard: pairs.flatMap(pair => pair.flags),
  }
}

const nav = (p, tab) => p.click(tab)
const scenes = (p, max = 40) => p.auto(['Skip', 'Continue', '~'], { inside: 'Log', max })


/** Edits the save the game keeps on this device, while the game isn't running it. */
const save = (p, change) => p.eval(`(() => {
  const key = Object.keys(localStorage).find((k) => /^cyber\\.edition\\.canon\\.v1\\..*owner\\.local-dev$/.test(k)), s = JSON.parse(localStorage.getItem(key))
  ;(${change})(s); localStorage.setItem(key, JSON.stringify(s)) })()`)
const prepared = 'prepared'

export async function walk({ page: p, screen, check, run }) {
  const plan = editionWalkPlan()
  await screen('title', 'Title')
  await screen('title-settings', 'Settings', () => p.click('Settings'))
  await screen('name', 'Name and pronouns', async () => { await p.click('Settings'); await p.click('Play', 0, { wait: 10_000 }); await p.type('name', 'Robin') })
  await screen('prologue', 'Her prologue: the first scene', () => p.click('Begin prologue'))
  await screen('prologue-choice', 'A choice in a scene', async () => { await p.auto(['Skip'], { max: 1 }) })
  await screen('district', 'Her district', () => scenes(p))
  await screen('calendar-locked', 'Calendar, before the ship', () => nav(p, 'Calendar'))
  await screen('heroines-new', 'Heroines, before the ship', () => nav(p, 'Heroines'))
  await screen('chapters', 'Chapters', () => nav(p, 'Chapters'))
  await screen('chapters-all', 'All 200 prologues', () => p.click('Browse all 200'))
  await screen('errand', 'An errand scene', async () => { await p.click('Browse all 200'); await p.click('Errand Ready') })
  await screen('briefing', 'Before a battle', async () => {
    await scenes(p); await p.reload(); await save(p, `(s) => { s.completed = ${JSON.stringify(plan.beforeStrike)}; s.runs = {} }`)
    await p.reload(); await p.click('Continue'); await nav(p, 'Chapters'); await p.click('First Strike'); await p.auto(['Skip', 'Deploy'], { inside: 'Log', max: 8 }) })
  await screen('battle', 'A battle', async () => { await p.click('Deploy'); await p.until('Act here', 12_000); await p.settle(3000, 500) })
  await screen('battle-act', 'Choosing an action', () => p.click('Act here'))
  await screen('battle-won', 'The battle, won', () => p.auto(['Confirm turn', 'Wait', 'Skip', 'Act here'], { max: 40 }))
  await screen('boarding', 'Boarding the ship', async () => {
    await p.reload(); await save(p, `(s) => { s.completed = ${JSON.stringify(plan.beforeBoarding)}; s.runs = {}; delete s.chapterFocus }`)
    await p.reload(); await p.click('Continue'); await nav(p, 'Chapters'); await p.click('Board the Homestretch') }, prepared)
  await screen('ship', 'The Homestretch', () => scenes(p), prepared)
  await screen('ship-place', 'A place aboard', () => p.click('Mess'), prepared)
  for (const [id, name] of [['Calendar', "The Captain's Calendar"], ['Heroines', 'The Crew Book'], ['Quarters', 'Quarters'], ['Engineering', 'Engineering'], ['Workshop', 'Workshop'], ['Navigation', 'Navigation'], ['Bridge', 'The bridge']])
    await screen('ship-' + id.toLowerCase(), name, async () => { if (!(await p.has(id))) await nav(p, 'Homestretch'); await nav(p, id) }, prepared)
  await screen('ship-roster', 'Roster', async () => { await nav(p, 'Homestretch'); await nav(p, 'Roster') }, prepared)
  // The same save, further on: all eight Arclight parties aboard, and one Heroine already dating the Captain.
  await screen('dating-page', 'Her page, once you date', async () => {
    await p.reload(); await save(p, `(s) => {
      s.completed = ${JSON.stringify(plan.beforeDate)}
      s.flags = ${JSON.stringify(plan.onboard)}; s.runs = {}; s.relationships = ${JSON.stringify({ [plan.seat.id]: { trusted: true, romance: true } })} }`)
    await p.reload(); await p.click('Continue'); await nav(p, 'Heroines'); await p.click(plan.seat.name) }, prepared)
  await screen('dates', 'Dates on the Calendar', async () => {
    await nav(p, 'Calendar')
    await p.eval(`(() => {
      const value = ${JSON.stringify(plan.seat.id)}
      const select = [...document.querySelectorAll('select')].find(element => [...element.options].some(option => option.value === value))
      if (!select) throw new Error('The selected crew member is unavailable for a date.')
      const set = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set
      set.call(select, value)
      select.dispatchEvent(new Event('change', { bubbles: true }))
      select.scrollIntoView()
    })()`)
  }, prepared)
  await screen('date', 'The date', async () => { for (let i = 0; i < 3 && !(await p.has('Start date')); i++) await p.click('Advance calendar'); await p.click('Start date'); await p.until('Log', 5000) }, prepared)
  await screen('date-after', 'After the date', () => scenes(p), prepared)
  await screen('operations', 'Operations', async () => { if (!(await p.has('Bridge'))) await nav(p, 'Homestretch'); await nav(p, 'Bridge') }, prepared)
  await screen('sortie', 'A ship sortie', async () => { await p.auto(['Arclight*', '*Capital*'], { max: 1 }); await p.eval(`[...document.querySelectorAll('main button')].filter((e) => !e.disabled && /Ready/.test(e.innerText))[0]?.click()`); await p.settle(2500, 200) }, prepared)
  await check('After closing the app, the open chapter resumes', async () => {
    await p.reload(); await p.click('Continue'); return (await p.text()).includes('Capital Operation') || p.has('Resume') })
}
