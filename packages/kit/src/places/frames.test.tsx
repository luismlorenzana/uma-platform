// The boot gates render on the server with a game's words, and show nothing of the game before it's ready.
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { BootGates } from './BootGates.js'

const html = (node: React.ReactNode) => renderToStaticMarkup(<MemoryRouter>{node}</MemoryRouter>)

describe('the boot gates', () => {
  it('show the splash, then sign-in, before anything of the game', () => {
    const boot = async () => ({ firstLaunch: false })
    const splash = html(<BootGates auth={{ ready: false, authRequired: true, user: null, signIn: async () => {} }} boot={boot} words={{ name: 'Uma Test' }}><p>The game</p></BootGates>)
    expect(splash).toContain('Uma Test')
    expect(splash).not.toContain('The game')
    const signIn = html(<BootGates auth={{ ready: true, authRequired: true, user: null, signIn: async () => {} }} boot={boot} words={{ name: 'Uma Test', signIn: 'Come in' }}><p>The game</p></BootGates>)
    expect(signIn).toContain('Come in')
    expect(signIn).not.toContain('The game')
  })
})
