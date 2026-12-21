import { useEffect, useState, type ReactNode } from 'react'
import { loadDialogueFrame, type DialogueFrame, type DialoguePortraitChoice, type ReadDialogueFrame } from './portrait.js'

async function openFrame(bytes: Uint8Array, frame: DialogueFrame) {
  const url = URL.createObjectURL(new Blob([Uint8Array.from(bytes)]))
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    if (image.naturalWidth !== frame.width || image.naturalHeight !== frame.height) throw new Error('Dialogue frame dimensions changed')
    return url
  } catch (error) {
    URL.revokeObjectURL(url)
    throw error
  }
}

export interface FullFramePortraitProps {
  /** Identifies the active line, branch or replay cursor within the native save. */
  identity: string
  label: string
  choices: readonly DialoguePortraitChoice[]
  read: ReadDialogueFrame
  /** At most one known upcoming frame. The authenticated reader owns the byte cache. */
  preload?: DialogueFrame
  fallback?: ReactNode
  className?: string
}

export function FullFramePortrait({ identity, label, choices, read, preload, fallback, className }: FullFramePortraitProps) {
  const [visible, setVisible] = useState<{ identity: string; choices: typeof choices; url: string }>()
  useEffect(() => {
    const work = new AbortController()
    let shown: string | undefined
    const close = (url: string) => URL.revokeObjectURL(url)
    void loadDialogueFrame(choices, read, openFrame, close, work.signal).then(url => {
      if (!url) return
      if (work.signal.aborted) { close(url); return }
      shown = url
      setVisible({ identity, choices, url })
    })
    return () => { work.abort(); if (shown) close(shown) }
  }, [identity, choices, read])
  useEffect(() => {
    if (preload && !choices.some(({ frame }) => frame.sha256 === preload.sha256)) void read(preload).catch(() => {})
  }, [preload, choices, read])
  const url = visible?.identity === identity && visible.choices === choices ? visible.url : undefined
  return <div className={className} data-dialogue-frame>
    {url ? <img src={url} alt={label} decoding="async" style={{ width: '100%', height: '100%', objectFit: 'contain' }}
      onError={() => setVisible(undefined)} /> : fallback ?? <span>{label}</span>}
  </div>
}
