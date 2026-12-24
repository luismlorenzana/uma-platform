// Uma Cyberpunk, from the title: a prologue, the district and a battle. Then the ship, on a prepared save.
// Reaching the ship takes 28 chapters, so the walk writes them into the save as finished, boards by itself, and goes on
// from there. The screens after that are marked `prepared`: they show the ship works, not how long it takes to get there.

/** The five seats of an act-one party, as its episode ids name them. */
const SEATS = ['uma', 'gen', 'hsr', 'wuwa', 'zzz']

const nav = (p, tab) => p.click(tab)
const scenes = (p, max = 40) => p.auto(['Skip', 'Continue', '~'], { inside: 'Log', max })
const actOne = (parties) => parties.flatMap((n) => [...SEATS.flatMap((s) => [`ne-${n}-${s}-home`, `ne-${n}-${s}-errand`]), ...['reunion', 'strike', 'collared', 'lieutenant'].map((k) => `ne-${n}-${k}`)])

const arclight = ['p01', 'p02', 'p11', 'p12', 'p21', 'p22', 'p31', 'p32']

/** Edits the save the game keeps on this device, while the game isn't running it. */
const save = (p, change) => p.eval(`(() => {
  const key = Object.keys(localStorage).find((k) => /^cyber\\.edition\\.canon\\.v1\\..*owner\\.local-dev$/.test(k)), s = JSON.parse(localStorage.getItem(key))
  ;(${change})(s); localStorage.setItem(key, JSON.stringify(s)) })()`)
const prepared = 'prepared'

export async function walk({ page: p, screen, check, run }) {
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
    await scenes(p); await p.reload(); await save(p, `(s) => { s.completed = ${JSON.stringify(actOne(['p01']).filter((id) => !/strike|collared|lieutenant/.test(id)))}; s.runs = {} }`)
    await p.reload(); await p.click('Continue'); await nav(p, 'Chapters'); await p.click('First Strike'); await p.auto(['Skip', 'Deploy'], { inside: 'Log', max: 8 }) })
  await screen('battle', 'A battle', async () => { await p.click('Deploy'); await p.until('Act here', 12_000); await p.settle(3000, 500) })
  await screen('battle-act', 'Choosing an action', () => p.click('Act here'))
  await screen('battle-won', 'The battle, won', () => p.auto(['Confirm turn', 'Wait', 'Skip', 'Act here'], { max: 40 }))
  await screen('boarding', 'Boarding the ship', async () => {
    await p.reload(); await save(p, `(s) => { s.completed = ${JSON.stringify(actOne(['p01', 'p02']))}; s.runs = {}; delete s.chapterFocus }`)
    await p.reload(); await p.click('Continue'); await nav(p, 'Chapters'); await p.click('Board the Homestretch') }, prepared)
  await screen('ship', 'The Homestretch', () => scenes(p), prepared)
  await screen('ship-place', 'A place aboard', () => p.click('Mess'), prepared)
  for (const [id, name] of [['Calendar', "The Captain's Calendar"], ['Heroines', 'The Crew Book'], ['Quarters', 'Quarters'], ['Engineering', 'Engineering'], ['Workshop', 'Workshop'], ['Navigation', 'Navigation'], ['Bridge', 'The bridge']])
    await screen('ship-' + id.toLowerCase(), name, async () => { if (!(await p.has(id))) await nav(p, 'Homestretch'); await nav(p, id) }, prepared)
  await screen('ship-roster', 'Roster', async () => { await nav(p, 'Homestretch'); await nav(p, 'Roster') }, prepared)
  // The same save, further on: all eight Arclight parties aboard, and one Heroine already dating the Captain.
  await screen('dating-page', 'Her page, once you date', async () => {
    await p.reload(); await save(p, `(s) => {
      s.completed = ${JSON.stringify([...actOne(arclight), 'ne-arclight-1-aboard', 'ne-arclight-2-aboard', 'ne-arclight-3-aboard', 'ne-arclight-4-aboard', 'ne-p01-ship', 'ne-p01-uma-bond'])}
      s.flags = ${JSON.stringify(arclight.map((n) => `ne-${n}-aboard`))}; s.runs = {}; s.relationships = { 112901: { trusted: true, romance: true } } }`)
    await p.reload(); await p.click('Continue'); await nav(p, 'Heroines'); await p.click('Almond Eye') }, prepared)
  await screen('dates', 'Dates on the Calendar', async () => { await nav(p, 'Calendar'); await p.eval(`(() => { const e = [...document.querySelectorAll('select')].find((s) => [...s.options].some((o) => o.text === 'Almond Eye')); const set = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set; set.call(e, [...e.options].find((o) => o.text === 'Almond Eye').value); e.dispatchEvent(new Event('change', { bubbles: true })); e.scrollIntoView() })()`) }, prepared)
  await screen('date', 'The date', async () => { for (let i = 0; i < 3 && !(await p.has('Start date')); i++) await p.click('Advance calendar'); await p.click('Start date'); await p.until('Log', 5000) }, prepared)
  await screen('date-after', 'After the date', () => scenes(p), prepared)
  await screen('operations', 'Operations', async () => { if (!(await p.has('Bridge'))) await nav(p, 'Homestretch'); await nav(p, 'Bridge') }, prepared)
  await screen('sortie', 'A ship sortie', async () => { await p.auto(['Arclight*', '*Capital*'], { max: 1 }); await p.eval(`[...document.querySelectorAll('main button')].filter((e) => !e.disabled && /Ready/.test(e.innerText))[0]?.click()`); await p.settle(2500, 200) }, prepared)
  await check('After closing the app, the open chapter resumes', async () => {
    await p.reload(); await p.click('Continue'); return (await p.text()).includes('Capital Operation') || p.has('Resume') })
}
