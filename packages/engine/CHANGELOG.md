# @luismlorenzana/uma-engine

## 0.3.2

### Patch Changes

- Her last scene stays on screen until the fight is ready, in place of a bare spinner, and the fight is read from her first chapter on, so it's usually there already. A small mark shows only if it takes longer than a second and a half.
- The picker and her page say where she works only when it's hers (`workOf`). Everyone on the borrowed road had the same job under her name.
- **Friendship is the default (UC68).** A pack's `hold` names who has been `cleared`, and only they can be courted. Anyone else is a friend and never more, in story, saves and pictures, whoever wrote them. A pack with no `cleared`, or no `hold` at all, courts nobody; before, it courted everybody.
- `playFirstScene` accepts a track's own screen for a new tier, such as uma-life 0.6.0's.

## 0.3.1

### Patch Changes

- Sound is switched off in every game until `SOUND_ON` says otherwise: nothing plays, nothing is downloaded, and no control shows. A screen that makes its own sounds reads `useNext().hasSound`, and an extension's `layers` gets `about.hasSound`.
- Whatever a screen asks for, no art layer is asked for a picture of a held Heroine on a date, at a wedding, or in swimwear or sleepwear (UC68). `versions.json` names uma-server 0.3.1. A game's battle extension can name its own fight for a story's word (`fights`).

## 0.3.0

### Minor Changes

- A road any Heroine can borrow (`heroine/anyone`), with a hold that says who it isn't for. Sound: a level and a mute for each kind, `load` to read ahead, music in layers on the beat, and a first tap that Safari accepts. `tier/<tier>` as a scene's question, `*word*` in lines, a lost fight that can be tried again, `opening-1` straight into `opening-2`, and extensions that load pictures and sounds on demand or show a new tier themselves.

  Changed: perk pieces and `earn` are `perk/true-love`, not `perk/trueLove`. `createSound` takes layers that bring their own reader. `Library` has `versions`, `heroines` and `meet`. Settings have a level for places and buttons, and `off`.

## 0.2.0

### Minor Changes

- The engine itself. Content packs with a stand-in and an authored layer, one scene reader for play, log and replay, an art resolver that always answers, sound slots, saves as a checked journal with checkpoints, two-device handling, and the `/next` shell with its scene presenter, themes and an invented pack to play until a stand-in is published. `versions.json` is the one list of library versions.

## 0.1.0

### Minor Changes

- Contracts version 1: ids, the player and tokens, art slots, scenes, packs, rules, battles and saves.
