import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router'
import type { ArtResolver, ArtSlot } from '../art.js'
import type { Library } from '../content.js'
import { createRules } from '../game.js'
import type { BondView, Splashes } from '../battle.js'
import type { CastId, Game, HeroineId, PieceId, PlaceId } from '../ids.js'
import type { PackRef } from '../pack.js'
import type { Player } from '../player.js'
import type { ReadFile } from '../content.js'
import { artResolver, indexLayer } from '../resolver.js'
import type { Command, Module } from '../rules.js'
import type { Save } from '../save.js'
import type { Person, Place } from '../scene.js'
import { story } from '../story.js'
import { ReleaseMissing } from '../device/files.js'
import { apiCloud, apiFiles, createSession, databaseName, deviceCache, deviceId, GameDatabase, openDatabase, GUEST, openContent, openStore, type Files, type FileCache, type PackChoice, type PackMemory, type Reply, type Session, type View } from '../device/index.js'
import { createSound, SILENT, SOUND_ON, type Sound, type SoundLayer, type Volume } from './audio.js'
import type { About, Extension } from './extension.js'
import { afterStep, layerStep, stepBack } from './layers.js'

export interface Settings extends Volume {
  /** How fast a line appears. */
  text: 'slow' | 'normal' | 'fast' | 'whole'
  /** How big words are: three steps. */
  size: 'normal' | 'large' | 'largest'
  /** Lines move on by themselves. */
  auto: boolean
  /** What Skip may pass over: only lines that have been read, or anything up to the next choice. */
  skip: 'read' | 'all'
  /** Less movement. */
  still: boolean
  /** A short buzz with a choice, on phones that can. */
  haptics: boolean
  /** Which blows cut to a clash: every one, only our side's, or none. A clash costs about a second. */
  splashes: Splashes
}
export const SETTINGS: Settings = { text: 'normal', size: 'normal', auto: false, skip: 'read', still: false, haptics: true, splashes: 'full', music: 0.6, places: 0.5, effects: 0.8, ui: 0.6, muted: false, off: [] }

/** The few words that are each game's own. */
export interface GameWords {
  title: string
  tagline: string
  /** What the player is called there: the Mayor, the Crownbearer, the Captain. */
  office: string
  /** Asks for the player's name, in the game's voice. */
  askName?: string
  askHeroine?: string
  begin: string
  /** Shown when a tier is earned. */
  tiers: Record<'met' | 'friend' | 'trusted' | 'dating' | 'true-love', string>
}

/**
 * What only the app around the game can do: sign in, update, install. uma-kit's `GameShell` fills it in. Whatever is left out
 * has no button.
 */
export interface AppParts {
  account?: {
    ready: boolean; signedIn: boolean; name?: string
    /** This game has no API yet, so there's nowhere online to save. Signing in isn't offered, and nothing says it's offline. */
    later?: boolean
    /** Why the last try didn't work, for the player. */
    trouble?: string
    signIn(): void; signOut(): void
  }
  /** A newer version is ready. The title offers it, and nothing reloads before the player says so. */
  update?: () => void
  /** `ask` has a button; on an iPhone the player does it from Safari's share menu. */
  install?: { how: 'ask' | 'share'; ask(): void }
}

export interface GameConfig {
  game: Game
  /** Which look it wears, when that isn't its own: a theme is one CSS file, and no code knows its name. */
  theme?: string
  /** The scene a new game opens on. Left out, or not written yet, it's the first Heroine's own opening. */
  opening?: PieceId
  app?: AppParts
  words: GameWords
  extensions: readonly Extension[]
  /** The signed-in account, or `GUEST` while nobody has: then the game is on this device only, until they sign in. */
  owner: string
  headers: () => Promise<Record<string, string>>
  /** A local fixture only. Omit to require a release and leave guest saves untouched. */
  sample?: { ref: PackRef; read: ReadFile }
  /**
   * The packs this build was made with, by hash. A new device opens on them, and takes a newer story from its second launch on.
   * Left out, it opens on the newest.
   */
  packs?: PackChoice
  /** Turns sound on or off for this game alone. Left out, it's `SOUND_ON`. */
  sound?: boolean
  /** Tests open their own. */
  open?: { db?: GameDatabase; files?: Files; cloud?: boolean; cache?: Promise<FileCache | null> }
}

