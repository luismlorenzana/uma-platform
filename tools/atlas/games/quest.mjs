// Uma Quest, from the title: the opening, the Hub, a district's openings, two fights, a date night, then the castle.
const nav = (p, tab) => p.click(tab)
const read = (p) => p.auto(['Next'], { max: 30 })
/** Fights with Strike and Technique until it's decided: a foe is any control that says "health". */
async function fight(p, max = 90) {
  for (let i = 0; i < max; i++) {
    const open = (await p.controls()).filter((c) => !c.off), said = (t) => open.find((c) => c.text === t)
    if (said('Continue') || said('Retry') || said('Fall back')) return
    const foe = open.find((c) => /, [1-9]\d* health$/.test(c.text))
    if (foe) { await p.click(foe.text, 0, { force: true }); continue }
    if (said('Guard objective')) { await p.click('Guard objective'); continue }
    if (!said('Strike')) return
    await p.click('Strike', 0, { force: true })
  }
}
/** Sets out on the mission that is open: its one filled button. */
const mission = async (p) => { await p.settle(1500, 150); await p.eval(`document.querySelector('.e-panel .e-primary:not(:disabled)')?.click()`); await p.until('Strike', 3000) }
const chapters = async (p) => { for (let i = 0; i < 4 && !(await p.has('Chapters')); i++) { await p.auto(['Next'], { max: 30 }); if (!(await p.has('Chapters'))) await p.eval(`[...document.querySelectorAll('.e-content button')].filter((e) => !e.disabled).at(-1)?.click()`); await p.settle(1500, 120) } await nav(p, 'Chapters'); if (await p.has('Tuskbridge')) await p.click('Tuskbridge') }
/** Opens the next chapter on the Tuskbridge itinerary, by its place in the list. */
const next = async (p) => {
  await chapters(p)
  const name = await p.eval(`(() => { const b = [...document.querySelectorAll('.e-content button')].filter((e) => !e.disabled && /Tuskbridge( district)?$/.test(e.innerText.trim()) && e.innerText.trim() !== 'Tuskbridge'); b[0]?.click(); return b[0]?.innerText.split('\\n')[0] ?? '' })()`)
  await p.settle(1500, 150)
  return name
}

export async function walk({ page: p, screen, check, run }) {
  await screen('title', 'Title')
  await screen('name', 'Name and pronouns', async () => { await p.click('Play', 0, { wait: 10_000 }); await p.type('name', 'Robin') })
  await screen('opening', 'The opening scene', () => p.click('Begin'))
  await screen('opening-choice', 'The first choice', () => read(p))
  await screen('hub', 'The Hub', async () => { await p.click('Hear what happened at Hewnford'); await read(p) })
  await screen('hub-walk', 'Walking the Hub', () => p.click('Walk Empty Crown Hall'))
  await screen('calendar-new', 'Calendar, on the first day', async () => { await p.click('Back to map'); await nav(p, 'Calendar') })
  await screen('heroines-new', 'Heroines, on the first day', () => nav(p, 'Heroines'))
  await screen('chapters', 'Chapters', () => chapters(p))
  await screen('district', 'A district map', () => p.click('District map'))
  await screen('district-walk', 'Walking a village', () => p.click('Walk Hewnford'))
  await screen('her-opening', "A Heroine's opening", async () => { await p.click('Back to map'); await chapters(p); await p.click('Unzen keeps') })
  await screen('heroines', 'Heroines, after her opening', async () => { await read(p); await nav(p, 'Heroines') })
  await screen('heroine', 'Her page', () => p.click('Unzen'))
  await screen('chapter-choice', 'A chapter with a choice', async () => {
    for (const start of ['Fu Hua tests', 'Danjin leaves', 'Nicole Demara buys']) { await chapters(p); await p.click(start); await read(p) }
    await chapters(p); await p.click('The weight on the span'); await read(p) })
  await screen('courtship', 'Her courtship', async () => { await p.click('Escort the brace'); await read(p) })
  await screen('mission', 'A mission', async () => { await p.click('Yes, I'); await read(p); await chapters(p); await p.click('Through the Horde') })
  await screen('battle', 'A fight', () => p.click('Set out'))
  await screen('battle-target', 'Choosing a target', () => p.click('Strike'))
  await screen('battle-won', 'The fight, won', () => fight(p))
  await screen('calendar-dates', 'Calendar, with dates', async () => { await p.click('Continue'); await next(p); await p.click('Clear the signal'); await fight(p); await p.click('Continue'); await nav(p, 'Calendar') })
  await screen('date-booked', 'A date on the rest day', async () => { await p.click('Next rest day'); await p.click('Book almond eye mirrorgate at') })
  await screen('date', 'The date', () => p.click('Meet'))
  await screen('date-invite', 'She asks you to stay', () => read(p))
  await screen('date-morning', 'The morning after', async () => { await p.click('Stay'); await read(p) })
  await screen('heroine-dating', 'Her page, once you date', async () => { await p.click('Finish date'); await nav(p, 'Heroines'); if (await p.has('Back to Heroines')) await p.click('Back to Heroines'); await p.click('Almond Eye') })
  await screen('journal', 'Journal', async () => { await p.click('Menu'); await p.click('Journal') })
  await screen('settings', 'Settings', async () => { await p.click('Back to Menu'); await p.click('Settings') })
  await screen('profile', 'Profile', async () => { await p.click('Back to Menu'); await p.click('Profile') })
  await screen('reload', 'After closing the app', async () => { run.load.again = await p.reload() })
  await screen('bond-scene', 'A bond scene', async () => { await next(p) })
  await screen('chapters-stuck', 'Chapters, when a district runs out', async () => { await read(p); for (let i = 0; i < 6 && await next(p); i++) await read(p); await chapters(p) })
  await screen('sister-district', 'The sister district', async () => { await p.click('Ribbonlock') })
  await screen('sister-fight', "The sister district's fight", async () => {
    for (const start of ['Layla marks', 'Asta watches', 'Zani leaves', 'Seed lets']) { await p.click(start); await p.settle(1500, 150); await read(p); await chapters(p); await p.click('Ribbonlock') }
    await p.click("The river’s receipt"); await p.settle(1500, 150); await read(p); await chapters(p); await p.click('Ribbonlock'); await p.click('Down to the lower steps'); await mission(p) })
  await screen('shared-mission', 'A mission two fives share', async () => {
    await fight(p); await p.click('Continue'); await chapters(p); await p.click('Ribbonlock'); await p.click('Light Ribbonlock'); await mission(p); await fight(p); await p.click('Continue')
    await chapters(p); await p.click("The two banks’ challenge") })
  await check('After closing the app, both districts keep their progress', async () => {
    await p.reload(); await chapters(p); const t = await p.text(); await nav(p, 'Heroines'); if (await p.has('Back to Heroines')) await p.click('Back to Heroines')
    await p.click('Almond Eye'); return /two banks|Continue/i.test(t) && /Rank 1/.test(await p.text()) })
}
