// The shared record on the screen: six sides round a middle, two for each world, filling in that world's colour. It's the player's to
// see. Nobody inside a world ever says what it is.
import { GAMES, isWhole, litSides, SIDES, TRUE_ENDING, trueEnding, type Game, type RecordSide, type Side, type StoryState } from '@luismlorenzana/uma-engine'
import { useGame } from '@luismlorenzana/uma-engine/react'
import { useEffect, useState, type CSSProperties } from 'react'
import { useRecord } from './index.js'

const WORLDS: Record<Game, { title: string; colour: string; heart: string; deed: string }> = {
  farm: { title: 'Uma Farm', colour: '#f6b95b', heart: 'Hearts', deed: 'Nights' },
  quest: { title: 'Uma Quest', colour: '#e0738a', heart: 'Hearts', deed: 'Roads' },
  cyberpunk: { title: 'Uma Cyberpunk', colour: '#3fdbe2', heart: 'Hearts', deed: 'Missions' },
}
/** Clockwise from the top left, so each world's two sit together. */
const ROUND: readonly [Game, Side][] = [['farm', 'heart'], ['farm', 'deed'], ['cyberpunk', 'heart'], ['cyberpunk', 'deed'], ['quest', 'heart'], ['quest', 'deed']]
const at = (n: number, r: number): [number, number] => { const a = (n * Math.PI) / 3 - Math.PI * (5 / 6); return [100 + r * Math.cos(a), 100 + r * Math.sin(a)] }
const wedge = (n: number, from: number, to: number) => [at(n, from), at(n, to), at(n + 1, to), at(n + 1, from)].map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ')
const INNER = 24, OUTER = 92

/** How far a side has come, in words. */
export const howFar = ({ progress }: RecordSide): string => (progress === 1 ? 'Lit' : progress >= 0.75 ? 'Nearly' : progress >= 0.4 ? 'Halfway' : progress > 0 ? 'A glimmer' : 'Dark')
const COUNT = ['None', 'One', 'Two', 'Three', 'Four', 'Five', 'All six']

export default function Light() {
  const { back, go, state, session, library, config } = useGame(), { record, from } = useRecord(), lit = litSides(record), whole = isWhole(record)
  const [there, setThere] = useState(false), open = trueEnding(record, state<StoryState>('story')) === 'open'
  useEffect(() => { let here = true; if (open) void library.find(TRUE_ENDING, 'scene').then((piece) => { if (here) setThere(!!piece) }, () => undefined); return () => { here = false } }, [open, library])
  const account = config.app?.account, row: CSSProperties = { display: 'flex', flexWrap: 'wrap', gap: '0 .6em', alignItems: 'baseline', padding: '.28em 0' }
  return (
    <section className="ue-pick" data-whole={whole || undefined}>
      <header><button type="button" className="ue-button" autoFocus onClick={() => back()}>Back</button><h2>The light</h2><p>{COUNT[lit]} lit</p></header>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 40%) minmax(0, 1fr)', gap: '1.4em', alignItems: 'center', minHeight: 0 }}>
        <svg viewBox="0 0 200 200" role="img" aria-label={`${COUNT[lit]} of six sides lit`} style={{ width: '100%', maxHeight: '62cqh' }}>
          {ROUND.map(([game, side], n) => {
            const { progress } = record.sides[game][side], { colour } = WORLDS[game]
            return <g key={`${game}/${side}`} data-side={`${game}/${side}`} data-lit={progress === 1 || undefined}>
              <polygon points={wedge(n, INNER, OUTER)} fill={colour} fillOpacity={0.12} stroke={colour} strokeOpacity={0.55} strokeWidth="1.2" />
              {progress > 0 && <polygon points={wedge(n, INNER, INNER + (OUTER - INNER) * Math.max(0.08, progress))} fill={colour} fillOpacity={progress === 1 ? 1 : 0.62} />}
            </g>
          })}
          <circle cx="100" cy="100" r="15" fill={whole ? '#fffdf4' : 'none'} stroke="#fffdf4" strokeOpacity={whole ? 1 : 0.3} strokeWidth="1.5" />
        </svg>
        <div>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>{GAMES.map((game) => (
            <li key={game} style={row}><i aria-hidden style={{ width: '.7em', height: '.7em', borderRadius: '50%', background: WORLDS[game].colour, flex: 'none' }} /><b style={{ whiteSpace: 'nowrap' }}>{WORLDS[game].title}</b>
              <span>{SIDES.map((side) => `${WORLDS[game][side]}: ${howFar(record.sides[game][side]).toLowerCase()}`).join(' · ')}</span></li>
          ))}</ul>
          {from === 'device' && account && !account.signedIn && !account.later && <p style={{ margin: '.9em 0 0', opacity: 0.8 }}>Sign in, and what you do in the other two games shows here too.</p>}
          {from === 'device' && (!account || account.signedIn || account.later) && <p style={{ margin: '.9em 0 0', opacity: 0.8 }}>This is what this device knows. The other two games join in {account?.later && !account.signedIn ? 'later' : 'once you’re online'}.</p>}
          {open && there && <button type="button" className="ue-button" data-main style={{ marginTop: '1em' }} onClick={() => { void session.play(TRUE_ENDING).then((played) => { if (played.ok) go('scene') }) }}>Follow it</button>}
        </div>
      </div>
    </section>
  )
}
