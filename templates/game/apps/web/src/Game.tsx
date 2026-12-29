// The game: uma-kit's shell with this game's look, words and parts. Everything it does alike in all three games is there.
import '@luismlorenzana/uma-engine/engine.css'
import '@luismlorenzana/uma-engine/themes/__GAME__.css'
import '@luismlorenzana/uma-life/life.css'
import '@luismlorenzana/uma-life/__GAME__.css'
import { GameShell, type GameShellProps } from '@luismlorenzana/uma-kit/game'
import { use } from 'react'
import { FIREBASE, LOCAL_OPENING } from './firebase'
import { EXTENSIONS, GAME, WORDS } from './settings'

// Phone tests and local development are the only callers of the sample.
const sample = LOCAL_OPENING ? import('@luismlorenzana/uma-engine/sample').then(({ samplePack }) => samplePack(GAME)) : undefined

/** What fills this game's part of the record the three games share. It comes once the game is open. */
const record = () => import('./sides')

export default function Game({ registerSW }: Pick<GameShellProps, 'registerSW'>) {
  return <GameShell game={GAME} words={WORDS} extensions={EXTENSIONS} firebase={FIREBASE} {...(sample && { sample: use(sample) })} record={record} {...(registerSW && { registerSW })} />
}
