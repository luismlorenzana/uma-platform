// The demo's own pictures: ten invented women and their places, drawn here so the screens can be judged before the
// stand-in art package has these slots. Never shipped.
import { ART_FRAMES, type ArtLayer, type ArtSlot, type Mood } from '@luismlorenzana/uma-engine'
import { hash } from '../src/dice.js'

interface Look { hair: string; skin: string; eye: string; style: 'bun' | 'bob' | 'pony' | 'long' | 'wavy' | 'braid'; top: string }
export const LOOKS: Record<string, Look> = {
  hanne: { hair: '#8c4a2c', skin: '#f2cbad', eye: '#5d7d3b', style: 'bun', top: '#c96f4a' }, odile: { hair: '#2c3149', skin: '#ecc3a6', eye: '#4a74b5', style: 'bob', top: '#4a6fa0' },
  bryn: { hair: '#dcb468', skin: '#f5d4b8', eye: '#2f8b8f', style: 'pony', top: '#a3403f' }, maren: { hair: '#5d2f55', skin: '#d9a686', eye: '#9150a5', style: 'long', top: '#5c4a86' },
  sunniva: { hair: '#c8573a', skin: '#f6d6bf', eye: '#3f8f5a', style: 'wavy', top: '#3f7a63' }, signe: { hair: '#ccd2e2', skin: '#efc8ab', eye: '#5d6fc0', style: 'long', top: '#56618a' },
  dagny: { hair: '#3b2a22', skin: '#b67c59', eye: '#c08a2e', style: 'braid', top: '#b9812f' }, lotte: { hair: '#e59f9a', skin: '#f5d0b6', eye: '#b3486b', style: 'bob', top: '#c2577a' },
  runa: { hair: '#1f4140', skin: '#c88f6b', eye: '#3aa79a', style: 'pony', top: '#2f7f86' }, petra: { hair: '#757a40', skin: '#e8ba96', eye: '#7a5c2c', style: 'wavy', top: '#7b7a44' },
}
const mix = (a: string, b: string, t: number) => { const h = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), x = h(a), y = h(b); return `#${x.map((v, i) => Math.round(v + (y[i]! - v) * t).toString(16).padStart(2, '0')).join('')}` }

