import { useMemo } from 'react'
import { useNext } from '@luismlorenzana/uma-engine/react'

/** The bond half's moments (definition, "How it feels in the hand"). A real sound under the same name takes over. */
export type Moment = 'day-turn' | 'morning' | 'visit-open' | 'visit-lands' | 'visit-fine' | 'light-1' | 'light-2' | 'light-3' | 'light-4' | 'plan-pin' | 'supper-sit' | 'bond-grows' | 'hush' | 'door-close' | 'tier' | 'play-tick' | 'play-good' | 'call-in' | 'call-open' | 'gift'

interface Note { hz: number; at?: number; for?: number; gain?: number; shape?: OscillatorType; to?: number }
// Warm and small: a kitchen, a tram bell, a music box. The four lights are one sound at four pitches.
const light = (hz: number): Note[] => [{ hz, for: 0.9, gain: 0.09, shape: 'triangle' }, { hz: hz * 2, for: 0.5, gain: 0.03 }]
const NOTES: Record<Moment, Note[]> = {
  'day-turn': [{ hz: 880, for: 1.4, gain: 0.08 }, { hz: 1318.5, for: 1.1, gain: 0.03 }, { hz: 880, at: 0.42, for: 1.6, gain: 0.07 }, { hz: 1318.5, at: 0.42, for: 1.2, gain: 0.03 }],
  morning: [{ hz: 392, for: 0.5, gain: 0.05, shape: 'triangle' }, { hz: 523.3, at: 0.12, for: 0.6, gain: 0.05, shape: 'triangle' }, { hz: 659.3, at: 0.26, for: 0.9, gain: 0.05, shape: 'triangle' }],
  'visit-open': [{ hz: 587.3, for: 0.12, gain: 0.05, shape: 'triangle' }, { hz: 440, at: 0.07, for: 0.2, gain: 0.04 }],
  'visit-lands': [{ hz: 523.3, for: 0.3, gain: 0.08, shape: 'triangle' }, { hz: 659.3, at: 0.1, for: 0.3, gain: 0.08, shape: 'triangle' }, { hz: 987.8, at: 0.2, for: 0.8, gain: 0.08, shape: 'triangle' }],
  'visit-fine': [{ hz: 493.9, for: 0.3, gain: 0.05, shape: 'triangle' }],
  'light-1': light(392), 'light-2': light(493.9), 'light-3': light(587.3), 'light-4': light(784),
  'plan-pin': [{ hz: 210, to: 120, for: 0.07, gain: 0.14, shape: 'square' }],
  'supper-sit': [{ hz: 1760, for: 0.14, gain: 0.03 }, { hz: 2093, at: 0.11, for: 0.18, gain: 0.03 }, { hz: 330, at: 0.05, for: 0.4, gain: 0.05, shape: 'triangle' }],
  'bond-grows': [{ hz: 440, for: 0.6, gain: 0.05, shape: 'triangle' }, { hz: 554.4, at: 0.09, for: 0.7, gain: 0.05, shape: 'triangle' }],
  hush: [{ hz: 196, for: 2.6, gain: 0.05, shape: 'triangle' }, { hz: 293.7, at: 0.3, for: 2.4, gain: 0.03 }],
  'door-close': [{ hz: 130, to: 70, for: 0.16, gain: 0.2, shape: 'triangle' }, { hz: 1450, at: 0.09, for: 0.03, gain: 0.05, shape: 'square' }],
  tier: [{ hz: 293.7, for: 2.4, gain: 0.07, shape: 'triangle' }, { hz: 440, at: 0.12, for: 2.3, gain: 0.06, shape: 'triangle' }, { hz: 587.3, at: 0.24, for: 2.2, gain: 0.06, shape: 'triangle' }, { hz: 740, at: 0.4, for: 2.2, gain: 0.06, shape: 'triangle' }, { hz: 1174.7, at: 0.62, for: 2, gain: 0.04 }],
  // An old set: two soft tones and a breath of static, then the click.
  'call-in': [{ hz: 659.3, for: 0.22, gain: 0.05 }, { hz: 880, at: 0.26, for: 0.3, gain: 0.05 }, { hz: 659.3, at: 1.1, for: 0.22, gain: 0.04 }, { hz: 880, at: 1.36, for: 0.3, gain: 0.04 }],
  'call-open': [{ hz: 1200, to: 300, for: 0.05, gain: 0.08, shape: 'square' }, { hz: 440, at: 0.08, for: 0.3, gain: 0.03 }],
  gift: [{ hz: 1318.5, for: 0.05, gain: 0.03, shape: 'square' }, { hz: 1174.7, at: 0.06, for: 0.05, gain: 0.03, shape: 'square' }, { hz: 784, at: 0.18, for: 0.5, gain: 0.06, shape: 'triangle' }, { hz: 1046.5, at: 0.3, for: 0.7, gain: 0.06, shape: 'triangle' }],
  'play-tick': [{ hz: 740, for: 0.06, gain: 0.04 }],
  'play-good': [{ hz: 659.3, for: 0.2, gain: 0.06, shape: 'triangle' }, { hz: 880, at: 0.07, for: 0.3, gain: 0.06, shape: 'triangle' }],
}

let context: AudioContext | undefined
function ring(notes: Note[], volume: number) {
  try {
    context ??= new AudioContext()
    if (context.state === 'suspended') void context.resume()
    for (const note of notes) {
      const at = context.currentTime + (note.at ?? 0), long = note.for ?? 0.2, tone = context.createOscillator(), gain = context.createGain()
      tone.type = note.shape ?? 'sine'; tone.frequency.setValueAtTime(note.hz, at)
      if (note.to) tone.frequency.exponentialRampToValueAtTime(note.to, at + long)
      gain.gain.setValueAtTime(0, at); gain.gain.linearRampToValueAtTime((note.gain ?? 0.05) * volume, at + 0.012); gain.gain.exponentialRampToValueAtTime(0.0001, at + long)
      tone.connect(gain); gain.connect(context.destination); tone.start(at); tone.stop(at + long + 0.05)
    }
  } catch { /* No sound on this device. */ }
}
/** Sound is parked, on the owner's word (P273). What's built stays, and this is the one line that turns it on again. */
const SOUND: boolean = false
const silent = (_: Moment): void => undefined
/** Drawn in code, at the player's own volume. Asks the engine too, so a real one plays. Silent for now. */
export function useMoments() {
  const { settings, sound } = useNext()
  return useMemo(() => (SOUND ? (moment: Moment) => { sound.play(`effect/${moment}`); if (!settings.muted && settings.effects > 0) ring(NOTES[moment], settings.effects) } : silent), [settings.muted, settings.effects, sound])
}
