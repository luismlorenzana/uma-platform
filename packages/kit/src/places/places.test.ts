// Getting in, in Node: the update lifecycle and the boot order.
import { describe, expect, it, vi } from 'vitest'
import { INITIAL_GATES, nextGate, type GateState } from './gates.js'
import { criticalAction, UpdateLifecycle } from './update-lifecycle.js'

describe('the app update lifecycle', () => {
  it('offers a restart when a worker is waiting', () => {
    const lifecycle = new UpdateLifecycle()
    lifecycle.workerWaiting(vi.fn())
    expect(lifecycle.getSnapshot()).toMatchObject({ status: 'ready', source: 'waiting-worker', restartRequested: false })
  })

  it('blocks activation during an action and restarts only after that action commits', async () => {
    const lifecycle = new UpdateLifecycle()
    const activate = vi.fn()
    const reload = vi.fn()
    lifecycle.workerWaiting(activate)
    const commit = lifecycle.beginCriticalAction()

    lifecycle.requestRestart()
    expect(activate).not.toHaveBeenCalled()
    expect(lifecycle.getSnapshot()).toMatchObject({ status: 'ready', activeActions: 1, restartRequested: true })

    commit()
    expect(activate).toHaveBeenCalledOnce()
    expect(lifecycle.getSnapshot().status).toBe('activating')
    lifecycle.workerControlled(reload)
    await Promise.resolve()
    expect(reload).toHaveBeenCalledOnce()
    expect(lifecycle.getSnapshot().status).toBe('restarting')
  })

  it('offers a controlled update instead of silently reloading', () => {
    const lifecycle = new UpdateLifecycle()
    const reload = vi.fn()
    lifecycle.workerControlled(reload)
    expect(reload).not.toHaveBeenCalled()
    expect(lifecycle.getSnapshot()).toMatchObject({ status: 'ready', source: 'new-controller' })
    lifecycle.requestRestart()
    expect(reload).toHaveBeenCalledOnce()
  })

  it('holds a restart for a critical action, even one that fails, and offers it again when activation fails', async () => {
    const lifecycle = new UpdateLifecycle()
    const activate = vi.fn().mockRejectedValueOnce(new Error('no worker'))
    lifecycle.workerWaiting(activate)
    let release!: () => void
    const action = criticalAction(() => new Promise<void>((_, reject) => { release = () => reject(new Error('refused')) }), lifecycle)
    lifecycle.requestRestart()
    expect(activate).not.toHaveBeenCalled()
    release()
    await expect(action).rejects.toThrow('refused')
    expect(activate).toHaveBeenCalledOnce()
    await Promise.resolve()
    await Promise.resolve()
    expect(lifecycle.getSnapshot()).toMatchObject({ status: 'ready', restartRequested: false, activeActions: 0 })
  })
})

describe('the boot gates', () => {
  const at = (state: Partial<GateState>) => nextGate({ ...INITIAL_GATES, ...state })

  it('go splash → sign-in → boot → first launch → start page → the app, in that order', () => {
    expect(at({})).toBe('splash')
    expect(at({ authReady: true, authRequired: true })).toBe('sign-in')
    expect(at({ authReady: true, authRequired: true, signedIn: true })).toBe('boot')
    expect(at({ authReady: true, authRequired: true, signedIn: true, boot: 'running' })).toBe('boot')
    expect(at({ authReady: true, authRequired: true, signedIn: true, boot: 'done', firstLaunch: true })).toBe('first-launch')
    expect(at({ authReady: true, authRequired: true, signedIn: true, boot: 'done' })).toBe('start')
    expect(at({ authReady: true, authRequired: true, signedIn: true, boot: 'done', started: true })).toBe('ready')
  })

  it('skip sign-in with auth off, stop on a failed boot, and never reach the app before auth is ready', () => {
    expect(at({ authReady: true, signedIn: true, boot: 'done', started: true })).toBe('ready')
    expect(at({ authReady: true, authRequired: false, signedIn: false, boot: 'running' })).toBe('boot')
    expect(at({ authReady: true, signedIn: true, boot: 'failed' })).toBe('failed')
    expect(at({ authReady: false, signedIn: true, boot: 'done', started: true })).toBe('splash')
    // Signing out returns to the sign-in gate, whatever the boot did.
    expect(at({ authReady: true, authRequired: true, signedIn: false, boot: 'done', started: true })).toBe('sign-in')
  })
})
