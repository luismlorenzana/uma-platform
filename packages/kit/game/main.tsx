// The test game: the whole shell on an invented scene, with nothing of any real game in it.
//   ?game=farm, quest or cyberpunk    ?theme=<one of them> puts another game's look on it
// `pnpm --filter @luismlorenzana/uma-kit game:built` builds it, so it can be installed, played offline and updated.
import { isGame, type Game } from '@luismlorenzana/uma-engine'
import type { GameWords } from '@luismlorenzana/uma-engine/react'
import { samplePack, sketchLayer } from '@luismlorenzana/uma-engine/sample'
import '@luismlorenzana/uma-engine/engine.css'
import '@luismlorenzana/uma-engine/themes/farm.css'
import '@luismlorenzana/uma-engine/themes/quest.css'
import '@luismlorenzana/uma-engine/themes/cyberpunk.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router'
import { registerSW } from 'virtual:pwa-register'
import { GameShell, playedShare } from '../src/game/index.js'

const asked = new URLSearchParams(location.search)
for (const key of ['game', 'theme']) { const value = asked.get(key); if (value) sessionStorage.setItem(key, value) }
const kept = sessionStorage.getItem('game'), game: Game = isGame(kept) ? kept : 'farm', theme = sessionStorage.getItem('theme') ?? game
const words: GameWords = {
  title: 'The test game', tagline: 'Nothing here is real', office: 'the tester', askName: 'What should everybody call you?', askHeroine: 'Who do you want to see?', begin: 'New game',
  tiers: { met: 'You two have met', friend: 'Friends', trusted: 'She trusts you', dating: 'You’re together', 'true-love': 'You promised' },
}
document.documentElement.dataset.build = import.meta.env.VITE_BUILD ?? 'local'
const { ref, read } = await samplePack(game)
createRoot(document.getElementById('root')!).render(
  <StrictMode><BrowserRouter><Routes>
    <Route path="/*" element={<GameShell game={game} theme={theme} words={words} firebase="local" registerSW={registerSW} sample={{ ref, read }} record={async () => ({ default: { heart: (at) => playedShare(at, ['heroine/sample-heroine/met', 'heroine/sample-heroine/friend-1']), deed: () => 0 } })} extensions={[{ id: 'sketch', art: [sketchLayer(game)] }]} />} />
  </Routes></BrowserRouter></StrictMode>)
