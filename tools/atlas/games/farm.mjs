// Uma Farm, from the title: the first morning, a meeting, a Bloom and its fight, then courtship and a first date.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { GAME_RELEASE_ROOT } from '../lib/servers.mjs'

export function farmWalkPlan(root = join(GAME_RELEASE_ROOT, 'uma-farm', 'lanternwell')) {
  const pin = JSON.parse(readFileSync(join(root, 'release.json'), 'utf8'))
  if (pin.kind !== 'accepted' || !/^[a-f0-9]{64}$/.test(pin.release)) throw new Error('The Farm atlas needs a selected book.')
  const bytes = readFileSync(join(root, 'book.' + pin.release + '.json'))
  if (bytes.length !== pin.bytes || createHash('sha256').update(bytes).digest('hex') !== pin.release) {
    throw new Error('The Farm atlas book differs from its selection.')
  }
  const book = JSON.parse(bytes)
  const blooms = book.chapters.filter(chapter => chapter.kind === 'bloom')
  const opening = blooms[0]
  const heroine = book.people.find(person => person.id === opening?.leads[0])
  const other = book.people.find(person => person.id === blooms[1]?.leads[0])
  const quarter = book.areas.find(area => area.id === heroine?.quarter)
  const team = book.teams.find(row => row.number === heroine?.team)
  const city = book.areas.find(area => area.id === team?.city)
  if (!heroine?.romance || !other || !quarter || !city) throw new Error('The Farm atlas is missing its opening cast or routes.')
  return { heroine, other, quarter, city }
}
const rail = (p, tab) => p.eval(`[...document.querySelectorAll('nav.lw-rail a')].find((a) => a.innerText.trim() === ${JSON.stringify(tab)})?.click()`).then(() => p.settle(3000, 120))
const scene = (p) => p.auto(['Continue scene', 'Finish scene'], { max: 40 })
const choose = (p) => p.eval(`[...document.querySelectorAll('.lw-content button')].filter((e) => !e.disabled && e.offsetParent && e.innerText.length > 24)[0]?.click()`)
/** Ends phases until it's this quarter's turn again. */
async function toQuarter(p, quarter, phase) {
  await rail(p, 'Home')
  for (let i = 0; i < 12; i++) {
    await p.auto(['Run crew shift', 'Finish pass', 'Start next day'], { max: 1 })
    if ((await p.eval(`document.querySelector('.lw-clock')?.innerText ?? ''`)).replace(/\s+/g, ' ').includes(`${quarter} · ${phase}`)) return
  }
}