export interface RunningGame {
  /** Marks which story is golden and which is her own. For whoever's building the game. */
  dev: boolean
  config: GameConfig
  session: Session
  view: View
  library: Library
  /** Nothing real is published yet, so this is the invented pack. */
  sample: boolean
  art: ArtResolver
  files: Files
  sound: Sound
  /** False while sound is switched off: make no sound of your own, and show no control for it. `settings.muted` is true then. */
  hasSound: boolean
  settings: Settings
  set(change: Partial<Settings>): void
  /** A short buzz under the finger, for a choice or a tier. Nothing when it's off, or the phone can't. */
  buzz(what: Buzz): void
  person(id: CastId): Person | undefined
  place(id: PlaceId): Place | undefined
}

export type Buzz = 'tap' | 'choose' | 'earned'
const BUZZ: Record<Buzz, number | number[]> = { tap: 8, choose: 16, earned: [20, 60, 30] }
/** iPhones have none, so there's no switch for it there. */
export const canBuzz = (): boolean => typeof navigator !== 'undefined' && 'vibrate' in navigator && typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches

const GameContext = createContext<RunningGame | null>(null)

/**
 * What a screen needs: the save, a way to change it, pictures, sounds and names. `path` is the address, without its first
 * slash, `go('rpg/map')` moves there, and `back()` returns to the screen before, or to the day. Use these instead of react-router: anything new from it lands in the first load.
 */
export function useGame(): RunningGame & { save: Save | undefined; send: (command: Command) => Reply; bond: (heroine: HeroineId) => BondView; go: (path: string) => void; back: () => void; path: string; state: <T>(module: string) => T | undefined } {
  const game = useContext(GameContext)
  if (!game) throw new Error('useGame needs the GameApp around it')
  const view = useSyncExternalStore(game.session.subscribe, game.session.view)
  const navigate = useNavigate()
  // A move from an open sheet takes the sheet's step in the browser's history, so going back never lands on it. One from a sheet that has
  // just closed waits for its step to be gone, which would take this move with it.
  const go = useCallback((path: string) => { afterStep(() => { void navigate(`/${path}`, { replace: layerStep() > 0 }) }) }, [navigate])
  const { save } = view
  const home = save ? 'home' : ''
  const back = useCallback(() => { afterStep(() => { if (((window.history.state as { idx?: number } | null)?.idx ?? 0) > 0) stepBack(); else go(home) }) }, [go, home])
  const { pathname } = useLocation()
  const path = pathname.replace(/^\/+|\/+$/g, '')
  return { ...game, view, save, send: game.session.send, bond: game.session.bond, go, back, path, state: <T,>(id: string) => save?.state[id] as T | undefined }
}
export const useArt = (slot: ArtSlot) => useGame().art.resolve(slot)
/** The player and their words, for {@link import('../player.js').fill}. */
export const usePlayer = (): Player => useGame().save?.player ?? { name: 'You' }

type Opened = Omit<RunningGame, 'config' | 'view' | 'settings' | 'set' | 'buzz'> & { db: GameDatabase; settings: Settings; keep: () => Promise<boolean> }

const KEEP_AFTER = 3000

/** How long a part of the game that didn't arrive waits before it's asked for once more, in ms. */
export const LOAD_AGAIN_AFTER = 400
/**
 * A part of the game loaded on demand, asked for once more after a moment when the first try fails: a network blip, or a page that's
 * leaving cutting off what it was fetching, which then never asks again. Only the second failure is a failure, and its screen says so.
 */
