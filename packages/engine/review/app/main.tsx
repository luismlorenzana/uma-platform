// The shell on its own, for looking at: ?game=farm, quest or cyberpunk. The games mount the same thing. With &saves=two,
// once a game has begun, another device has a game of its own online.
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router'
import { GameDatabase } from '../../src/device/index.js'
import { isGame, type CloudSave, type Game } from '../../src/index.js'
import { GameApp, type GameWords } from '../../src/react/index.js'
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
const two = new URLSearchParams(location.search).get('saves') === 'two'
if (two) {
  const mine = (await new GameDatabase(game).saves.get('review'))?.save, real = window.fetch.bind(window)
  let online: CloudSave = { revision: mine ? 1 : 0, device: 'tablet', save: mine ? { ...mine, id: 'another-game', device: 'tablet', player: { name: 'Wren', pronouns: 'they' }, savedAt: mine.savedAt - 7_200_000 } : null }
  window.fetch = async (url, init) => {
    if (url !== '/api/save') return real(url, init)
    if (init?.method === 'PUT') online = { ...(JSON.parse(String(init.body)) as CloudSave), revision: online.revision + 1 }
    return new Response(JSON.stringify(online))
  }
}
const { ref, read } = await samplePack(game)
createRoot(document.getElementById('root')!).render(
  <StrictMode><BrowserRouter><Routes>
    <Route path="/*" element={<GameApp game={game} words={words[game]} owner="review" headers={async () => ({})} sample={{ ref, read }} extensions={[{ id: 'sketch', art: [sketchLayer(game)] }]} open={{ cloud: two }} />} />
  </Routes></BrowserRouter></StrictMode>)