export async function walk({ page: p, screen, check, run }) {
  const { heroine, other, quarter, city } = farmWalkPlan()
  const herPage = async (page) => {
    await rail(page, 'Heroines')
    if (!(await page.eval('location.pathname')).endsWith(heroine.id)) await page.click(heroine.name)
    await page.settle(3000, 120)
  }
  await screen('title', 'Title')
  await screen('name', 'Name and pronouns', async () => { await p.click('Play', 0, { wait: 10_000 }); await p.type('name', 'Robin') })
  await screen('first-morning', 'The first morning', () => p.click('Begin'))
  await screen('home', 'Home: the Lantern House', async () => { await scene(p); await p.click('Open Home') })
  await screen('city', 'Home: the city', () => p.click('‹ Lanternwell'))
  await screen('quarter', 'A quarter of the city', () => p.click(quarter.name))
  await screen('calendar', 'Calendar', () => rail(p, 'Calendar'))
  await screen('work', 'Farm work', () => p.click('Farm work'))
  await screen('stock', 'Stock', () => p.click('Stock'))
  await screen('visits', 'Visits', () => p.click('Visits'))
  await screen('dates-locked', 'Dates, on the first day', () => p.click('Dates'))
  await screen('heroines', 'Heroines', () => rail(p, 'Heroines'))
  await screen('heroine-new', 'Her page, before you meet', () => p.click(heroine.name))
  await screen('place', 'The place she works', () => p.click('Meet at'))
  await screen('meeting', 'Meeting her', async () => { await p.click(`Visit ${heroine.name}`); await p.click('Introduce yourself') })
  await screen('heroine-met', 'Her page, once met', async () => { await scene(p); await choose(p); await p.settle(2000, 120); await scene(p) })
  await screen('chapters', 'Chapters', () => rail(p, 'Chapters'))
  await screen('chapter', 'A chapter', () => p.click(`Bloom · ${heroine.name}`))
  await screen('chapter-scene', 'A chapter scene', () => p.click('Start chapter'))
  await screen('battle-prepare', 'Before the fight', async () => { await p.auto(['Skip scene'], { max: 8 }); await choose(p); await p.settle(2000, 120); await p.auto(['Skip scene'], { max: 8 }) })
  await screen('battle', 'The Hollow: a fight', async () => { await p.click('Enter the breach'); await p.click('Light the lantern') })
  await screen('battle-weakness', 'The Hollow: a weakness hit', () => p.click('Technique'))
  await screen('battle-won', 'The Hollow: won', () => p.auto(['Kindle*', 'Technique · 1 Focus', 'Strike'], { max: 14 }))
  await screen('chapter-result', 'The chapter result', () => p.auto(['Continue after victory', 'Skip scene'], { max: 12 }))
  await screen('journal', 'Journal', async () => { await p.click('Record result'); await p.click('Menu'); await p.click('Journal') })
  await screen('settings', 'Settings', async () => { await p.click('Back to Menu'); await p.click('Settings') })
  await screen('profile', 'Profile', async () => { await p.click('Back to Menu'); await p.click('Profile') })
  await screen('reload', 'After closing the app', async () => { run.load.again = await p.reload() })
  await p.click('Continue')
  await screen('heroine-trusted', 'Her page, once she trusts you', async () => {
    for (const phase of ['Afternoon', 'Morning']) { await toQuarter(p, quarter.name, phase); await herPage(p); await p.click('Visit'); await scene(p); await choose(p); await p.settle(1500, 120); await scene(p) }
    await toQuarter(p, quarter.name, 'Afternoon'); await herPage(p)
  })
  await screen('courtship', 'Asking to court her', async () => { await p.click('Ask to court ·'); await p.click(`Visit ${heroine.name}`); await p.click('Ask to court') })
  await screen('heroine-dating', 'Her page, once you date', async () => {
    for (let i = 0; i < 4; i++) { await scene(p); if (await p.eval(`/Dating/.test(document.querySelector('.lw-content')?.innerText)`)) break; await choose(p); await p.settle(1500, 120) } await herPage(p) })
  await screen('dates-open', 'Dates, once you date', () => p.click('Dates'))
  await screen('date', 'A date', async () => { await toQuarter(p, quarter.name, 'Morning'); await herPage(p); await p.click('Dates')
    for (let i = 0; i < 11 && !(await p.has('Start date')); i++) { await rail(p, 'Home'); await p.auto(['Run crew shift', 'Finish pass', 'Start next day'], { max: 1 }); await herPage(p); await p.click('Dates') }
    await p.click('Start date') })
  await screen('date-invite', 'She asks you to stay', () => p.auto(['Continue scene'], { max: 30 }))
  await screen('date-morning', 'The end of the date', async () => { await choose(p); await p.settle(1500, 120); await scene(p) })
  await screen('hollow-map', "The Hollow's map", async () => { await rail(p, 'Chapters'); await p.click(`Bloom · ${other.name}`); await p.click("Open Lanternwell's Hollow map") })
  await screen('road-city', 'A city on the Road', async () => { await herPage(p); await p.click(city.name) })
  await check('After closing the app, she is still dating you and the date is kept', async () => {
    await p.reload(); await p.click('Continue'); await herPage(p)
    const page = await p.eval(`document.querySelector('.lw-content').innerText`); await rail(p, 'Calendar'); return /Dating/.test(page) && /Date shared/.test(await p.text()) })
}
