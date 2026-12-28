// `@luismlorenzana/uma-kit/checks`: what holds a game to docs/ux.md. For a game's scripts and CI, never for its pages.
export { findChrome, openGame, PHONES, type GamePage, type OpenGame, type OpenOptions } from './chrome.js'
export { checkFeel, opening, sayFault, TEXT_SIZES, type FeelFault, type FeelOptions, type FeelPage, type Walk } from './feel.js'
export { contrastFaults, PAGE_RULES, pageFaults, type PageRules } from './page.js'
export { BARS, checkPlaythrough, PACE, sayPlayed, type BarId, type Fight, type Played, type PlayedBar, type PlayedRoute, type PlayOptions, type PlayPage } from './playthrough.js'
export { playRuns } from './runs.js'
export { NEVER, playerWords, sayWord, wordProblems, type PlayerWord, type WordProblem, type WordRules } from './words.js'
