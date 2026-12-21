import { ART_FRAMES, type ArtLayer } from './art.js'
import { randomFrom } from './game.js'
import type { Game } from './ids.js'

// Places drawn in code for the invented pack, one mood per game. Quiet on purpose: words and people sit on top of them.
const { width: W, height: H } = ART_FRAMES.place
const n = (v: number) => Math.round(v * 10) / 10
const rect = (x: number, y: number, w: number, h: number, fill: string, more = '') => `<rect x='${n(x)}' y='${n(y)}' width='${n(w)}' height='${n(h)}' fill='${fill}' ${more}/>`
const glow = (x: number, y: number, r: number, id: string, o = 1) => `<circle cx='${n(x)}' cy='${n(y)}' r='${n(r)}' fill='url(#${id})' opacity='${o}'/>`
const fade = (id: string, c: string) => `<radialGradient id='${id}'><stop stop-color='${c}' stop-opacity='.95'/><stop offset='.25' stop-color='${c}' stop-opacity='.4'/><stop offset='1' stop-color='${c}' stop-opacity='0'/></radialGradient>`
const sky = (...stops: string[]) => `<linearGradient id='sky' x2='0' y2='1'>${stops.map((c, i) => `<stop offset='${n(i / (stops.length - 1))}' stop-color='${c}'/>`).join('')}</linearGradient>`
const svg = (defs: string, body: string) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${W}' height='${H}' viewBox='0 0 ${W} ${H}'><defs>${defs}</defs>${rect(0, 0, W, H, 'url(#sky)')}${body}</svg>`)}`

function city(seed: string): string {
  const roll = randomFrom(seed)
  let body = glow(1230, 190, 330, 'moon', 0.5) + `<circle cx='1230' cy='190' r='52' fill='#fff2d2'/>`
  for (let i = 0; i < 46; i++) body += `<circle cx='${n(roll() * W)}' cy='${n(roll() * 330)}' r='${n(0.8 + roll() * 1.6)}' fill='#fff' opacity='${n(0.25 + roll() * 0.5)}'/>`
  for (const [base, tall, colour, lit] of [[560, 300, '#2b3352', 0.24], [630, 350, '#1d2440', 0.42]] as const) {
    for (let x = -30; x < W;) {
      const w = 74 + roll() * 96, h = tall * (0.42 + roll() * 0.58)
      body += rect(x, base - h, w, h + 60, colour)
      if (roll() > 0.6) body += `<path d='M${n(x)} ${n(base - h)}l${n(w / 2)} -44l${n(w / 2)} 44z' fill='${colour}'/>`
      for (let wy = base - h + 22; wy < base - 18; wy += 34) for (let wx = x + 14; wx < x + w - 20; wx += 27) if (roll() < lit) body += rect(wx, wy, 11, 17, roll() > 0.2 ? '#ffc56b' : '#9fd0ff', `opacity='${n(0.55 + roll() * 0.4)}'`)
      x += w + 3
    }
  }
  body += rect(0, 640, W, 301, '#121831') + `<path d='M0 690H${W}v58H0z' fill='#3a3350'/><path d='M0 684H${W}v10H0z' fill='#6a5470'/>`
  for (let x = 60; x < W; x += 270) {
    body += `<path d='M${x + 20} 748a112 104 0 0 1 224 0z' fill='#0b1022'/><rect x='${x}' y='596' width='7' height='92' fill='#1a1c30'/>` + glow(x + 3, 590, 120, 'lamp', 0.8) + `<circle cx='${x + 3}' cy='590' r='10' fill='#ffe9b8'/>`
    body += `<path d='M${x - 7} 800h22l12 141h-46z' fill='#ffc56b' opacity='.1'/>`
  }
  return svg(sky('#141b3c', '#32325c', '#a4647c', '#f0a765') + fade('moon', '#ffe6b0') + fade('lamp', '#ffc56b'), body)
}

function country(seed: string): string {
  const roll = randomFrom(seed)
  let body = glow(420, 470, 520, 'sun', 0.9) + `<circle cx='420' cy='470' r='60' fill='#fff0c4'/>`
  for (let i = 0; i < 7; i++) { const x = roll() * W, y = 70 + roll() * 210; body += `<ellipse cx='${n(x)}' cy='${n(y)}' rx='${n(120 + roll() * 170)}' ry='${n(9 + roll() * 12)}' fill='#ffd9ab' opacity='.38'/>` }
  for (const [y, swell, colour] of [[500, 62, '#8b7f9c'], [560, 74, '#6d7a72'], [640, 66, '#4c6350']] as const) {
    let d = `M0 ${H}V${y}`
    for (let x = 0; x < W; x += 209) d += `q104 ${n(-swell * (0.5 + roll()))} 209 ${n((roll() - 0.5) * 26)}`
    body += `<path d='${d}V${H}z' fill='${colour}'/>`
  }
  body += `<g fill='#5b4a5e'><path d='M1160 520v-210h44v-26h16v26h30v-26h16v26h44v210z'/><path d='M1310 540v-150h110v150zM1090 540v-120h80v120z'/><path d='M1152 312l84 -120l84 120zM1300 392l64 -86l64 86z'/></g><path d='M1236 192v-54l58 18l-58 18' fill='#d86a4a'/>`
  for (const [x, y] of [[1190, 350], [1262, 400], [1350, 432], [1120, 460]] as const) body += rect(x, y, 13, 24, '#ffd27a')
  for (let i = 0; i < 26; i++) { const x = roll() * W, y = 640 + roll() * 60, h = 70 + roll() * 90; if (x > 560 && x < 1010) continue; body += `<path d='M${n(x)} ${n(y)}l${n(h * 0.3)} ${n(h)}h${n(-h * 0.6)}z' fill='#2f4638'/>` }
  body += `<path d='M700 ${H}C760 800 800 720 790 655h70c0 66 110 150 190 286z' fill='#c79b6c'/>`
  body += `<g fill='#4a3226'><path d='M610 ${H}V560h42v381zM1000 ${H}V560h42v381z'/><path d='M584 566h484v-36H584z'/><path d='M652 640h70v26h-70zM930 640h70v26h-70z'/></g>` + glow(631, 600, 110, 'fire', 0.9) + glow(1021, 600, 110, 'fire', 0.9)
  return svg(sky('#57518a', '#b0688a', '#f29a70', '#ffd08a') + fade('sun', '#ffe0a0') + fade('fire', '#ff9d4a'), body)
}

function station(seed: string): string {
  const roll = randomFrom(seed)
  let body = ''
  for (let i = 0; i < 130; i++) body += `<circle cx='${n(roll() * W)}' cy='${n(roll() * 560)}' r='${n(0.6 + roll() * 1.7)}' fill='#d9f3ff' opacity='${n(0.2 + roll() * 0.7)}'/>`
  body += glow(1200, 330, 420, 'halo', 0.7) + `<circle cx='1200' cy='330' r='190' fill='#16375a'/><path d='M1010 330a190 190 0 0 1 380 0a260 190 0 0 0 -380 0z' fill='#2f7fa6' opacity='.7'/>`
  for (let x = -20; x < W; x += 236) body += `<path d='M${x} 0h34l26 590h-34z' fill='#0a1220'/><path d='M${x + 32} 0h4l26 590h-4z' fill='#35d0d8' opacity='.4'/>`
  body += rect(0, 0, W, 46, '#0a1220') + rect(0, 46, W, 4, '#d8567e', `opacity='.75'`) + rect(0, 560, W, 40, '#111c2e') + rect(0, 556, W, 5, '#35d0d8') + rect(0, 600, W, 341, '#0b1322')
  for (let x = 40; x < W; x += 150 + roll() * 60) {
    const w = 96 + roll() * 70, h = 74 + roll() * 116, c = ['#1d3047', '#3b2440', '#23384a'][Math.floor(roll() * 3)]!
    body += rect(x, 664 - h, w, h, c) + rect(x + 9, 664 - h + 12, w - 18, 4, roll() > 0.5 ? '#35d0d8' : '#ffb84d', `opacity='.65'`)
  }
  for (let i = -9; i <= 9; i++) body += `<path d='M${W / 2 + i * 60} 664L${W / 2 + i * 250} ${H}' stroke='#35d0d8' stroke-width='2' opacity='.22'/>`
  for (const y of [690, 734, 806]) body += rect(0, y, W, 2, '#35d0d8', `opacity='.2'`)
  body += glow(330, 580, 300, 'pink', 0.45) + glow(1480, 580, 280, 'halo', 0.4)
  return svg(sky('#050912', '#0b1830', '#1a2a4c') + fade('halo', '#35d0d8') + fade('pink', '#d8567e'), body)
}

const DRAW: Record<Game, (seed: string) => string> = { farm: city, quest: country, cyberpunk: station }

/** Every place the invented pack asks for, and the title. Real pictures and stand-ins come before these. */
export function sketchLayer(game: Game): ArtLayer {
  const drawn = new Map<string, string>()
  return {
    source: 'stand-in',
    find: (key, slot) => {
      if (slot.kind !== 'place' && !(slot.kind === 'splash' && slot.subject === 'title')) return undefined
      if (slot.look) return undefined // One drawing for every time of day.
      let url = drawn.get(key)
      if (!url) { url = DRAW[game](slot.subject); drawn.set(key, url) }
      return { url, width: W, height: H }
    },
  }
}
