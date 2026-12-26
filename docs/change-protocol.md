# Asking for changes: one game or every game

> The owner's protocol. Each game's `CLAUDE.md` links here.

## Where to ask

| The change | Ask in | Example |
|---|---|---|
| **One game:** its rules, screens, places, words, balance, economy and save | That game's session: **uma-farm**, **uma-quest** or **uma-cyberpunk** | "The first fight should end sooner" |
| **Every game:** anything a shared package draws or does (see below) | A **uma-platform** session, starting with **"Both apps:"** | "Both apps: dock the bottom bar to the screen's edge" |
| **Art:** new or redrawn art | The game's session. It writes a packet: Claude draws pixel art and kits in code, here, and ChatGPT draws every character | "Battle tiles for the hub" |
| **Master data** | A **uma-platform** session | "Import the new outfits" |

**Not sure? Ask in the game you were looking at.** If the change belongs in a shared package, that session says so in one
line and writes it up as a "Both apps:" request. Nothing waits on you to re-route it.

## What the shared packages own

- **uma-kit** draws the app around a game: the screen's frame and safe areas, colours and fonts, the bars, the menus and
  sheets, buttons, chips, tabs and panels, sign-in and updates.
- **uma-stage** draws the HD-2D world and full-frame dialogue.
- **uma-engine** plays the story: packs, scenes, saves and the art resolver. **uma-life** is the calendar and the bond.
- **uma-server** is the API every game deploys.

Each game fills them in: its places, its tabs and their names, its words, its rules and its art. "Rename the Battle tab" is
one game's change. "Make every tab label bigger" is a "Both apps:" change.

## How a "Both apps" change runs

1. **Change and test.** The uma-platform session changes the package and tests it inside each game that uses it before
   releasing: their checks pass, and anything visible is looked at in each game's local dev server, in a desktop browser at
   phone size.
2. **Release.** A patch for a fix, a minor for anything you can see.
3. **Pin.** Each game pins the exact version in its own pull request. The platform session tells each game's session the
   version and what changed, or pins a game itself when its session isn't running.
4. **Write it down.** When the change is visible, each game keeps its docs in step.

## Rules for every session

- **No forks.** A game session never edits, copies or forks a shared package. A fix that belongs there goes to
  uma-platform as a diff or a "Both apps:" request.
- **Options, not copies.** A package takes values, words and links from the game. Behaviour only one game needs becomes an
  option in the package, not a copy in that game.
- **Check locally; the phone is the owner's.** Sessions check their work with the repo's checks and the local dev server,
  never the iOS Simulator (the owner: it burns tokens, and the phone is the real test). The owner looks at anything at the
  screen's edges (the notch, the home indicator, the bars) on the phone after the deploy, so say in the delivery when a
  change touches them. A Home Screen app is sized differently from Safari.