export const loadTwice = <T,>(load: () => T | Promise<T>, after = LOAD_AGAIN_AFTER): (() => Promise<T>) => () =>
  Promise.resolve().then(load).catch(() => new Promise<void>((later) => { setTimeout(later, after) }).then(load))
/** A game with some of its rules missing is another game, so it doesn't open, and nothing on the device is touched. */
class RulesMissing extends Error {}
/** Every extension's rules, whichever way it hands them over. */
const rulesOf = (extensions: readonly Extension[]): Promise<Module[]> => Promise.all(extensions.flatMap(({ id, module }): (Module | Promise<Module>)[] => {
  if (!module) return []
  if (typeof module !== 'function') return [module as Module]
  const loaded = loadTwice(module)().then((m) => { if (!m?.id || typeof m.apply !== 'function') throw new Error('It isn’t a module'); return m as Module })
  return [loaded.catch((error: unknown) => { throw new RulesMissing(`The rules of ${id} didn’t load`, { cause: error }) })]
}))

async function openGame(config: GameConfig): Promise<Opened> {
  const { game, owner, headers, extensions, sample, sound: hasSound = SOUND_ON, open = {} } = config
  // Before anything's read or written: with a module missing there's no game to open.
  const modules = await rulesOf(extensions)
  const db = open.db ?? new GameDatabase(game)
  await openDatabase(db)
  const files = open.files ?? apiFiles({ headers, cache: open.cache ?? deviceCache(game) })
  // A hosted opening must load before the session can touch a save.
  const memory: PackMemory = {
    get: async () => (await db.notes.get('packs'))?.value as PackChoice | undefined,
    put: async (packs) => { await db.notes.put({ key: 'packs', value: packs }) },
  }
  const [content, device, kept] = await Promise.all([openContent(game, files.read, sample, { memory, ...(config.packs && { built: config.packs }) }), deviceId(db), db.notes.get('settings')]).catch((error: unknown) => {
    if (!open.db) db.close()
    throw error
  })
  const { library } = content
  const read: ReadFile = content.sample && sample ? sample.read : files.read
  const people = new Map<string, Person>(), places = new Map<string, Place>()
  const about: About = { game, hasSound, person: (id) => people.get(id), place: (id) => places.get(id) }
  // `?dev=1` keeps the developer's marks on this device, and `?dev=0` takes them off. A player never sees one.
  const asked = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('dev')
  if (asked !== null) await db.notes.put({ key: 'dev', value: asked === '1' })
  const dev = (await db.notes.get('dev'))?.value === true
  // A track's pictures or sounds that won't load leave the rest, and the plain card.
  const drawn = Promise.all(extensions.map((e) => e.layers?.(about).catch((error: unknown) => { console.error(`Loading ${e.id}:`, error); return undefined })))
  const layers = await Promise.all(library.layers.map((l) => Promise.all([l.art().catch(() => undefined), hasSound ? l.sound().catch(() => undefined) : undefined])))
  const extra = await drawn
  const art = artResolver([
    ...layers.flatMap(([index]) => (index ? [indexLayer(index, (path) => path)] : [])),
    ...extensions.flatMap((e, i) => [...(extra[i]?.art ?? []), ...(e.art ?? [])]),
  ])
  const sound = !hasSound ? SILENT : createSound([...layers.flatMap(([, index]): SoundLayer[] => (index ? [{ index, read }] : [])), ...extra.flatMap((e) => e?.sounds ?? [])])
  await Promise.all(([['person', people], ['place', places]] as const).map(async ([kind, into]) => {
    for (const row of await library.list(kind).catch(() => [])) {
      const piece = await library.find(row.id, kind).catch(() => undefined)
      if (piece) into.set(row.id.slice(kind.length + 1), piece.data as never)
    }
  }))
  await Promise.all(extensions.map((e) => e.ready?.(library).catch((error: unknown) => { console.error(`Reading the pack for ${e.id}:`, error) })))
  const session = createSession({
    rules: createRules(game, [story, ...modules]),
    store: openStore(db, owner), owner, ...(sample && { guest: GUEST }), device, library, pins: content.pins,
    ...(open.cloud !== false && owner !== GUEST && { cloud: apiCloud({ game, owner, headers }) }),
    ...(typeof BroadcastChannel !== 'undefined' && { channel: new BroadcastChannel(`${databaseName(game)}:${owner}`) as NonNullable<Parameters<typeof createSession>[0]['channel']> }),
  })
  // The title doesn't wait for the server. It joins in when it answers.
  void session.open()
  const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
  const settings = { ...SETTINGS, still, ...(kept?.value as Partial<Settings> | undefined) }
  sound.volume(settings)
  return { db, session, library, keep: content.keep, sample: content.sample, art, files, sound, hasSound, settings, person: about.person, place: about.place, dev }
}

