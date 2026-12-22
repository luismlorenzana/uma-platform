// The /next shell on its own, for looking at: ?game=farm, quest or cyberpunk. The games mount the same thing.
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { isGame, type Game } from '../../src/index.js'
import { NextApp, type GameWords } from '../../src/react/index.js'
import { samplePack } from '../../src/sample.js'
import { sketchLayer } from '../../src/sketch.js'
import '../../src/react/engine.css'
import '../../themes/farm.css'
import '../../themes/quest.css'
import '../../themes/cyberpunk.css'

const asked = new URLSearchParams(location.search).get('game')
if (isGame(asked)) sessionStorage.setItem('game', asked)
const game = (sessionStorage.getItem('game') ?? 'farm') as Game
const tiers = { met: 'You two have met', friend: 'Friends', trusted: 'She trusts you', dating: 'You’re together', 'true-love': 'You promised' }
const words: Record<Game, GameWords> = {
  farm: { title: 'Uma Farm', tagline: 'A lamplit city that knows everybody', office: 'the mayor', askName: 'What does the city call you?', askHeroine: 'Who do you meet first?', begin: 'New game', tiers },
  quest: { title: 'Uma Quest', tagline: 'Five kingdoms, one crown, no plan', office: 'the Crownbearer', askName: 'What name goes in the song?', askHeroine: 'Who do you meet first?', begin: 'New game', tiers },
  cyberpunk: { title: 'Uma Cyberpunk', tagline: 'Rigs up. Lights out.', office: 'Captain', askName: 'Captain on record?', askHeroine: 'Who do you meet first?', begin: 'New game', tiers },
}
const { ref, read } = await samplePack(game)
createRoot(document.getElementById('root')!).render(
  <StrictMode><BrowserRouter><Routes>
    <Route path="/next/*" element={<NextApp game={game} words={words[game]} owner="review" headers={async () => ({})} sample={{ ref, read }} extensions={[{ id: 'sketch', art: [sketchLayer(game)] }]} open={{ cloud: false }} />} />
    <Route path="*" element={<Navigate to="/next" replace />} />
  </Routes></BrowserRouter></StrictMode>)