type Mouth = 'smile' | 'laugh' | 'flat' | 'smirk' | 'soft' | 'o' | 'pout'
const FACE: Partial<Record<Mood, { eyes: 'open' | 'shut' | 'half'; look?: number; brows: [number, number]; mouth: Mouth; blush?: boolean }>> = {
  neutral: { eyes: 'open', brows: [130, 129], mouth: 'smile' }, happy: { eyes: 'open', brows: [128, 126], mouth: 'smile', blush: true }, laughing: { eyes: 'shut', brows: [128, 126], mouth: 'laugh', blush: true },
  surprised: { eyes: 'open', brows: [124, 122], mouth: 'o' }, thinking: { eyes: 'open', look: 3, brows: [131, 129], mouth: 'flat' }, determined: { eyes: 'open', brows: [128, 134], mouth: 'smirk' },
  pouting: { eyes: 'open', look: -3, brows: [128, 132], mouth: 'pout' }, tender: { eyes: 'half', brows: [131, 128], mouth: 'soft', blush: true }, sleepy: { eyes: 'half', brows: [134, 131], mouth: 'flat' }, shy: { eyes: 'half', look: -3, brows: [131, 127], mouth: 'soft', blush: true },
}
function face(mood: Mood, eye: string): string {
  const f = FACE[mood] ?? FACE.neutral!, half = f.eyes === 'half' ? 3 : 0, dx = f.look ?? 0
  const one = (x: number) => f.eyes === 'shut' ? `<path d='M${x - 8} 149Q${x} 140 ${x + 8} 149' fill='none' stroke='#2a1d22' stroke-width='3' stroke-linecap='round'/>`
    : `<ellipse cx='${x + dx}' cy='${149 + half / 2}' rx='6.6' ry='${9 - half}' fill='${eye}'/><ellipse cx='${x + dx}' cy='${150 + half / 2}' rx='3.2' ry='${5 - half / 2}' fill='#1b1420'/><circle cx='${x + dx + 2}' cy='${146 + half}' r='2.2' fill='#fff'/><path d='M${x - 10} ${145 + half}Q${x} ${134 + half} ${x + 10} ${145 + half}' fill='none' stroke='#2a1d22' stroke-width='3' stroke-linecap='round'/>`
  const brow = (x: number, a: number, b: number) => `<path d='M${x - 9} ${a}L${x + 9} ${b}' stroke='#2a1d22' stroke-opacity='.55' stroke-width='2.4' stroke-linecap='round'/>`
  const m: Record<Mouth, string> = { smile: 'M141 173Q150 180 159 173', laugh: 'M139 171Q150 186 161 171Z', flat: 'M143 176Q150 175 157 176', smirk: 'M140 174Q152 180 161 171', soft: 'M142 173Q150 180 158 173', o: 'M146 174a4 5 0 1 0 8 0a4 5 0 1 0 -8 0', pout: 'M143 178Q150 172 157 178' }
  return `<path d='M150 158l-2 5h3' fill='none' stroke='#a8674f' stroke-width='1.5' stroke-linecap='round'/>${one(130)}${one(170)}${brow(130, f.brows[0], f.brows[1])}${brow(170, f.brows[1], f.brows[0])}<path d='${m[f.mouth]}' fill='${f.mouth === 'laugh' || f.mouth === 'o' ? '#b5484d' : 'none'}' stroke='#8c3f43' stroke-width='2.3' stroke-linecap='round' stroke-linejoin='round'/>${f.blush ? "<ellipse cx='121' cy='163' rx='8' ry='4' fill='#e8705f' opacity='.32'/><ellipse cx='179' cy='163' rx='8' ry='4' fill='#e8705f' opacity='.32'/>" : ''}`
}
function figure(id: string, mood: Mood): string {
  const w = LOOKS[id]!, dark = mix(w.hair, '#120a18', 0.38), light = mix(w.hair, '#ffffff', 0.28)
  const back = { long: 'M94 138C84 66 216 66 206 138C214 214 226 276 214 344L86 344C74 276 86 214 94 138Z', wavy: 'M94 138C84 66 216 66 206 138C230 172 208 200 226 236C240 276 216 296 224 322L78 322C84 296 60 276 74 236C92 200 70 172 94 138Z', bob: 'M94 138C84 66 216 66 206 138C216 172 218 198 206 212C194 222 180 214 176 198L124 198C120 214 106 222 94 212C82 198 84 172 94 138Z', pony: 'M94 138C84 66 216 66 206 138C207 154 200 170 186 178L114 178C100 170 93 154 94 138Z', bun: 'M94 138C84 66 216 66 206 138C207 152 199 166 186 172L114 172C101 166 93 152 94 138Z', braid: 'M94 138C84 66 216 66 206 138C208 158 202 176 188 184L112 184C98 176 92 158 94 138Z' }[w.style]
  const extra = { pony: `<path d='M198 92C250 84 262 150 244 206C238 232 246 252 232 276C224 244 214 226 218 196C222 160 214 128 196 112Z' fill='${dark}'/>`, bun: `<circle cx='150' cy='56' r='27' fill='${w.hair}'/><path d='M128 54q22-20 44 0' fill='none' stroke='${light}' stroke-opacity='.6' stroke-width='3'/>`, braid: `<path d='M196 178c22 16 10 34 18 50s4 34 10 50c-14 8-24 2-30-6c4-18-10-30-6-46s-12-26-4-44z' fill='${w.hair}'/>`, long: '', wavy: '', bob: '' }[w.style]
  const bangs = w.style === 'bob' || w.style === 'long' ? 'M97 146C92 82 126 64 150 64C176 64 208 82 203 146C199 128 192 118 186 112C184 122 178 128 170 130C172 122 172 116 170 110C162 122 148 128 136 128C140 122 142 116 142 110C130 116 118 122 112 122C104 128 99 136 97 146Z' : 'M97 146C92 82 126 64 152 64C184 64 208 84 203 146C196 122 184 108 170 102C168 114 158 124 146 128C152 118 154 110 152 102C138 114 120 120 112 126C104 130 99 138 97 146Z'
  const ear = `<path d='M112 100C92 72 88 40 98 14C118 30 134 56 136 84Z' fill='${w.hair}'/><path d='M114 90C102 70 99 48 103 30C115 44 124 62 126 80Z' fill='${mix(w.skin, '#c05a5a', 0.3)}'/>`
  return `<path d='${back}' fill='${dark}'/>${extra}<path d='M132 190L168 190L170 246C160 260 140 260 130 246Z' fill='${mix(w.skin, '#8a4a3a', 0.16)}'/><g transform='translate(0 -40) scale(1 1.12)'><path d='M52 380C52 286 92 256 132 240L150 262L168 240C208 256 248 286 248 380Z' fill='${w.top}'/><path d='M132 240L150 262L168 240L176 248L152 284L124 248Z' fill='#fbf1dc'/><path d='M96 262C92 300 94 330 96 380M204 262C208 300 206 330 204 380' stroke='#000' stroke-opacity='.14' stroke-width='5' fill='none'/></g><path d='M103 134C100 84 200 84 197 134C198 170 174 202 150 206C126 202 102 170 103 134Z' fill='${w.skin}'/>${face(mood, w.eye)}<g>${ear}</g><g transform='matrix(-1 0 0 1 300 0)'>${ear}</g><path d='${bangs}' fill='${w.hair}'/><path d='M118 92Q148 74 184 92' fill='none' stroke='${light}' stroke-opacity='.55' stroke-width='5' stroke-linecap='round'/>`
}
function room(id: string, night: boolean): string {
  const h = hash(id), wall = ['#7d5a44', '#66574f', '#5a6058', '#6b4d56'][h % 4]!, wood = mix(wall, '#20120c', 0.45), n = (i: number) => hash(id, i) / 4294967296
  const shelf = (y: number) => `<rect x='900' y='${y}' width='690' height='16' fill='${wood}'/>${Array.from({ length: 11 }, (_, i) => { const t = 46 + n(i + y) * 60; return `<rect x='${925 + i * 60}' y='${y - t}' width='${28 + n(i) * 16}' height='${t}' rx='7' fill='${['#e9d9b8', '#c96f4a', '#8aa08a', '#d9b26a', '#8fa3b5'][hash(id, i, y) % 5]}'/>` }).join('')}`
  return `<rect width='1672' height='941' fill='${mix(wall, night ? '#141226' : '#d9a970', night ? 0.45 : 0.12)}'/><rect x='150' y='90' width='520' height='400' rx='12' fill='${night ? '#1c2444' : '#b9d3dc'}'/>${night ? Array.from({ length: 26 }, (_, i) => `<circle cx='${170 + n(i) * 480}' cy='${110 + n(i + 40) * 230}' r='${1.5 + n(i + 80) * 2.5}' fill='#fff' opacity='.8'/>`).join('') + "<path d='M150 400l90-60l70 50l110-90l90 80l80-40l80 60v90H150z' fill='#10142a'/>" : "<path d='M150 400l90-70l80 50l110-90l90 80l80-40l70 60v100H150z' fill='#8fae9b'/>"}<path d='M410 90V490M150 290H670' stroke='#f0dfbe' stroke-width='15'/><rect x='150' y='90' width='520' height='400' rx='12' fill='none' stroke='#f0dfbe' stroke-width='20'/>${shelf(230)}${shelf(400)}<circle cx='980' cy='60' r='420' fill='url(#l)'/><rect y='740' width='1672' height='201' fill='${wood}'/><rect y='728' width='1672' height='20' fill='${mix(wood, '#ffcf8a', 0.3)}'/>`
}
const svg = (w: number, h: number, box: string, body: string) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='${box}' preserveAspectRatio='xMidYMid slice'><defs><radialGradient id='l'><stop stop-color='#ffe2a0' stop-opacity='.6'/><stop offset='1' stop-color='#ffd98a' stop-opacity='0'/></radialGradient></defs>${body}</svg>`)}`

export const drawnLayer: ArtLayer = {
  source: 'stand-in',
  find: (_key, slot: ArtSlot) => {
    const frame = ART_FRAMES[slot.kind]
    if (LOOKS[slot.subject] && (slot.kind === 'portrait' || slot.kind === 'expression')) return slot.kind === 'portrait'
      ? { url: svg(525, 700, '0 0 300 385', figure(slot.subject, slot.mood ?? 'neutral')), ...frame, cutout: true, focus: [0.5, 0.35] }
      : { url: svg(192, 192, '78 24 144 184', `<rect x='0' y='0' width='300' height='385' fill='#e4dcc6'/>${figure(slot.subject, slot.mood ?? 'neutral')}`), ...frame }
    if (slot.kind === 'place') return { url: svg(1672, 941, '0 0 1672 941', room(slot.subject, slot.look === 'night')), ...frame }
    return undefined
  },
}
