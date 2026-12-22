// @vitest-environment jsdom
// Tier marks follow the eligibility of the current portrayal (UC68).
import 'fake-indexeddb/auto'
import type { Game, Tier } from '@luismlorenzana/uma-engine'
import { NextApp } from '@luismlorenzana/uma-engine/react'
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
  road.push({ id: 'hold/stand-in', kind: 'hold', source: 'stand-in', data: { heroines: ['petra'], serves: [], why: 'Test portrayal policy.' } })
  const { ref, read } = await demoPack(game, road)
  const Only = () => { const [on, setOn] = useState(false); useEffect(() => setOn(true), []); return on ? <TierMoment heroine={heroine} tier={tier} played={{ scene: `heroine/${heroine}/${tier}`, heroine, answers: {}, earned: [`tier/${tier}`] } as never} onDone={() => undefined} /> : null }
  root = createRoot(document.body.appendChild(document.createElement('div')))
  await act(async () => { root!.render(<MemoryRouter initialEntries={['/next/only']}><Routes><Route path="/next/*" element={
    <NextApp game={game} words={{ title: '', tagline: '', office: 'Mayor', askName: '', askHeroine: '', begin: '', tiers }} owner={`tier-${game}-${heroine}-${tier}`} headers={async () => ({})} sample={{ ref, read }} open={{ cloud: false }}
      extensions={[{ id: 'life', module: lifeModule, screens: [{ path: 'only', title: 'Only', load: async () => ({ default: Only }) }] }]} />} /></Routes></MemoryRouter>) })
  for (let i = 0; i < 100 && !document.querySelector('.ul-tier'); i++) await act(() => new Promise<void>((r) => { setTimeout(r, 20) }))
  return document.querySelector<HTMLElement>('.ul-tier')!
}

it.each(['farm', 'quest', 'cyberpunk'] as const)('%s: shows a friend her trust, and nothing past it', async (game) => {
  const at = await shown(game, 'petra', 'trusted')
  expect(at.textContent).toContain('She trusts you')
  expect(at.querySelectorAll('.ul-tier-marks i')).toHaveLength(3); expect(at.querySelectorAll('.ul-tier-marks i:not([data-on])')).toHaveLength(0)
  expect(at.textContent).not.toMatch(/evening|night’s yours|ask for|courtship|date|love/i)
})
it('shows everyone else the five marks, with the newest one setting', async () => {
  const at = await shown('farm', 'hanne', 'trusted')
  expect(at.querySelectorAll('.ul-tier-marks i')).toHaveLength(5); expect(at.querySelectorAll('.ul-tier-marks i[data-on]')).toHaveLength(3); expect(at.querySelectorAll('.ul-tier-marks i[data-new]')).toHaveLength(1)
})
