import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router'
import type { ArtResolver, ArtSlot } from '../art.js'
import type { Library } from '../content.js'
import { createRules } from '../game.js'
import type { CastId, Game, PlaceId } from '../ids.js'
import type { PackRef } from '../pack.js'
import type { Player } from '../player.js'
import type { ReadFile } from '../content.js'
import { artResolver, indexLayer } from '../resolver.js'
import type { Command } from '../rules.js'
import type { Save } from '../save.js'
import type { Person, Place } from '../scene.js'
import { story } from '../story.js'
import { apiCloud, apiFiles, createSession, databaseName, deviceCache, deviceId, GameDatabase, GUEST, openContent, openStore, type Files, type FileCache, type Reply, type Session, type View } from '../device/index.js'
import { createSound, SILENT, SOUND_ON, type Sound, type SoundLayer, type Volume } from './audio.js'
import type { About, Extension } from './extension.js'

export interface Settings extends Volume { text: 'slow' | 'normal' | 'fast' | 'whole'; auto: boolean; still: boolean }
export const SETTINGS: Settings = { text: 'normal', auto: false, still: false, music: 0.6, places: 0.5, effects: 0.8, ui: 0.6, muted: false, off: [] }

/** The few words that are each game's own. */
export interface GameWords {
  title: string
  tagline: string
  /** What the player is called there: the Mayor, the Crownbearer, the Captain. */
  office: string
  /** Asks for the player's name, in the game's voice. */
  askName: string
  askHeroine: string
  begin: string
  /** Shown when a tier is earned. */
  tiers: Record<'met' | 'friend' | 'trusted' | 'dating' | 'true-love', string>
}

export interface GameConfig {
  game: Game
  words: GameWords
  extensions: readonly Extension[]
  /** The signed-in account, or `GUEST` while nobody has: then the game is on this device only, until they sign in. */
  owner: string
  headers: () => Promise<Record<string, string>>
  sample: { ref: PackRef; read: ReadFile }
  /** Turns sound on or off for this game alone. Left out, it's `SOUND_ON`. */
  sound?: boolean
  /** Tests open their own. */
  open?: { db?: GameDatabase; files?: Files; cloud?: boolean; cache?: Promise<FileCache | null> }
}

export interface RunningGame {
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
  person(id: CastId): Person | undefined
  place(id: PlaceId): Place | undefined
}

const GameContext = createContext<RunningGame | null>(null)

/**
 * What a screen needs: the save, a way to change it, pictures, sounds and names. `path` is the address, without its first
 * slash, and `go('rpg/map')` moves there. Use these instead of react-router: anything new from it lands in the first load.
 */
export function useGame(): RunningGame & { save: Save | undefined; send: (command: Command) => Reply; go: (path: string) => void; path: string; state: <T>(module: string) => T | undefined } {
  const game = useContext(GameContext)
  if (!game) throw new Error('useGame needs the GameApp around it')
  const view = useSyncExternalStore(game.session.subscribe, game.session.view)
  const navigate = useNavigate()
  const go = useCallback((path: string) => { void navigate(`/${path}`) }, [navigate])
  const { pathname } = useLocation()
  const path = pathname.replace(/^\/+|\/+$/g, '')
  const { save } = view
  return { ...game, view, save, send: game.session.send, go, path, state: <T,>(id: string) => save?.state[id] as T | undefined }
}
export const useArt = (slot: ArtSlot) => useGame().art.resolve(slot)
/** The player and their words, for {@link import('../player.js').fill}. */
export const usePlayer = (): Player => useGame().save?.player ?? { name: 'You', pronouns: 'they' }

type Opened = Omit<RunningGame, 'config' | 'view' | 'settings' | 'set'> & { db: GameDatabase; settings: Settings }

