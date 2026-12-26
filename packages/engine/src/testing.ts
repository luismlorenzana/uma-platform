/**
 * Plays a game's opening the way a player does, for each game's own test: a new game, its first scene, a reload in the
 * middle of it, the end, and the menu and back. The game mounts its real route; this only presses what's on the screen.
 */
export interface Stage {
  /** Renders the game from its title, fresh, as a reload does. */
  open(): Promise<void>
  /** Lets effects and storage finish. React's `act` around a short wait. */
  settle(ms?: number): Promise<void>
  /** React's `act`. */
  act(work: () => void): Promise<void>
}
/** `home` is all the words on the main screen it came back to, and `menu` the places the menu has. */
export interface Playthrough { title: string; leftAt: number; cameBackAt: number; end: string; home: string; menu: string[] }

export async function playOpening({ open, settle, act }: Stage, name = 'Rook'): Promise<Playthrough> {
  const all = <T extends Element>(css: string) => [...document.querySelectorAll<T>(css)]
  const labelOf = (b: Element) => b.getAttribute('aria-label') ?? b.textContent ?? ''
  // A button that's still disabled can't be pressed yet, so it isn't there yet.
  const find = (label: string) => all<HTMLButtonElement>('button').find((b) => !b.disabled && labelOf(b).includes(label))
  async function wait<T>(what: string, look: () => T | undefined | null | false): Promise<T> {
    for (let i = 0; i < 100; i++) { const found = look(); if (found) return found; await settle(20) }
    throw new Error(`${what} never came. On screen: ${document.body.textContent?.slice(0, 300)}`)
  }
  const press = async (label: string) => { const b = await wait(`"${label}"`, () => find(label)); await act(() => b.click()); await settle() }
  const scene = () => document.querySelector('.ue-scene')
  const at = () => Number(document.querySelector<HTMLElement>('[data-at]')?.dataset.at)
  /** One line on, whether or not its words have all appeared. */
  const on = async () => { const now = at(); for (let i = 0; i < 4 && scene() && at() === now; i++) { const b = find('Next') ?? find('Show the whole'); if (!b) return; await act(() => b.click()); await settle() } }

  await open()
  await press('New game')
  const input = await wait('The name', () => document.querySelector('input'))
  await act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, name)
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await press('That’s me')
  // With more than one story released, the player says whose comes first.
  await wait('Her first scene, or who to start with', () => document.querySelector('.ue-scene, .ue-cards button'))
  const first = document.querySelector<HTMLButtonElement>('.ue-cards button')
  if (first && !scene()) { await act(() => first.click()); await settle() }
  const title = (await wait('Her first scene', scene)).getAttribute('aria-label') ?? ''
  await on(); await on()
  const leftAt = at()
  await settle(60)

  await open()
  await press('Continue')
  await wait('The same scene', scene)
  const cameBackAt = at()
  for (let i = 0; i < 80 && scene(); i++) {
    const answer = document.querySelector<HTMLButtonElement>('.ue-choices button')
    if (answer) { await settle(340); await act(() => answer.click()); await settle(300) } else await on()
  }
  // The shell's own card, or a track's in its place, such as Life's: the one button there is once the scene has gone, with the
  // tier in bold.
  const end = await wait('What it gave', () => {
    if (scene() || document.querySelector('.ue-wait')) return undefined
    const [only, more] = all<HTMLButtonElement>('.ue-root button')
    return only && !more && only.querySelector('b') ? only : undefined
  })
  const given = end.querySelector('b')?.textContent ?? ''
  await act(() => end.click())
  // Whichever track's main screen it is: something to read, once the card is gone and nothing is loading.
  const home = await wait('The main screen', () => !end.isConnected && !document.querySelector('.ue-scene, .ue-wait') && document.querySelector('.ue-root')?.textContent?.trim())
  // A track may show something of its own first, such as her page, with its own way back to the day.
  for (let i = 0; i < 5 && !document.querySelector('.ue-menu-button'); i++) {
    const back = all<HTMLButtonElement>('button').find((b) => /^(?:back\b|close$|find )/i.test(labelOf(b).trim()))
    if (back) await act(() => back.click())
    await settle(60)
  }
  const open_ = await wait('The menu’s button', () => document.querySelector<HTMLButtonElement>('.ue-menu-button'))
  await act(() => open_.click())
  const menu = await wait('The menu', () => { const places = all('.ue-menu nav button').map((b) => b.textContent?.trim() ?? ''); return places.length > 0 && places })
  await press('Back')
  await wait('The day again', () => document.querySelector('.ue-menu-button'))
  return { title, leftAt, cameBackAt, end: given, home, menu }
}
