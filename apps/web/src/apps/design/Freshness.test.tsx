import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ago, behind, loadMerges, mergesOf, PULLS_PAGE, standing, type DesignBundle, type Game, type GitHubPull, type Merge } from './data'
import { Freshness } from './Freshness'

// Invented games and merges only.
const pull = (number: number, mergedAt: string | null, sha = `c${number}`): GitHubPull =>
  ({ number, title: `Invented change ${number}`, html_url: `https://github.com/o/game-one/pull/${number}`, merged_at: mergedAt, merge_commit_sha: sha })
const merge = (number: number, mergedAt: string): Merge => ({ number, title: `Invented change ${number}`, url: `https://github.com/o/game-one/pull/${number}`, mergedAt, commit: `c${number}` })
const cells = { bonds: null, place: null, fight: null, bigger: null } as unknown as Game['cells']
const game = (id: Game['id'], title: string, repo: string, main: Merge | null): Game => ({ id, title, repo, review: null, cells, packets: [], main })
const BUILT = '2027-01-02T12:00:00Z'
const bundle: DesignBundle = {
  schema: 1, builtAt: BUILT, milestone: 'M9', pillars: [], shared: [], shelf: null,
  games: [game('farm', 'Game One', 'o/game-one', merge(7, '2027-01-02T10:00:00Z')), game('quest', 'Game Two', 'o/game-two', null)],
  mechanics: { life: null, games: [
    { id: 'farm', lifeShared: null, export: { builtAt: BUILT, from: { branch: 'main', commit: 'c7', merge: merge(7, '2027-01-02T10:00:00Z') }, charts: [], stores: null } },
    { id: 'quest', lifeShared: null, export: { builtAt: BUILT, from: null, charts: [], stores: null, carried: true } },
  ] },
  screens: { areas: {}, routes: [], games: [{ id: 'farm', at: BUILT, routes: {}, from: { branch: 'main', commit: 'c6abcdef99', merge: null } }, { id: 'quest', at: null, routes: {} }] },
}
const NOW = Date.parse('2027-01-02T15:00:00Z')

describe('Uma Design: how old the page is', () => {
  it('reads GitHub’s pulls as merges, the latest first, and says when its page of pulls was full', () => {
    const live = mergesOf([pull(5, '2027-01-01T00:00:00Z'), pull(6, null), pull(9, '2027-01-02T14:00:00Z'), pull(8, '2027-01-02T13:00:00Z')])
    expect(live.merges.map((m) => m.number)).toEqual([9, 8, 5])
    expect(live.merges[0]).toEqual({ number: 9, title: 'Invented change 9', url: 'https://github.com/o/game-one/pull/9', mergedAt: '2027-01-02T14:00:00Z', commit: 'c9' })
    expect(live.full).toBe(false)
    expect(mergesOf(Array.from({ length: PULLS_PAGE }, (_, i) => pull(i + 1, null))).full).toBe(true)
  })
  it('asks GitHub for the pulls merged into main, updated last first', async () => {
    let asked = ''
    const fetcher = (async (url: string) => { asked = url; return new Response(JSON.stringify([pull(9, '2027-01-02T14:00:00Z')]), { status: 200 }) }) as unknown as typeof fetch
    expect((await loadMerges('o/game-one', fetcher)).merges.map((m) => m.number)).toEqual([9])
    expect(asked).toBe(`https://api.github.com/repos/o/game-one/pulls?state=closed&base=main&sort=updated&direction=desc&per_page=${PULLS_PAGE}`)
    await expect(loadMerges('o/game-one', (async () => new Response('', { status: 403 })) as unknown as typeof fetch)).rejects.toThrow(/403/)
  })
  it('counts the merges after the page was built, and how far behind each part is', () => {
    const live = mergesOf([pull(9, '2027-01-02T14:00:00Z'), pull(8, '2027-01-02T13:00:00Z'), pull(7, '2027-01-02T10:00:00Z')])
    expect(standing(BUILT, live, null)).toMatchObject({ since: 2, more: false, live: true, latest: { number: 9 } })
    expect(standing(BUILT, null, merge(7, '2027-01-02T10:00:00Z'))).toEqual({ latest: merge(7, '2027-01-02T10:00:00Z'), since: null, more: false, live: false })
    const allAfter = { merges: live.merges.slice(0, 2), full: true }
    expect(standing(BUILT, allAfter, null)).toMatchObject({ since: 2, more: true })
    expect([behind({ branch: 'main', commit: 'c9' }, live), behind({ branch: 'main', commit: 'c7' }, live), behind({ branch: 'main', commit: 'c1' }, live),
      behind({ branch: 'main' }, live), behind({ branch: 'main', commit: 'c9' }, null)]).toEqual([0, 2, null, null, null])
    expect([ago('2027-01-02T15:00:20Z', NOW), ago('2027-01-02T14:59:00Z', NOW), ago('2027-01-02T14:15:00Z', NOW), ago('2027-01-02T12:00:00Z', NOW), ago('2026-12-29T15:00:00Z', NOW)])
      .toEqual(['just now', '1 minute ago', '45 minutes ago', '3 hours ago', '4 days ago'])
  })
  it('reads as stale when a game merged after it was built, naming each part’s merge and how far behind it is', () => {
    const live = mergesOf([pull(9, '2027-01-02T14:00:00Z'), pull(8, '2027-01-02T13:00:00Z'), pull(7, '2027-01-02T10:00:00Z')])
    const out = renderToStaticMarkup(<Freshness bundle={bundle} live={{ farm: live, quest: 'error' }} now={NOW} />)
    for (const text of ['Built 3 hours ago', 'Out of date: 2 merges since it was built', 'Latest merge', '>#9</a>', '1 hour ago', '2 since this page',
      'Charts from main at', '>#7</a>', '(<code>c7</code>)', ', 2 behind', 'Screens from main at <code>c6abcde</code>',
      'GitHub couldn’t be read: that’s the latest when the page was built', 'No merge seen yet', 'Screens not recorded yet', 'Charts from a checkout it didn’t record']) expect(out).toContain(text)
  })
  it('reads as up to date once every game’s merges are in and none came after it', () => {
    const live = mergesOf([pull(7, '2027-01-02T10:00:00Z')])
    const out = renderToStaticMarkup(<Freshness bundle={bundle} live={{ farm: live, quest: mergesOf([]) }} now={NOW} />)
    expect(out).toContain('Up to date with each game’s main')
    expect(out).toContain(', the latest')
    expect(out).toContain('None since this page')
    expect(renderToStaticMarkup(<Freshness bundle={bundle} live={{}} now={NOW} />)).toContain('asking GitHub…')
    // A merge that landed before the page was finished, but after its charts were made: none since, yet behind.
    const early = mergesOf([pull(8, '2027-01-02T11:00:00Z'), pull(7, '2027-01-02T10:00:00Z')])
    const out2 = renderToStaticMarkup(<Freshness bundle={bundle} live={{ farm: early, quest: mergesOf([]) }} now={NOW} />)
    expect(out2).toContain('None since this page')
    expect(out2).toContain(', 1 behind')
    expect(out2).toContain('Behind: some charts or screens miss a game’s latest merge')
    expect(out2).not.toContain('Up to date')
  })
})
