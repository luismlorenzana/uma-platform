// Each game's own hand. The Farm is cut paper before a lantern, Quest a painted panel in a gilt frame, Cyberpunk neon on
// steel. The hour changes the sky; the game decides what kind of sky it is.
import type { Game } from '../ids.js'

export type Hour = 'morning' | 'day' | 'dusk' | 'night' | 'hollow'
export type Weather = 'clear' | 'rain' | 'snow' | 'petals'
export interface Sky { readonly top: string; readonly mid: string; readonly low: string; readonly light: string; readonly far: string; readonly near: string; readonly lit: number }
/** `far` and `near` are what distance and closeness do to a colour; `lit` is how much the windows and lamps glow. */
export const SKIES: Readonly<Record<Game, Readonly<Record<Hour, Sky>>>> = {
  farm: {
    morning: { top: '#9cc4dc', mid: '#f3d3b8', low: '#fde9c8', light: '#fff1cf', far: '#cdb9b4', near: '#5b4657', lit: 0.25 },
    day: { top: '#6fb1d6', mid: '#bfe0e6', low: '#fbeed0', light: '#fff6dc', far: '#a9c2c4', near: '#4f4a5c', lit: 0 },
    dusk: { top: '#4a3f74', mid: '#c56d6e', low: '#f8b765', light: '#ffcf83', far: '#a0617a', near: '#33254a', lit: 0.85 },
    night: { top: '#141736', mid: '#2c2b5c', low: '#5a4478', light: '#f3e3b8', far: '#3d3a6b', near: '#14112c', lit: 1 },
    hollow: { top: '#3b3e47', mid: '#6d7079', low: '#a7a8a8', light: '#e8e6df', far: '#7c7f86', near: '#24252c', lit: 0.35 },
  },
  quest: {
    morning: { top: '#7f9fc0', mid: '#e8c9a8', low: '#f7e3b8', light: '#fff0c8', far: '#a7a79f', near: '#3f3a35', lit: 0.2 },
    day: { top: '#5d8fb6', mid: '#aecbcc', low: '#ecdfb6', light: '#fff3cc', far: '#8da796', near: '#36392f', lit: 0 },
    dusk: { top: '#48345e', mid: '#a94f45', low: '#eda650', light: '#ffc76b', far: '#86505a', near: '#2a1c2a', lit: 0.85 },
    night: { top: '#0f1730', mid: '#213659', low: '#41547a', light: '#f1e6c4', far: '#2c4160', near: '#0f1320', lit: 1 },
    hollow: { top: '#241c38', mid: '#4b3a66', low: '#7d6590', light: '#d9c6ee', far: '#4f406b', near: '#17111f', lit: 0.5 },
  },
  cyberpunk: {
    morning: { top: '#1d3350', mid: '#5f7f9a', low: '#e0b9a6', light: '#ffe0c2', far: '#587089', near: '#111c2b', lit: 0.55 },
    day: { top: '#26516e', mid: '#5c94a8', low: '#b9d6d2', light: '#eafcff', far: '#587f8d', near: '#14222e', lit: 0.35 },
    dusk: { top: '#1a1440', mid: '#6b2a6e', low: '#ff6f61', light: '#ffb38a', far: '#4c2a62', near: '#0d0b1f', lit: 1 },
    night: { top: '#05070f', mid: '#0d1a33', low: '#21305c', light: '#bfe9ff', far: '#16264a', near: '#04060d', lit: 1 },
    hollow: { top: '#12060e', mid: '#3a0f28', low: '#7a1f3c', light: '#ff9db0', far: '#461630', near: '#0a0408', lit: 0.8 },
  },
}
/** A game's words for an hour or a sky, in `look`. */
export function hourOf(name: string | undefined, fallback: Hour = 'day'): Hour {
  const t = name ?? ''
  if (/hollow|breach|grey|veil|gloam|occupied/.test(t)) return 'hollow'
  if (/night|starbell|midnight|ember/.test(t)) return 'night'
  if (/dusk|evening|sunset|festival|free/.test(t)) return 'dusk'
  if (/morning|dawn|dawnbell/.test(t)) return 'morning'
  if (/day|noon|afternoon|highbell|duty/.test(t)) return 'day'
  return fallback
}
export const weatherOf = (name: string | undefined): Weather => /rain|storm/.test(name ?? '') ? 'rain' : /snow|winter|deepfrost/.test(name ?? '') ? 'snow' : /petal|spring|greenwake|blossom/.test(name ?? '') ? 'petals' : 'clear'
/** What a game's frames, marks and lamps are drawn in. */
export const TRIM: Readonly<Record<Game, { line: string; lamp: string; paper: string; ink: string }>> = {
  farm: { line: '#f0b95c', lamp: '#ffc869', paper: '#f7ead2', ink: '#2c2036' },
  quest: { line: '#d9ae4e', lamp: '#ffcf70', paper: '#efe0b9', ink: '#231a22' },
  cyberpunk: { line: '#36e4ff', lamp: '#ff4fc3', paper: '#cfe4f5', ink: '#070b16' },
}
