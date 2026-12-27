// @vitest-environment jsdom
// The moment a tier is earned: every Heroine's road has five marks, and the newest one sets.
import 'fake-indexeddb/auto'
import type { Game, Tier } from '@luismlorenzana/uma-engine'
import { GameApp } from '@luismlorenzana/uma-engine/react'
import { act, useEffect, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, expect, it, vi } from 'vitest'
import { demoPack, demoPieces } from '../../demo/pack.js'
import { lifeModule } from './life.js'
import TierMoment from './Tier.js'

let root: Root | undefined
afterEach(() => { act(() => root?.unmount()); document.body.innerHTML = ''; vi.unstubAllGlobals() })
const tiers = { met: 'Met', friend: 'Friends', trusted: 'She trusts you', dating: 'Together', 'true-love': 'Promised' }

async function shown(game: Game, heroine: string, tier: Tier): Promise<HTMLElement> {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true); vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }))
  const road = JSON.parse(JSON.stringify(demoPieces().filter((p) => p.id.startsWith('heroine/hanne/'))).replaceAll('"hanne"', '"anyone"').replaceAll('heroine/hanne/', 'heroine/anyone/')) as ReturnType<typeof demoPieces>
  const { ref, read } = await demoPack(game, road)
  const Only = () => { const [on, setOn] = useState(false); useEffect(() => setOn(true), []); return on ? <TierMoment heroine={heroine} tier={tier} played={{ scene: `heroine/${heroine}/${tier}`, heroine, answers: {}, earned: [`tier/${tier}`] } as never} onDone={() => undefined} /> : null }
  root = createRoot(document.body.appendChild(document.createElement('div')))
  await act(async () => { root!.render(<MemoryRouter initialEntries={['/only']}><Routes><Route path="/*" element={
    <GameApp game={game} words={{ title: '', tagline: '', office: 'Mayor', askName: '', askHeroine: '', begin: '', tiers }} owner={`tier-${game}-${heroine}-${tier}`} headers={async () => ({})} sample={{ ref, read }} open={{ cloud: false }}
      extensions={[{ id: 'life', module: lifeModule, screens: [{ path: 'only', title: 'Only', load: async () => ({ default: Only }) }] }]} />} /></Routes></MemoryRouter>) })
  for (let i = 0; i < 100 && !document.querySelector('.ul-tier'); i++) await act(() => new Promise<void>((r) => { setTimeout(r, 20) }))
  return document.querySelector<HTMLElement>('.ul-tier')!
}

it.each(['farm', 'quest', 'cyberpunk'] as const)('%s: shows five marks for anybody, with the newest one setting', async (game) => {
  const at = await shown(game, 'petra', 'trusted')
  expect(at.textContent).toContain('She trusts you')
  expect(at.querySelectorAll('.ul-tier-marks i')).toHaveLength(5); expect(at.querySelectorAll('.ul-tier-marks i[data-on]')).toHaveLength(3); expect(at.querySelectorAll('.ul-tier-marks i[data-new]')).toHaveLength(1)
})
