# One feel on the phone

> **The rules every game is held to,** and what holds them. A rule with a check fails the build. A rule without one is for whoever
> plays the change before it's merged. The atlas found that the first versions of the games read as web forms. These are the rules
> that keep the new ones feeling like games.

## The short answer

- **Drawn for a phone held sideways,** 844×390, and whole on the smallest one, 667×375, at every text size.
- **Everything you press is a thumb wide,** 44 points, with the main things under your thumbs.
- **Nothing on screen is ours:** no ids, no code names, no "stand-in", nothing unfinished.
- **It reads with the sound off, in one colour, and standing still.**
- **It opens fast** and never makes you look at a spinner.

## The rules

### Size and touch

| Rule | Held by |
|---|---|
| Landscape first, at 844×390. Nothing cut off, covered or past the edge there or at 667×375, with the smallest or the largest text | The page check |
| What you press is at least 44×44 points, and no two of them overlap | The page check |
| The main action is within a thumb's reach: the bottom corners, never the top middle | By eye |
| Nothing is more than three taps from the day | By eye |
| Text grows when the player asks. A page for reading grows all the way. A screen that's a picture grows its words until the picture's full | The page check, and [Life's guide](../packages/life/README.md#looking-at-it) |

### Teaching

| Rule | Held by |
|---|---|
| A thing is taught as you do it, the first time it matters, by whoever it helps, and once | By eye. The save remembers what's been taught |
| No tutorial screens and no manuals. If it needs one, change the thing | By eye |

### Words

| Rule | Held by |
|---|---|
| A player never reads an id, a code name, anything unfinished, or a word of ours: stand-in, placeholder, pack, slot | The words check |
| A name that didn't come is never a blank, a brace or "undefined" | The page check |
| A refusal says what's true in the game and what to do instead | By eye |
| Which story is golden is never shown to a player. `?dev=1` shows it to us | The words check |

### Silence

Sound is parked, and plenty of people play with it off. **Every moment reads without it:** a mark, a red edge, a word on the hit, a
movement. If a sound carries something, something on the screen carries it too. By eye, with the sound off.

### Colour

| Rule | Held by |
|---|---|
| Words can be read against what's really behind them: 4.5 to 1, or 3 to 1 for big ones. Over a picture, the picture counts | The page check |
| Colour is never the only cue. An element, a warning or a state has a shape, a mark or a word too. The Farm's ten elements each have their own shape | By eye, in shades of grey |

### Motion

| Rule | Held by |
|---|---|
| With "less movement" on, nothing keeps moving by itself. An endless animation stops. It's never only made faster | The page check |
| Going from one screen to another takes under 300 ms | By eye |
| No loading screen longer than a second without saying what's coming | By eye |

### Size

| Rule | Held by |
|---|---|
| The first load is under 180 KB, gzip | `scripts/check-size.mjs`, with `build` |
| Every screen loads when it's opened, and a game's rules [as it opens](ecosystem/contracts.md#how-your-track-plugs-in) | The same, by its list of what must never be in the first load |

### Names to read aloud

Every button, link and field has a name, so a screen reader and a test can both use it. The page check.

## The checks

| Check | What it does | When |
|---|---|---|
| **Words** | Reads every string in the game's source that a player could see: between tags, read aloud, or a sentence in the code | With `lint` |
| **The page** | Builds the game with nobody signed in and plays it in a real Chrome: the title, the settings, a new game, her first scene to its end, the day, and every page in the menu. It looks at each one at both phone sizes and the smallest and largest text. About 20 seconds | With `build` |
| **The playthrough** | Plays the same build as a person would, with real presses: [below](#the-playthrough). About 30 seconds | With `build` |

All three are `@luismlorenzana/uma-kit/checks`, so a fix there reaches all three games. The game skeleton has them from the start. The shared
packages' words are checked in this repo, and a pack's words by `pnpm pack:build`.

**A game adds its own screens** in `apps/web/scripts/check-feel.mjs`. The rest of the walk is already there:

```js
const walk = async (page) => {
  await opening(page)
  await page.go('/rpg/map'); await page.until('.map'); await page.look('the map')
}
```

**Something's right after all?** Allow it where the check is, with why: `{ fault: /^hard to read: “Ghost”/, why: 'She’s fading' }`.
A reason that doesn't convince whoever reviews it means the screen changes instead.

**No Chrome?** On your machine the page check and the playthrough say so and are skipped. In CI it fails. `CHROME` names one that's somewhere else.

**In CI there's no 3D.** GitHub's machines have no graphics card, and a fight or a walk drawn in software moves a frame at a time, for
longer than a check waits. So there the checks see what a phone without 3D shows: every word, button and rule, and none of the drawing.
On your own machine the same checks run in 3D, so run them before a pull request that changes what's drawn. A check of the drawing
itself, such as uma-stage's budget, asks for it with `threeD: true`, and so does a game whose fight can't be played without it. A check
that's given a `chrome` of its own leaves that one as it is.

## The playthrough

It starts at the title with a new save and plays on: her first scene and its choice, the first fight, her page, a face on tomorrow, and
whatever today has with her. Then every place in the menu, and tomorrow, to the evening that was promised. It closes the app in the
middle of a scene and in the middle of an evening, and everything has to be there when it opens. A press goes to a point on the
screen, so a button that's covered can't be pressed.

**After the minutes it also looks at Life's own screens,** the ones every game shares, so [the atlas](atlas/README.md) and Uma Design
have them: on the morning after the promised evening, `messages` (`/life/messages`, looked at again once the app's been closed) and
`road` (her page's Road tab), and `festival` the first time the run presses anything while a festival (`.ul-fair`) is on the
screen, a game's own steps included. None of it counts towards the minutes.

**It fails when one of [the first ten minutes](ecosystem/roadmap.md#the-first-ten-minutes) comes too late:** a scene with an answered
choice by minute 2, a fight by minute 5, her page by minute 8, and the calendar with something to do with her by minute 20. The
minutes are a person's and not the robot's: every word once at 200 a minute, a second for a press and three to think in a choice or a
fight. Where the game itself takes longer, its time counts.

**A game adds its own steps** in `apps/web/scripts/check-play.mjs`, as its systems land:

| In the script | What it says |
|---|---|
| `NOT_YET` | A promise this game can't keep yet, and the packet that brings it. Once it's kept the check says to take it out, so it can't slip back quietly |
| `fight(page, how)` | Plays the fight that's open and leaves it, `'well'` or `'badly'`, and says `'won'` or `'lost'`. Played well it has to be won, and played badly it has to be lost |
| `toFight(page)` | The way to the first fight from the day, when no scene opens it |
| `more(page)` | The game's own screens. `page.at('hub', '/rpg/map')` when it gets to one of [the atlas's routes](atlas/README.md), and `page.did('hub')` once it did what it's for. The path is looked at again after the app was closed. `page.at('fight', …)` names the screen that shows what a fight left behind |

```js
const STEPS = {
  toFight: async (page) => { await page.touch('.ue-menu-button'); await page.tap('The yard') },
  async fight(page, how) {
    while (!await page.has('.yard[data-end]')) await page.tap(how === 'well' && await page.has('.yard[data-winding]') ? 'Hold your ground' : 'Shoo it')
    const end = await page.eval("document.querySelector('.yard').dataset.end")
    await page.tap('Go home')
    return end
  },
}
```

**Where do the minutes go?** `pnpm --filter web play --tell` says every press and its minute. `--packs <folder>` plays real packs in
place of the invented scene, `--minutes` stops once every promise is kept or missed, and `--record <folder>` keeps a picture of each screen: that's how [the atlas](atlas/README.md) grades a game.
