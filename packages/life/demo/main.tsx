// The bond half on its own, for looking at.   ?game=farm   &at=new (a new game), friends (a few days in), dating,
// festival (the one with a scene), birthday (hers, today), late (two days after it), love (True Love, with her ending ahead)
// friend (one of the ten's friendship road, just before Trusted) or friend-ending (and her ending)
// It plays the stand-in story's roads once demo/roads.mjs has fetched them, and its own short one until then (&road=own).
import { isGame, type Game, type Piece } from '@luismlorenzana/uma-engine'
import { NextApp, type GameWords } from '@luismlorenzana/uma-engine/react'
import '@luismlorenzana/uma-engine/engine.css'
import '@luismlorenzana/uma-engine/themes/farm.css'
import '@luismlorenzana/uma-engine/themes/quest.css'
import '@luismlorenzana/uma-engine/themes/cyberpunk.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { birthdayOf, CALENDARS, STRANGER, type Bond, type LifeState } from '../src/index.js'
import { lifeExtension } from '../src/react/index.js'
import { lifeModule as life } from '../src/react/life.js'
import '../src/react/life.css'
import '../src/react/looks/quest.css'
import '../src/react/looks/cyberpunk.css'
import { drawnLayer } from './draw.js'
import './hands.js'
import { demoPack } from './pack.js'

const asked = new URLSearchParams(location.search), g = asked.get('game')
if (isGame(g)) sessionStorage.setItem('game', g)
if (asked.has('at')) sessionStorage.setItem('at', asked.get('at')!)
const STARTS_AT = ['new', 'friends', 'dating', 'festival', 'birthday', 'late', 'love', 'friend', 'friend-ending']
const game = (sessionStorage.getItem('game') ?? 'farm') as Game, wanted = sessionStorage.getItem('at') ?? 'new', at = STARTS_AT.includes(wanted) ? wanted : 'new'
const b = (over: Partial<Bond>): Bond => ({ ...STRANGER, tier: 'met', steps: 1, ...over })
/** Places to start from, so a date can be looked at without a fortnight of play. */
const STARTS: Record<string, Partial<LifeState>> = {
  new: {},
  friends: { day: 5, first: 'hanne', taught: ['bar', 'page'], bonds: { hanne: b({ tier: 'friend', steps: 2, together: 3, bar: 45, seen: 4 }), lotte: b({ tier: 'friend', steps: 2, together: 1, bar: 20, seen: 3 }), signe: b({ together: 1, bar: 10, seen: 4 }) } },
  dating: { day: 6, first: 'hanne', taught: ['bar', 'page'], bonds: { hanne: b({ tier: 'dating', steps: 6, bar: 60, dates: 2, seen: 5 }), odile: b({ tier: 'trusted', steps: 5, together: 5, bar: 35, seen: 4 }), lotte: b({ tier: 'friend', steps: 2, together: 2, bar: 100, seen: 5 }), sunniva: b({ tier: 'friend', steps: 4, bar: 20, seen: 2 }), petra: b({ together: 2, bar: 0, seen: 3 }) } },
}
const tiers = { met: 'You’ve met', friend: 'Friends', trusted: 'She trusts you', dating: 'You’re together', 'true-love': 'You promised' }
const words: Record<Game, GameWords> = {
  farm: { title: 'Uma Farm', tagline: 'A lamplit city that knows everybody', office: 'the mayor', askName: 'What does the city call you?', askHeroine: 'Who’s banging on your door?', begin: 'New game', tiers },
  quest: { title: 'Uma Quest', tagline: 'Five kingdoms, one crown, no plan', office: 'the Crownbearer', askName: 'What name goes in the song?', askHeroine: 'Who do you meet first?', begin: 'New game', tiers },
  cyberpunk: { title: 'Uma Cyberpunk', tagline: 'Rigs up. Lights out.', office: 'Captain', askName: 'Captain on record?', askHeroine: 'Who do you hear first?', begin: 'New game', tiers },
}
STARTS.love = { ...STARTS.dating, day: 20, bonds: { ...STARTS.dating!.bonds, hanne: b({ tier: 'dating', steps: 6, bar: 80, dates: 5, seen: 19 }) } }
STARTS.friend = { ...STARTS.dating, day: 9, bonds: { ...STARTS.dating!.bonds, petra: b({ tier: 'friend', steps: 4, together: 4, bar: 60, seen: 8 }) } }
STARTS['friend-ending'] = { ...STARTS.friend, day: 14, bonds: { ...STARTS.friend!.bonds, petra: b({ tier: 'trusted', steps: 5, together: 5, bar: 60, seen: 13 }) } }
// Days that come round once a year, so they can be looked at without waiting for them.
const FESTIVALS: Record<Game, string> = { farm: 'lantern-night', quest: 'tourney-of-five', cyberpunk: 'charter-day' }
const dayOf = ({ season, day }: { season: number; day: number }) => season * 30 + day
if (at === 'festival') { const day = dayOf(CALENDARS[game].festivals.find((f) => f.id === FESTIVALS[game])!); STARTS.festival = { ...STARTS.dating, day: day === 1 ? 121 : day } }
if (at === 'birthday' || at === 'late') STARTS[at] = { ...STARTS.dating, day: dayOf(birthdayOf(game, 'hanne')) + (at === 'late' ? 2 : 0) }
// On the ship, the first five have come aboard in `dating`. In `friends` it's about to reach them.
if (game === 'cyberpunk' && !['new', 'friends'].includes(at)) for (const id of ['hanne', 'odile', 'bryn', 'maren', 'sunniva', ...(at.startsWith('friend') ? ['petra'] : [])]) STARTS[at]!.bonds![id] = { ...(STARTS[at]!.bonds![id] ?? STRANGER), aboard: true }
const start = { ...lifeExtension, module: { ...life, start: (world: Parameters<typeof life.start>[0]) => ({ ...life.start(world), ...STARTS[at] }) } }
if (asked.has('road')) sessionStorage.setItem('road', asked.get('road')!)
const road = sessionStorage.getItem('road') === 'own' ? undefined : await fetch(`/roads/${game}.json`).then((r) => r.json() as Promise<Piece[]>).catch(() => undefined)
const { ref, read } = await demoPack(game, road)
createRoot(document.getElementById('root')!).render(
  <StrictMode><BrowserRouter><Routes>
    <Route path="/next/*" element={<NextApp game={game} words={words[game]} owner={`demo-${at}${road ? '-road' : ''}`} headers={async () => ({})} sample={{ ref, read }} extensions={[start, { id: 'drawn', art: [drawnLayer] }]} open={{ cloud: false }} />} />
    <Route path="*" element={<Navigate to="/next" replace />} />
  </Routes></BrowserRouter></StrictMode>)
