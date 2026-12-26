// An invented fight for the skeleton's own test, plugged in the way the contracts say: its rules loaded as the game opens, a screen to
// fight on, the fight a scene opens, and the playthrough's steps. It's won by guarding when the foe winds up, and lost by never guarding.
export const extension = (scope) => `import type { Extension } from '@luismlorenzana/uma-engine/react'

export default {
  id: 'rpg',
  module: () => import('@${scope}/rules/battle').then((m) => m.rpg),
  screens: [{ path: 'yard', title: 'The yard', load: () => import('./Yard') }],
  battle: { load: () => import('./Yard') },
} satisfies Extension
`

export const screen = (scope) => `import type { RpgCommand, RpgState } from '@${scope}/rules/battle'
import { useGame, type StoryBattleProps } from '@luismlorenzana/uma-engine/react'
import { useState } from 'react'

export default function Yard({ encounter, onDone }: Partial<StoryBattleProps>) {
  const { send, go, state } = useGame(), before = state<RpgState>('rpg'), [turn, setTurn] = useState(0), [goose, setGoose] = useState(3), [lost, setLost] = useState(false)
  const winding = turn % 2 === 1, over = lost || goose === 0
  const tell = (won: boolean) => { const fought: RpgCommand = { type: 'rpg/fought', won }; send(fought) }
  const act = (guard: boolean) => {
    if (winding && !guard) { setLost(true); tell(false); return }
    if (!guard && goose === 1) tell(true)
    if (!guard) setGoose(goose - 1)
    setTurn(turn + 1)
  }
  return (
    <section className="ue-pick" data-end={lost ? 'lost' : goose === 0 ? 'won' : undefined} data-winding={winding || undefined}>
      <header><h2>A goose in the yard</h2><p>{before?.won ? 'You’ve won ' + before.won + ' of ' + before.fought : 'It was here first'}</p></header>
      <p>{lost ? 'The goose has the yard now.' : goose === 0 ? 'The goose gives you the yard.' : winding ? 'It’s spreading its wings. Something’s coming.' : 'It’s looking the other way.'}</p>
      <div className="ue-row">{over ? <button type="button" className="ue-button" onClick={() => { if (onDone && encounter) onDone({ encounter, won: !lost, fought: [], barSpent: {}, moments: [] }); else go('home') }}>Go home</button> : <>
        <button type="button" className="ue-button" onClick={() => act(false)}>Shoo it</button>
        <button type="button" className="ue-button" onClick={() => act(true)}>Hold your ground</button></>}</div>
    </section>
  )
}
`

/** The playthrough's script with this fight in it, and nothing left to wait for. */
export function withFight(script) {
  const steps = `const STEPS = {
  toFight: async (page) => { await page.touch('.ue-menu-button'); await page.tap('The yard'); await page.until('.ue-pick header') },
  more: async (page) => { await page.at('fight', '/yard'); page.count('fight', 1) },
  async fight(page, how) {
    while (!await page.has('.ue-pick[data-end]')) await page.tap(how === 'well' && await page.has('.ue-pick[data-winding]') ? 'Hold your ground' : 'Shoo it')
    const end = await page.eval("document.querySelector('.ue-pick').dataset.end")
    await page.tap('Go home')
    return end
  },
}`
  const next = script.replace(/const NOT_YET = \{.*\}/, 'const NOT_YET = {}').replace('const STEPS = {}', steps)
  if (!next.includes('const NOT_YET = {}') || !next.includes('toFight:')) throw new Error('The playthrough’s script has changed, so the fight has nowhere to go')
  return next
}
