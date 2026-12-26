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

Both are `@luismlorenzana/uma-kit/checks`, so a fix there reaches all three games. The game skeleton has them from the start. The shared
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

**No Chrome?** On your machine the page check says so and is skipped. In CI it fails. `CHROME` names one that's somewhere else.
