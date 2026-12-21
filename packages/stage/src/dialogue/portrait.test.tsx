import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { FullFramePortrait, createDialoguePortraitResolver, loadDialogueFrame, type DialoguePortraitOutfit } from './index.js'

const frame = (n: string) => ({ path: 'invented/images/' + n + '.png', sha256: n.repeat(64), bytes: 3, width: 90, height: 120 })
const request = { release: 'fixture-release', consumer: 'dialogue', actorId: 'crew-a', outfitId: 'pilot', expressionId: 'smile' }
const pilot: DialoguePortraitOutfit = { ...request, neutral: frame('a'), expressions: { smile: frame('b'), surprise: frame('c') } }
const shore: DialoguePortraitOutfit = { ...request, outfitId: 'shore', defaultNeutral: true, neutral: frame('d'), expressions: {} }

describe('full-frame dialogue', () => {
  it('only resolves the pinned speaker, outfit and consumer, with exact approved crop dimensions', () => {
    const resolve = createDialoguePortraitResolver([pilot, shore])
    expect(resolve(request).map(row => row.frame)).toEqual([frame('b'), frame('a'), frame('d')])
    expect(resolve({ ...request, expressionId: 'surprise' })[0]?.frame).toEqual(frame('c'))
    expect(resolve({ ...request, expressionId: 'absent' }).map(row => row.kind)).toEqual(['outfit-neutral', 'default-neutral'])
    expect(resolve({ ...request, outfitId: 'absent' }).map(row => row.kind)).toEqual(['default-neutral'])
    for (const override of [{ actorId: 'crew-b' }, { release: 'retained' }, { consumer: 'profile' }]) {
      expect(resolve({ ...request, ...override })).toEqual([])
    }
    expect(() => createDialoguePortraitResolver([{ ...pilot, expressions: { smile: { ...frame('b'), width: 91 } } }])).toThrow(/Neutral frame/)
  })

  it('ignores a preceding line when its verified image finishes after the replacement', async () => {
    const resolve = createDialoguePortraitResolver([pilot, shore])
    let finish: ((url: string) => void) | undefined
    const previous = new AbortController()
    const read = vi.fn(async () => new Uint8Array([1, 2, 3]))
    const close = vi.fn()
    const started = loadDialogueFrame(resolve(request), read, () => new Promise(r => { finish = r }), close, previous.signal)
    await Promise.resolve()
    previous.abort()
    const next = await loadDialogueFrame(resolve({ ...request, expressionId: 'surprise' }), read, async () => 'next', close, new AbortController().signal)
    finish?.('stale')
    expect(await started).toBeUndefined()
    expect(next).toBe('next')
    expect(close).toHaveBeenCalledExactlyOnceWith('stale')
  })

  it('continues to Neutral when an exact frame breaks and keeps a labelled accessible fallback', async () => {
    const resolve = createDialoguePortraitResolver([pilot])
    const read = vi.fn(async () => new Uint8Array(3))
    const open = vi.fn().mockRejectedValueOnce(new Error('broken')).mockResolvedValueOnce('neutral')
    expect(await loadDialogueFrame(resolve(request), read, open, () => {}, new AbortController().signal)).toBe('neutral')
    const label = renderToStaticMarkup(<FullFramePortrait identity="line-2" label="Officer A" choices={[]} read={read} />)
    expect(label).toContain('Officer A')
    expect(label).not.toContain('<img')
  })
})
