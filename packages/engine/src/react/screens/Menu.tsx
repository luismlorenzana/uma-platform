import { useEffect, type ReactNode } from 'react'
import type { MenuEntry, MenuPlace } from '../extension.js'
import { useGame } from '../context.js'
import { useChats } from './Chats.js'

/** The two things on screen while playing: the day in one corner, the menu in another. */
export function Hud({ day }: { day: boolean }) {
  const { session, go, sound, buzz } = useGame()
  const tell = day && session.tell()
  return <>
    {tell && <p className="ue-day">{tell}</p>}
    <button type="button" className="ue-menu-button" aria-label="Menu" onClick={() => { sound.play('ui/move'); buzz('tap'); go('menu') }}><span className="ue-dots"><i /><i /><i /></span></button>
  </>
}

// One line each, in the game's own ink.
const ICON: Record<MenuPlace | 'journal' | 'talks' | 'settings' | 'title', ReactNode> = {
  talks: <><path d="M4 5h11a1.5 1.5 0 0 1 1.5 1.5v6A1.5 1.5 0 0 1 15 14H9l-3.5 3v-3H4a1.5 1.5 0 0 1-1.5-1.5v-6A1.5 1.5 0 0 1 4 5z" /><path d="M19 9h1a1.5 1.5 0 0 1 1.5 1.5v5A1.5 1.5 0 0 1 20 17h-1v2.5L16 17h-4" /></>,
  heroines: <><circle cx="9" cy="8" r="3.4" /><path d="M2.8 20c.4-4 2.9-6 6.2-6s5.8 2 6.2 6M15.5 5.2a3.2 3.2 0 0 1 0 5.9M17.6 14.4c2.2.7 3.4 2.5 3.6 5.6" /></>,
  calendar: <><rect x="3.5" y="5" width="17" height="15.5" rx="2" /><path d="M3.5 10h17M8 2.8V7M16 2.8V7" /></>,
  journal: <path d="M5 3.5h12.5a1.5 1.5 0 0 1 1.5 1.5v15.5H6.5A1.5 1.5 0 0 1 5 19zM5 19a1.5 1.5 0 0 1 1.5-1.5H19M9 8h6M9 11.5h4" />,
  map: <path d="M3.5 6.5 9 4l6 2.5L20.5 4v13.5L15 20l-6-2.5L3.5 20zM9 4v13.5M15 6.5V20" />,
  record: <path d="M12 3.5 14.6 9l6 .8-4.4 4.2 1.1 6L12 17.1 6.7 20l1.1-6L3.4 9.8l6-.8z" />,
  more: <path d="M4.5 4.5h6v6h-6zM13.5 4.5h6v6h-6zM4.5 13.5h6v6h-6zM13.5 13.5h6v6h-6z" />,
  settings: <><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2.2" /><circle cx="9" cy="17" r="2.2" /></>,
  title: <path d="M3.5 11.5 12 4l8.5 7.5M6 9.8V20h12V9.8M10 20v-5.5h4V20" />,
}
const ORDER: readonly MenuPlace[] = ['heroines', 'calendar', 'map', 'record', 'more']

/** Everywhere the player can go from the day. A place this game hasn't got isn't shown. */
export default function Menu() {
  const { config, session, save, view, go, back, sound, buzz } = useGame(), chats = useChats(), fresh = chats?.filter((chat) => chat.fresh).length ?? 0
  useEffect(() => { if (view.ready && !save) go('') }, [view.ready, save, go])
  useEscape(back)
  if (!save) return null
  const theirs: MenuEntry[] = config.extensions.flatMap((e) => [
    ...(e.menu ?? []),
    ...(e.screens ?? []).filter((s) => !s.home && s.menu !== false).map((s): MenuEntry => ({ at: 'more', title: s.title, path: s.path })),
  ])
  const titleOf = ({ title }: MenuEntry) => (typeof title === 'string' ? title : title[config.game])
  const [before, after] = [ORDER.slice(0, 2), ORDER.slice(2)].map((places) => places.flatMap((at) => theirs.filter((e) => e.at === at)))
  const entry = (icon: keyof typeof ICON, title: string, path: string, mark = 0) => (
    <button key={path} type="button" className="ue-place-button" data-mark={mark || undefined} aria-label={mark ? `${title}, ${mark} new` : undefined} onClick={() => { sound.play('ui/choose'); buzz('tap'); go(path) }}>
      <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{ICON[icon]}</svg><b>{title}</b></button>
  )
  return (
    <section className="ue-pick ue-menu">
      <header><button type="button" className="ue-button" autoFocus onClick={() => back()}>Back</button><h2>{save.player.name}</h2><p>{[config.words.office, session.tell()].filter(Boolean).join(' · ')}</p></header>
      <nav aria-label="Menu">
        {before!.map((e) => entry(e.at, titleOf(e), e.path))}
        {entry('journal', 'Journal', 'journal')}
        {!!chats?.length && entry('talks', 'Talks', 'talks', fresh)}
        {after!.map((e) => entry(e.at, titleOf(e), e.path))}
        {entry('settings', 'Settings', 'settings')}
        {entry('title', 'Title', '')}
      </nav>
    </section>
  )
}

/** Escape does what Back does, on a computer. */
export function useEscape(back: () => void) {
  useEffect(() => {
    const on = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('.ue-sheet')) back() }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [back])
}
