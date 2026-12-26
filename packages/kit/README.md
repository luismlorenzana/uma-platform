# @luismlorenzana/uma-kit

The app around the three Uma games, coded once. The games stay their own: rules, screens, saves and which places exist.

| Import | What |
|---|---|
| `@luismlorenzana/uma-kit/game` | **What a game mounts:** `GameShell`, the whole app from the title to the pause menu |
| `@luismlorenzana/uma-kit/pwa` | `gamePwa`: how a game installs, plays offline and updates, for its Vite config |
| `@luismlorenzana/uma-kit/checks` | **What holds a game to [one feel](../../docs/ux.md):** `checkFeel` looks at every screen of a build in a real Chrome, `checkPlaythrough` plays it as a person would and times [the first ten minutes](../../docs/ux.md#the-playthrough), and `playerWords` with `wordProblems` read its source. For scripts and CI, never a page |
| `@luismlorenzana/uma-kit/theme.css` | Tokens in light and dark (the same names in both), base styles, utilities |
| `@luismlorenzana/uma-kit/ui` | Icons, `UiMark`/`TierCrest`, `Button`, `Chip`, `Tabs`, `Panel`, `BottomSheet`/`Sheet`, `VirtualGrid`, `HelpButton`, `AnimatedNumber`, `MotionRoot`, `KitStage`, appearance and device preferences, `KitArtProvider` |
| `@luismlorenzana/uma-kit/shell` | `AppFrame`, `AccountBar`, `PlaceHeader`, nav helpers |
| `@luismlorenzana/uma-kit/auth` | Google sign-in through Firebase, loaded only by `import()`: `AuthProvider`, `useAuth`, `loadAuth`, `idToken`, `signIn`, `signOut` |
| `@luismlorenzana/uma-kit/places` | Getting into a game and keeping it current: `BootGates`, `UpdateNotice` and the update lifecycle |
| `@luismlorenzana/uma-kit/content` | Master data and art through the game's API: `createContentClient`, `ContentProvider`, `useContent`, `useArtUrl`, `usePackUrl`, `imagePath`, `AtlasSprite`, `contentProblem` |

**1.0.0 dropped** `/work`, `/hub`, `/album` and `/roster`, `BottomBar`, `PlaceMenu`, `PeekPanel`, `FloatingPill`, `AccountPage`,
`ShelfView`, `ExchangeRows`, `ProfileFrame` and `UnlockConfirm`: only the first versions of the games used them. The cast's pages come next
([the cast](https://github.com/luismlorenzana/uma-platform/issues/282)).

## A game's shell (`/game`)

```tsx
// main.tsx
import '@luismlorenzana/uma-engine/engine.css'
import '@luismlorenzana/uma-engine/themes/farm.css'
import { GameShell } from '@luismlorenzana/uma-kit/game'
import { registerSW } from 'virtual:pwa-register'

<BrowserRouter><Routes><Route path="/*" element={
  <GameShell game="farm" words={words} firebase={firebase} registerSW={registerSW} sample={sample} extensions={[lifeExtension, battle]} />
} /></Routes></BrowserRouter>
```

The screens are uma-engine's ([what's on them](../engine/README.md#in-a-game)). The shell adds what only the app around them can do:

- **Signing in is offered, never asked for.** Until somebody does, the game is on this device. At the first sign-in it becomes the
  account's. The next time it opens on that account's game at once, offline too, before Google has answered. `firebase="local"`
  is for an API on this computer with its sign-in off, and a build that lost its sign-in settings says so instead of starting.
- **A game without an API doesn't offer it.** The shell asks `/api/health` as it opens. Until this game answers there, the title says the
  game is saved on this device, and Settings says that saving online comes later. The same build offers it once the API is up.
- **A new version waits for the title.** It downloads while you play, and nothing says so until the title offers it. Taking it saves
  first, then opens the new build on the same game.
- **Installing** is in Settings: a button where the browser can ask, and the way through Safari's share menu on an iPhone.

```ts
// vite.config.ts
VitePWA(gamePwa({ name: 'Uma Farm', short: 'Uma Farm', description: '…', night: '#1b1a2e' }))   // icons: public/icons/{icon-192,icon-512,maskable-512}.png
```

**The test game** is the whole shell with nothing of a real game in it. `?game=` picks which game's sample scene plays, and
`?theme=` puts another game's look on it.

```bash
pnpm --filter @luismlorenzana/uma-kit game          # http://127.0.0.1:6100/?game=farm&theme=quest
pnpm --filter @luismlorenzana/uma-kit game:built    # the same, built: installs, plays offline, updates
```

### The record the three games share

Each game fills two sides of one record, and all six open every game's true ending
([the contract](../../docs/ecosystem/contracts.md#the-record-the-three-games-share)). Give the shell the file that counts yours, and it
does the rest: the report, offline too, the place in the menu, the scene when a side lights, and the way on when they all have.

```tsx
<GameShell … record={() => import('./sides')} />
```

```ts
// sides.ts, loaded once the game is open
import { playedShare, type Sides } from '@luismlorenzana/uma-kit/game'
import { closestShare, isFree, type LifeState } from '@luismlorenzana/uma-life'

export default {
  heart: ({ state }) => closestShare(state.life as LifeState, 5),   // the five women closest to you, each along her own road
  deed: (at) => playedShare(at, ['story/act-1/end', …]),            // or count your own slice: state.rpg
  free: ({ state }) => isFree(state.life as LifeState),              // not in the middle of an evening
} satisfies Sides
```

`useRecord()` gives the record to a screen of yours, and `RecordStore` is the part with no React in it.

## Use it in a game

```css
/* index.css */
@import 'tailwindcss';
@import '@luismlorenzana/uma-kit/theme.css';
@source '../node_modules/@luismlorenzana/uma-kit/dist';
/* the game's @font-face rules for 'Outfit Variable' and 'Inter Variable' */
```

```tsx
// main.tsx
import { configureKit, initAppearance, KitArtProvider, MotionRoot } from '@luismlorenzana/uma-kit/ui'
import uiUrl from '@luismlorenzana/uma-art/ui/atlas.png?url'
import ui from '@luismlorenzana/uma-art/ui/atlas.json'

configureKit({ storagePrefix: 'my-game:' })
initAppearance()
root.render(
  <MotionRoot>
    <KitArtProvider art={{ ui: { url: uiUrl, index: ui } }}>
      <App />
    </KitArtProvider>
  </MotionRoot>,
)
```

- **Peer dependencies:** React 19, react-router 7, Motion 12.
- **No game state:** components take values, words and links as props. The game keeps its stores and its words.
- **Art:** uma-art's atlases come in through `KitArtProvider`, so the kit never imports image files. A mark or frame the
  atlas lacks falls back to a `fallback` node.
- **Firebase** is an optional peer: only `/auth` uses it, and only through `import()`, so it never lands in the startup
  bundle and a game without sign-in never loads it.
- **Appearance:** `initAppearance()` applies the device's choice (System, Light or Dark: `setAppearance`) as
  `<html data-theme>`, and keeps the browser's theme colour on the page colour.

## The shell (`/shell`)

- **`AppFrame`** takes `top`, `bottom`, `overlays`, `fullScreen` and `tint` (0.12.0): `day` (the default), `dusk` or
  `night`. A tint is applied as `<html data-tint>` while the frame is mounted, so portalled sheets tint too. theme.css
  then shifts only `--color-accent`, `-strong` and `-wash` (light, dark and a fight's dark subtree). `day` sets nothing. `TINTS` and `Tint` are exported.
- **`AccountBar`** takes `initial`, `tier` (the crest), `account` (the initial's link), `chips` and `sync`. With
  `tierShifter: { to, label, state? }` (0.12.0) and a `tier`, the crest becomes a link of its own
  (`data-kit="tier-shifter"`) at the same spot. Its hit box is the bar row's height and 44 pt wide from the crest's left
  edge, above the account link and below the chips, and it adds no width. `state` defaults to `{ back: true }`, so Back
  closes the sheet it opens. Without it the bar is unchanged.
- On a landscape stage, `AppFrame`'s `landscape` and `AccountBar`'s `landscape` and `actions` draw a left rail and a top bar
  instead of two rails: [A left rail and a top bar](#a-left-rail-and-a-top-bar).

## On a game's own stage: the landscape layout

For a game that draws on a fixed box of its own, such as uma-stage's `TurnedStage`, turned 90° on an upright phone.

```tsx
import { KitStage } from '@luismlorenzana/uma-kit/ui'

<TurnedStage>{(layout) => (
  // Inside the game's stage box, which sets --inset-top, --inset-right, --inset-bottom and --inset-left on its own edges.
  <KitStage layout="landscape" turn={layout.turned ? 90 : 0}>
    <AppFrame top={<AccountBar … menu={menu} />} bottom={<Actions />}>…</AppFrame>
  </KitStage>
)}</TurnedStage>
```

- **`KitStage`** fills the stage box, is a size container and holds the layer sheets portal into. `layout` is
  `landscape` (the default) or `portrait`; `turn` is how far the game turned its stage, clockwise (0, 90, 180, 270).
  `useKitStage()` reads it; `toStageDelta(turn, dx, dy)` turns a viewport movement into a stage one.
- **Safe areas:** `pt-safe`, `pb-safe`, `pl-safe`, `pr-safe`, `pb-bar-safe` and `mb-bar-safe` read the stage's
  `--inset-*` variables, and the viewport's `env(safe-area-inset-*)` when a game never sets them.
- **Sheets:** `Sheet` portals into the stage and sizes by it (`cqh`). On a landscape stage it comes in from the right
  edge, the stage's full height and at most `min(26rem, 62cqw)` wide, its handle on its left edge; a drag toward the
  stage's right closes it, however the stage is turned. Escape, Close, the title and the footer work as before.
- **The frame:** on a landscape stage `AppFrame` is a row: `top` is the left rail and `bottom` the right rail.
  `AccountBar` draws the account rail (the initial, the chips stacked, and the Menu at its foot when given `menu`).
- **Without a `KitStage`** every piece draws its portrait markup, pinned by snapshots (`src/shell/testing/`).

### A left rail and a top bar

A game can put its pages down the left edge and a thin bar across the top of the page instead. Both options are opt-in, and off
a landscape stage they change nothing.

```tsx
<KitStage layout="landscape">
  <UpdateNotice clearSides />
  <AppFrame landscape="rail-and-bar" top={<AccountBar landscape="bar" chips={chips} sync={sync} actions={<EndDay />} menu={menu} />} bottom={<Pages />}>
    <Outlet />
  </AppFrame>
</KitStage>
```

- **`AppFrame`** takes `landscape?: 'rails' | 'rail-and-bar'` (default `rails`). With `rail-and-bar`, `bottom` is a full-height
  rail down the left edge and `top` a bar across the top of the page column (`data-kit="frame-column"`), over the page. The rail
  clears the left inset, so the column sets `--inset-left: 0px` and a `pl-safe` inside it adds nothing; a full-screen flow drops
  both and keeps the inset. The page keeps clear of the right and bottom insets itself.
- **`AccountBar`** takes `landscape?: 'rail' | 'bar'` (default `rail`). With `bar` it's one 44 pt row: the initial (and its crest
  or `tierShifter`) when given, the chips and the sync chip from the left, then at the right end `actions` (the game's own
  buttons) and the Menu.
- **`Sheet` / `BottomSheet`** take `size?: 'regular' | 'wide'`. On a landscape stage `wide` is at most `min(34rem, 75cqw)` wide
  instead of `min(26rem, 62cqw)`, for content-heavy panels.
- **`UpdateNotice`** takes `clearSides?: boolean`: it keeps 0.75rem clear of the left and right safe areas as well as the top.

## Long lists

`VirtualGrid` (`/ui`) draws a long list in rows of `columns`, such as 200 faces. Rows off screen skip layout and paint
(`content-visibility`), and nothing unmounts, so scrolling back finds everything where it was.

## Getting in (`/auth`, `/places`)

```tsx
// main.tsx: the game passes its Firebase config; without one (local dev) auth is off and the user is `local-dev`.
import { AuthProvider } from '@luismlorenzana/uma-kit/auth'
import { watchAppUpdates } from '@luismlorenzana/uma-kit/places'
import { registerSW } from 'virtual:pwa-register'

const firebase = { apiKey: import.meta.env.VITE_FIREBASE_API_KEY, authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN, projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID }
watchAppUpdates(registerSW)
root.render(<AuthProvider config={firebase}><RouterProvider router={router} /></AuthProvider>)

// Root.tsx: splash → sign-in → boot → first launch → start page, always in that order.
const auth = useAuth()
<BootGates
  auth={auth}
  boot={async ({ uid }) => ({ firstLaunch: await openDeviceSave(uid) === 'new' })}
  firstLaunch={(done) => <FirstLaunch onDone={done} />}
  startPath={() => lastPage()}
  words={{ name: 'Uma Farm', tagline: 'A city, and everyone in it.' }}
>
  <UpdateNotice />
  <Outlet />
</BootGates>
```

- **`BootGates`** runs the game's `boot` once per user and attempt (StrictMode's second effect reuses it), shows the
  sign-in gate when auth is on and nobody is signed in (with "Sign-in didn't finish" after a failed redirect), a retry
  when the boot fails, the first-launch step only when the boot says so, then opens `startPath()` once, only when the
  app was opened at `/`.
- **`criticalAction(fn)`** holds an update's Restart until `fn` has committed; wrap every gameplay tap.
- **Words:** every string is a prop with an English default (`BOOT_WORDS`, `UPDATE_WORDS`).

## Content (`/content`)

```tsx
import { ContentProvider, createContentClient, useArtUrl, AtlasSprite, imagePath } from '@luismlorenzana/uma-kit/content'

const content = createContentClient({ token: () => auth.idToken() })   // base '/api' by default
root.render(<ContentProvider client={content}>…</ContentProvider>)

const manifest = await content.manifest()                  // the channel's, once a session
const outfits = await (await content.release()).set(manifest, 'outfits')   // uma-data's client, for the game's sets
const bust = useArtUrl(imagePath(art, 'outfit-busts', outfitId))          // a blob URL, or null while loading
<AtlasSprite art={art} family="outfit-icons" frameKey={outfitId} size={48} />
const enemies = JSON.parse(new TextDecoder().decode(await content.pack('enemies.json')))
const face = usePackUrl(enemy.face.path)
```

- **Release files** (`atlases/…`, `art/…`) must be in the manifest; their bytes are checked against its SHA-256 and kept
  in memory for the session and in Cache Storage (`uma-kit-content`) under that hash, so art survives a restart. A
  damaged cached copy is downloaded again.
- **Private packs** come from `/api/content/`; hash-named files are kept in Cache Storage too, index files are fetched
  fresh.
- **uma-data loads on first use** (`import()`), never at import, so it stays out of the startup bundle.
- **Complete offline boot:** `createContentRuntime({ ...clientOptions, store, readMetadata, parseMetadata,
  prepare })` prepares a pinned release with game-owned metadata/shapes. Only a complete preparation is saved;
  failures try the last complete snapshot, except 401/403. `load()` returns `{ value, client, origin }`, and `clear()`
  cancels pending loads and revokes URLs without deleting persistent bytes or the snapshot. `contentSnapshotStore(key)`
  tolerates unavailable localStorage; `metadataKey`, `cacheName` and `cacheKey(hash)` preserve a game's existing cache.
- **Every set, atlas and image** uses the same size/full-SHA-256 verified cache, including disk hits. Required private
  data calls `client.pack(path, { path, bytes, sha256 })` for the same guarantee. Unenveloped private indexes stay fresh;
  existing hash-named `packUrl` caching is not a full-hash verification contract.
- **URL lifetime:** `useArtUrl(pathOrFallbackPaths, optionalSource)` holds while displayed, clears a previous identity
  immediately and ignores late completions. Imperative/canvas consumers call `client.hold(path)` before `artUrl`, release
  after playback and `dispose()` at session end. The bounded LRU never revokes held or just-returned images; released
  excess is trimmed. `urlLimit` configures the in-memory window. `AtlasFrame` draws an already-loaded responsive atlas
  asset, with the same crop as `AtlasSprite`; neither copies a game component.
- **`contentProblem(error)`** names what went wrong (`signed-out`, `not-allowed`, `missing`, `damaged`, `offline`,
  `failed`); the game says it in its own words.

## Changing it

The kit changes here, in a uma-platform session, and ships as a new version; each game pins it exactly. Try a change in a
game with `pnpm link` (never committed). A game that needs a new behaviour adds an option here instead of copying a
component.