export function GameProvider({ config, children, opening, failed }: { config: GameConfig; children: ReactNode; opening: ReactNode; failed: (again: () => void, what: 'device' | 'rules' | 'pack') => ReactNode }) {
  const [opened, setOpened] = useState<Opened>()
  const [error, setError] = useState<'device' | 'rules' | 'pack' | false>(false)
  const [attempt, setAttempt] = useState(0)
  const { game, owner } = config
  useEffect(() => {
    let live = true
    let mine: Opened | undefined
    let refresh: ReturnType<typeof setTimeout> | undefined
    // Settings and the final device write can outlive the scene. Let the database finish them on page exit.
    const shut = (o: Opened) => { o.session.close(); o.sound.close() }
    setError(false)
    openGame(config).then((o) => {
      if (!live) { shut(o); return }
      mine = o
      setOpened(o)
      // Only this opening may fetch the next story, and only while its account is still here.
      refresh = setTimeout(() => { void o.keep().catch(() => undefined) }, KEEP_AFTER)
    }, (e: unknown) => { console.error('Opening the game:', e); if (live) setError(e instanceof RulesMissing ? 'rules' : e instanceof ReleaseMissing ? 'pack' : 'device') })
    // A phone may never bring the game back, so what's here goes online as it's put away.
    const wake = () => { void (document.visibilityState === 'visible' ? mine?.session.sync() : mine?.session.leave()) }
    const away = () => { void mine?.session.leave() }
    document.addEventListener('visibilitychange', wake)
    window.addEventListener('online', wake)
    window.addEventListener('pagehide', away)
    return () => {
      live = false
      clearTimeout(refresh)
      document.removeEventListener('visibilitychange', wake)
      window.removeEventListener('online', wake)
      window.removeEventListener('pagehide', away)
      if (mine) shut(mine)
    }
    // Another account or game opens its own; the rest of the config is fixed by the build.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game, owner, attempt])

  const set = useCallback((change: Partial<Settings>) => setOpened((o) => {
    if (!o) return o
    const settings = { ...o.settings, ...change }
    void o.db.notes.put({ key: 'settings', value: settings })
    o.sound.volume(settings)
    return { ...o, settings }
  }), [])
  const haptics = !!opened?.settings.haptics
  const buzz = useCallback((what: Buzz) => { if (haptics && canBuzz()) navigator.vibrate(BUZZ[what]) }, [haptics])
  const value = useMemo<RunningGame | null>(() => opened ? { ...opened, ...(!opened.hasSound && { settings: { ...opened.settings, muted: true } }), config, set, buzz, view: opened.session.view() } : null, [opened, config, set, buzz])
  // Some browsers remember a file that didn't load for as long as the page is open, so the second try is a new page.
  if (error) return <>{failed(() => { if (error === 'rules' && attempt > 0) location.reload(); else setAttempt((n) => n + 1) }, error)}</>
  return value ? <GameContext.Provider value={value}>{children}</GameContext.Provider> : <>{opening}</>
}
