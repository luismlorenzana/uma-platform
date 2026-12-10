import { useCallback, useEffect, useRef, useState } from 'react'
import { parseCyberpunkParties, type CyberpunkParties } from '@uma-platform/tiers'
import { ApiError, request } from '../../../api/client'
import { samePartyEdits } from './cyberpunk-party-model'

const route = '/api/ranker/parties/cyberpunk'
const storageKey = 'uma-ranker/cyberpunk-parties/draft/1'
type SaveStatus = 'loading' | 'saving' | 'saved' | 'error' | 'conflict'

function readDraft(): CyberpunkParties | null {
  try { return parseCyberpunkParties(JSON.parse(sessionStorage.getItem(storageKey) ?? 'null')) }
  catch { return null }
}

export function useCyberpunkParties(active: boolean) {
  const [cast, setCast] = useState<CyberpunkParties | null>(null)
  const [status, setStatus] = useState<SaveStatus>('loading')
  const [message, setMessage] = useState('')
  const saved = useRef<CyberpunkParties | null>(null)
  const wanted = useRef<CyberpunkParties | null>(null)
  const inFlight = useRef(false)
  const browserDraft = useRef(true)

  const show = useCallback((next: CyberpunkParties, dirty: boolean) => {
    wanted.current = next
    setCast(next)
    try {
      if (dirty) sessionStorage.setItem(storageKey, JSON.stringify(next))
      else sessionStorage.removeItem(storageKey)
      browserDraft.current = true
    } catch { browserDraft.current = false }
  }, [])

  const flush = useCallback(async () => {
    if (inFlight.current) return
    inFlight.current = true
    setStatus('saving')
    setMessage('')
    try {
      while (wanted.current && saved.current && !samePartyEdits(wanted.current, saved.current)) {
        const sent = wanted.current
        const result = await request<CyberpunkParties>(route, {
          method: 'PUT', body: JSON.stringify({ ...sent, revision: saved.current.revision }),
        })
        saved.current = result
        const latest = wanted.current
        const pending = !samePartyEdits(latest, result)
        show(pending ? { ...latest, revision: result.revision, updatedAt: result.updatedAt } : result, pending)
      }
      if (saved.current && wanted.current !== saved.current) show(saved.current, false)
      setStatus('saved')
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        const body = error.body as { current: unknown }
        const current = parseCyberpunkParties(body.current)
        saved.current = current
        show(current, false)
        setStatus('conflict')
        setMessage('Another editor saved first. Reloaded the latest parties. Your pending edits were discarded.')
      } else {
        const body = error instanceof ApiError ? error.body as { error?: string } | null : null
        setStatus('error')
        setMessage((body?.error ?? 'The parties could not be saved.') +
          (browserDraft.current ? ' This tab has your draft.' : ' Keep this page open to retry.'))
      }
    } finally { inFlight.current = false }
  }, [show])

  const load = useCallback(async (signal?: AbortSignal) => {
    try {
      const current = await request<CyberpunkParties>(route, { signal, cache: 'no-store' })
      if (signal?.aborted) return
      saved.current = current
      const draft = readDraft()
      if (draft && !samePartyEdits(draft, current)) {
        if (draft.revision === current.revision) {
          show(draft, true)
          void flush()
          return
        }
        show(current, false)
        setStatus('conflict')
        setMessage('A newer revision was saved while this tab had a draft. Reloaded the latest parties.')
        return
      }
      show(current, false)
      setStatus('saved')
      setMessage('')
    } catch {
      if (signal?.aborted) return
      setStatus('error')
      setMessage('Could not load Cyberpunk Parties.')
    }
  }, [flush, show])

  useEffect(() => {
    if (!active || saved.current) return
    const controller = new AbortController()
    void load(controller.signal)
    return () => controller.abort()
  }, [active, load])

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (!browserDraft.current && wanted.current && saved.current && !samePartyEdits(wanted.current, saved.current)) {
        event.preventDefault()
        event.returnValue = true
      }
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [])

  return { cast, status, message, change(edit: (current: CyberpunkParties) => CyberpunkParties) {
    const current = wanted.current
    if (!current) return
    const next = edit(current)
    if (next === current) return
    show(next, true)
    void flush()
  }, retry() {
    if (saved.current) void flush()
    else void load()
  } }
}