async function openGame(config: GameConfig): Promise<Opened> {
  const { game, owner, headers, extensions, sample, sound: hasSound = SOUND_ON, open = {} } = config
  const db = open.db ?? new GameDatabase(game)
  const files = open.files ?? apiFiles({ headers, cache: open.cache ?? deviceCache(game) })
  // The invented pack's own pictures and words are in the build, so they're tried when the API has no such file.
  const [content, device, kept] = await Promise.all([openContent(game, files.read, sample), deviceId(db), db.notes.get('settings')])
  const { library } = content
  const read: ReadFile = content.sample ? sample.read : files.read
  const people = new Map<string, Person>(), places = new Map<string, Place>()
  const about: About = { game, hasSound, person: (id) => people.get(id), place: (id) => places.get(id), restrictsCourtship: (id) => library.restrictsCourtship(id) }
  // A track's pictures or sounds that won't load leave the rest, and the plain card.
  const drawn = Promise.all(extensions.map((e) => e.layers?.(about).catch((error: unknown) => { console.error(`Loading ${e.id}:`, error); return undefined })))
  const layers = await Promise.all(library.layers.map((l) => Promise.all([l.art().catch(() => undefined), hasSound ? l.sound().catch(() => undefined) : undefined])))
  const extra = await drawn
  const art = artResolver([
    ...layers.flatMap(([index]) => (index ? [indexLayer(index, (path) => path)] : [])),
    ...extensions.flatMap((e, i) => [...(extra[i]?.art ?? []), ...(e.art ?? [])]),
  ], { restrictsCourtship: about.restrictsCourtship })
  const sound = !hasSound ? SILENT : createSound([...layers.flatMap(([, index]): SoundLayer[] => (index ? [{ index, read }] : [])), ...extra.flatMap((e) => e?.sounds ?? [])])
  await Promise.all(([['person', people], ['place', places]] as const).map(async ([kind, into]) => {
    for (const row of await library.list(kind).catch(() => [])) {
      const piece = await library.find(row.id, kind).catch(() => undefined)
      if (piece) into.set(row.id.slice(kind.length + 1), piece.data as never)
    }
  }))
  const session = createSession({
    rules: createRules(game, [story, ...extensions.flatMap((e) => (e.module ? [e.module] : []))]),
    store: openStore(db, owner), owner, guest: GUEST, device, library, pins: content.pins,
    ...(open.cloud !== false && owner !== GUEST && { cloud: apiCloud({ game, owner, headers }) }),
    ...(typeof BroadcastChannel !== 'undefined' && { channel: new BroadcastChannel(`${databaseName(game)}:${owner}`) as NonNullable<Parameters<typeof createSession>[0]['channel']> }),
  })
  // The title doesn't wait for the server. It joins in when it answers.
  void session.open()
  const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
  const settings = { ...SETTINGS, still, ...(kept?.value as Partial<Settings> | undefined) }
  sound.volume(settings)
  return { db, session, library, sample: content.sample, art, files, sound, hasSound, settings, person: about.person, place: about.place }
}

export function GameProvider({ config, children, opening, failed }: { config: GameConfig; children: ReactNode; opening: ReactNode; failed: (again: () => void) => ReactNode }) {
  const [opened, setOpened] = useState<Opened>()
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const { game, owner } = config
  useEffect(() => {
    let live = true
    let mine: Opened | undefined
    const shut = (o: Opened) => { o.session.close(); o.sound.close() }
    setError(false)
    openGame(config).then((o) => { mine = o; if (live) setOpened(o); else shut(o) }, (e: unknown) => { console.error('Opening the game:', e); if (live) setError(true) })
    // A phone may never bring the game back, so what's here goes online as it's put away.
    const wake = () => { void (document.visibilityState === 'visible' ? mine?.session.sync() : mine?.session.leave()) }
    const away = () => { void mine?.session.leave() }
    document.addEventListener('visibilitychange', wake)
    window.addEventListener('online', wake)
    window.addEventListener('pagehide', away)
    return () => {
      live = false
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
  const value = useMemo<RunningGame | null>(() => opened ? { ...opened, ...(!opened.hasSound && { settings: { ...opened.settings, muted: true } }), config, set, view: opened.session.view() } : null, [opened, config, set])
  if (error) return <>{failed(() => setAttempt((n) => n + 1))}</>
  return value ? <GameContext.Provider value={value}>{children}</GameContext.Provider> : <>{opening}</>
}
