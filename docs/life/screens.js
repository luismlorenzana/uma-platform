// The Life definition's screens: drawn mock-ups at 844×390, for docs/life/definition.md.
// Everything here is invented: the women, their names, their lines and the pictures (UC62). No real art, no story text.
// A page holds <div class="shot" data-screen="farm-day"></div>; this file fills it. A classic script, so it opens from disk.
(() => {
  // ---------------------------------------------------------------- the cast: ten invented women
  const W = {
    hanne: { n: 'Hanne', hair: '#8c4a2c', skin: '#f2cbad', eye: '#5d7d3b', st: 'bun', top: '#c96f4a' },
    odile: { n: 'Odile', hair: '#2c3149', skin: '#ecc3a6', eye: '#4a74b5', st: 'bob', top: '#4a6fa0' },
    bryn: { n: 'Bryn', hair: '#dcb468', skin: '#f5d4b8', eye: '#2f8b8f', st: 'pony', top: '#a3403f' },
    maren: { n: 'Maren', hair: '#5d2f55', skin: '#d9a686', eye: '#9150a5', st: 'long', top: '#5c4a86' },
    sunniva: { n: 'Sunniva', hair: '#c8573a', skin: '#f6d6bf', eye: '#3f8f5a', st: 'wavy', top: '#3f7a63' },
    signe: { n: 'Signe', hair: '#ccd2e2', skin: '#efc8ab', eye: '#5d6fc0', st: 'long', top: '#56618a' },
    dagny: { n: 'Dagny', hair: '#3b2a22', skin: '#b67c59', eye: '#c08a2e', st: 'braid', top: '#b9812f' },
    lotte: { n: 'Lotte', hair: '#e59f9a', skin: '#f5d0b6', eye: '#b3486b', st: 'bob', top: '#c2577a' },
    runa: { n: 'Runa', hair: '#1f4140', skin: '#c88f6b', eye: '#3aa79a', st: 'pony', top: '#2f7f86' },
    petra: { n: 'Petra', hair: '#757a40', skin: '#e8ba96', eye: '#7a5c2c', st: 'wavy', top: '#7b7a44' },
  }
  let uid = 0
  const mix = (a, b, t) => {
    const h = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
    const [x, y] = [h(a), h(b)]
    return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')
  }

  /** Her expression: eyes, brows and mouth. */
  function face(mood, eye) {
    const lid = (x, d) => `<path d="M${x - 10} ${145 + d}Q${x} ${134 + d} ${x + 10} ${145 + d}" fill="none" stroke="#2a1d22" stroke-width="3" stroke-linecap="round"/>`
    const open = (x, dx = 0, half = 0) => `<ellipse cx="${x + dx}" cy="${149 + half / 2}" rx="6.6" ry="${9 - half}" fill="${eye}"/><ellipse cx="${x + dx}" cy="${150 + half / 2}" rx="3.2" ry="${5 - half / 2}" fill="#1b1420"/><circle cx="${x + dx + 2}" cy="${146 + half}" r="2.2" fill="#fff"/>${lid(x, half)}`
    const shut = (x) => `<path d="M${x - 8} 149Q${x} 141 ${x + 8} 149" fill="none" stroke="#2a1d22" stroke-width="3" stroke-linecap="round"/>`
    const brow = (x, a, b) => `<path d="M${x - 9} ${a}L${x + 9} ${b}" stroke="#2a1d22" stroke-opacity=".55" stroke-width="2.4" stroke-linecap="round"/>`
    const mouth = (d, fill) => `<path d="${d}" fill="${fill ?? 'none'}" stroke="#8c3f43" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>`
    const blush = '<ellipse cx="121" cy="163" rx="8" ry="4" fill="#e8705f" opacity=".32"/><ellipse cx="179" cy="163" rx="8" ry="4" fill="#e8705f" opacity=".32"/>'
    const nose = '<path d="M150 158l-2 5h3" fill="none" stroke="#a8674f" stroke-width="1.5" stroke-linecap="round"/>'
    const m = {
      sunny: shut(130) + shut(170) + brow(130, 130, 128) + brow(170, 128, 130) + mouth('M139 172Q150 185 161 172Z', '#b5484d') + blush,
      fired: open(130) + open(170) + brow(130, 129, 134) + brow(170, 134, 129) + mouth('M140 174Q152 180 161 171'),
      worn: open(130, 0, 3) + open(170, 0, 3) + brow(130, 134, 131) + brow(170, 131, 134) + mouth('M143 176Q150 174 157 176') + '<path d="M123 160q7 4 14 0M163 160q7 4 14 0" fill="none" stroke="#9a6a78" stroke-opacity=".5" stroke-width="1.6"/>',
      elsewhere: open(130, 3) + open(170, 3) + brow(130, 131, 130) + brow(170, 130, 131) + mouth('M144 175Q150 176 156 175'),
      restless: open(130, -3) + open(170, -3) + brow(130, 129, 132) + brow(170, 130, 130) + mouth('M143 175Q152 177 158 172'),
      soft: open(130, 0, 2) + open(170, 0, 2) + brow(130, 131, 129) + brow(170, 129, 131) + mouth('M141 173Q150 181 159 173') + blush,
      calm: open(130) + open(170) + brow(130, 130, 129) + brow(170, 129, 130) + mouth('M142 174Q150 179 158 174'),
    }
    return nose + (m[mood] ?? m.calm)
  }

  /** A drawn stand-in, head to waist. `game` sets the clothes, `lit` the warm light of a full bar. */
  function bust(id, { mood = 'calm', game = 'farm', lit = false, crop = '0 0 300 360', cls = '' } = {}) {
    const w = W[id]; const u = 'g' + ++uid
    const dark = mix(w.hair, '#120a18', 0.38); const light = mix(w.hair, '#ffffff', 0.28)
    const rim = { farm: '#ffcf7a', quest: '#ffd27d', cyber: '#6ff0ff' }[game]
    const back = {
      long: 'M94 138C84 66 216 66 206 138C214 214 226 276 214 344L86 344C74 276 86 214 94 138Z',
      wavy: 'M94 138C84 66 216 66 206 138C230 172 208 200 226 236C240 276 216 296 224 322L78 322C84 296 60 276 74 236C92 200 70 172 94 138Z',
      bob: 'M94 138C84 66 216 66 206 138C216 172 218 198 206 212C194 222 180 214 176 198L124 198C120 214 106 222 94 212C82 198 84 172 94 138Z',
      pony: 'M94 138C84 66 216 66 206 138C207 154 200 170 186 178L114 178C100 170 93 154 94 138Z',
      bun: 'M94 138C84 66 216 66 206 138C207 152 199 166 186 172L114 172C101 166 93 152 94 138Z',
      braid: 'M94 138C84 66 216 66 206 138C208 158 202 176 188 184L112 184C98 176 92 158 94 138Z',
    }[w.st]
    const extra = {
      pony: `<path d="M198 92C250 84 262 150 244 206C238 232 246 252 232 276C224 244 214 226 218 196C222 160 214 128 196 112Z" fill="${dark}"/>`,
      bun: `<circle cx="150" cy="56" r="27" fill="${w.hair}"/><path d="M128 54q22-20 44 0" fill="none" stroke="${light}" stroke-opacity=".6" stroke-width="3"/>`,
      braid: `<path d="M196 178c22 16 10 34 18 50s4 34 10 50c-14 8-24 2-30-6c4-18-10-30-6-46s-12-26-4-44z" fill="${w.hair}"/><path d="M196 206l20 8M194 230l24 8M200 256l22 6" stroke="${dark}" stroke-width="3"/>`,
    }[w.st] ?? ''
    const bangs = w.st === 'bob' || w.st === 'long'
      ? 'M97 146C92 82 126 64 150 64C176 64 208 82 203 146C199 128 192 118 186 112C184 122 178 128 170 130C172 122 172 116 170 110C162 122 148 128 136 128C140 122 142 116 142 110C130 116 118 122 112 122C104 128 99 136 97 146Z'
      : 'M97 146C92 82 126 64 152 64C184 64 208 84 203 146C196 122 184 108 170 102C168 114 158 124 146 128C152 118 154 110 152 102C138 114 120 120 112 126C104 130 99 138 97 146Z'
    const top = {
      farm: `<path d="M52 360C52 286 92 256 132 240L150 262L168 240C208 256 248 286 248 360Z" fill="${w.top}"/><path d="M132 240L150 262L168 240L176 248L152 284L124 248Z" fill="#fbf1dc"/><path d="M96 262C92 300 94 330 96 360M204 262C208 300 206 330 204 360" stroke="#000" stroke-opacity=".14" stroke-width="5" fill="none"/>`,
      quest: `<path d="M50 360C52 288 92 258 128 246C136 262 164 262 172 246C208 258 248 288 250 360Z" fill="${mix(w.top, '#3a1420', 0.25)}"/><path d="M128 246C136 262 164 262 172 246L180 254C168 280 132 280 120 254Z" fill="#e7c27a"/><path d="M50 360C54 306 74 278 104 264C110 296 104 332 100 360Z" fill="#6d5636"/><path d="M250 360C246 306 226 278 196 264C190 296 196 332 200 360Z" fill="#6d5636"/><circle cx="150" cy="279" r="7" fill="#ffe3a3"/>`,
      cyber: `<path d="M50 360C52 284 94 258 130 244L170 244C206 258 248 284 250 360Z" fill="#1c2a3d"/><path d="M124 224L176 224L182 252C168 264 132 264 118 252Z" fill="#26384f"/><path d="M118 250C134 262 166 262 182 250" stroke="${w.top}" stroke-width="4" fill="none"/><path d="M150 258V360" stroke="#0c1420" stroke-width="3"/><path d="M74 306L120 286M226 306L180 286" stroke="${lit ? '#7df6ff' : '#3d6a80'}" stroke-width="${lit ? 8 : 5}" stroke-linecap="round"/>`,
    }[game]
    const ear = `<path d="M112 100C92 72 88 40 98 14C118 30 134 56 136 84Z" fill="${w.hair}"/><path d="M114 90C102 70 99 48 103 30C115 44 124 62 126 80Z" fill="${mix(w.skin, '#c05a5a', 0.3)}"/>`
    return `<svg class="bust ${lit ? 'lit' : ''} ${cls}" viewBox="${crop}" aria-hidden="true"><defs><linearGradient id="${u}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${rim}" stop-opacity="${lit ? 0.62 : 0.1}"/><stop offset=".33" stop-color="${rim}" stop-opacity="0"/></linearGradient><clipPath id="${u}c"><path d="${back}"/><path d="M48 366C48 276 92 238 132 226L168 226C208 238 252 276 252 366Z"/><path d="M103 134C100 84 200 84 197 134C198 170 174 202 150 206C126 202 102 170 103 134Z"/></clipPath></defs>
<path d="${back}" fill="${dark}"/>${extra}<path d="M132 190L168 190L170 246C160 260 140 260 130 246Z" fill="${mix(w.skin, '#8a4a3a', 0.16)}"/><g transform="translate(0 -40) scale(1 1.12)">${top}</g>
<path d="M103 134C100 84 200 84 197 134C198 170 174 202 150 206C126 202 102 170 103 134Z" fill="${w.skin}"/>${face(mood, w.eye)}
<g>${ear}</g><g transform="matrix(-1 0 0 1 300 0)">${ear}</g><path d="${bangs}" fill="${w.hair}"/><path d="M118 92Q148 74 184 92" fill="none" stroke="${light}" stroke-opacity=".55" stroke-width="5" stroke-linecap="round"/>
<rect width="300" height="360" fill="url(#${u})" clip-path="url(#${u}c)"/></svg>`
  }
  const FACE = '84 8 132 210'
  /** A round face: on a map, on a day, at a table. */
  const chip = (id, { s = 40, game = 'farm', mood, lit, faint, label, x, y, cls = '' } = {}) =>
    `<span class="chip ${lit ? 'on' : ''} ${faint ? 'faint' : ''} ${cls}" style="--s:${s}px;${x != null ? `left:${x}px;top:${y}px;position:absolute;` : ''}"><i>${bust(id, { mood, game, lit, crop: '88 26 124 180' })}</i>${label ? `<b>${label === true ? W[id].n : label}</b>` : ''}</span>`
  const lights = (n, cls = '') => `<span class="lights ${cls}" aria-label="${n} of 4 lights">${[1, 2, 3, 4].map((i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span>`

  // ---------------------------------------------------------------- places
  const svg = (body, cls = '') => `<svg class="bg ${cls}" viewBox="0 0 844 390" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${body}</svg>`
  const grad = (id, stops, v = true) => `<linearGradient id="${id}" x1="0" y1="0" x2="${v ? 0 : 1}" y2="${v ? 1 : 0}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ''}/>`).join('')}</linearGradient>`
  const rnd = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647

  function house(x, y, w, h, wall, roof, { lit = 0.5, seed = 7, gable = true, awn } = {}) {
    const r = rnd(seed); let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${wall}"/><rect x="${x}" y="${y}" width="${w * 0.24}" height="${h}" fill="#000" opacity=".07"/>`
    s += gable ? `<path d="M${x - 7} ${y}L${x + w / 2} ${y - w * 0.42}L${x + w + 7} ${y}Z" fill="${roof}"/><path d="M${x + w / 2} ${y - w * 0.42}L${x + w + 7} ${y}L${x + w * 0.62} ${y}Z" fill="#000" opacity=".12"/>` : `<rect x="${x - 5}" y="${y - 11}" width="${w + 10}" height="12" rx="2" fill="${roof}"/>`
    for (let yy = y + 13; yy < y + h - 44; yy += 27) for (let xx = x + 11; xx < x + w - 17; xx += 23) s += `<rect x="${xx}" y="${yy}" width="12" height="16" rx="1.5" fill="${r() < lit ? '#ffd98a' : '#5d6f7c'}"/>`
    if (awn) s += `<path d="M${x + 4} ${y + h - 38}h${w - 8}l6 15h-${w + 4}z" fill="${awn}"/>${Array.from({ length: Math.floor(w / 18) }, (_, i) => `<path d="M${x + 8 + i * 18} ${y + h - 38}h8l2 15h-9z" fill="#fff6e2" opacity=".85"/>`).join('')}<rect x="${x + 9}" y="${y + h - 21}" width="${w - 18}" height="21" fill="#ffdf9b" opacity=".8"/>`
    return s
  }
  function city({ sky, far, ground, lit = 0.4, rain = false, night = false }) {
    const id = 'sky' + ++uid; const r = rnd(41)
    let s = `<defs>${grad(id, sky)}</defs><rect width="844" height="390" fill="url(#${id})"/>`
    if (night) for (let i = 0; i < 60; i++) s += `<circle cx="${r() * 844}" cy="${r() * 150}" r="${r() * 1.3 + 0.3}" fill="#fff" opacity="${r() * 0.7 + 0.2}"/>`
    for (let i = 0; i < 26; i++) { const x = i * 34 - 8; const h = 50 + r() * 70; s += `<path d="M${x} ${232 - h}l17 -13l17 13v${h}h-34z" fill="${far}" opacity="${0.5 + r() * 0.3}"/>` }
    s += house(250, 142, 96, 126, '#e6cfa7', '#a5563c', { lit, seed: 5, awn: '#c4553d' }) + house(352, 112, 82, 156, '#c99b77', '#5a6d62', { lit, seed: 9 })
    s += house(446, 150, 108, 118, '#efe0c0', '#7b5a78', { lit, seed: 13, awn: '#3f7a63' }) + house(566, 100, 70, 168, '#b7c0b4', '#8e4a3a', { lit, seed: 17 }) + house(648, 138, 116, 130, '#dfb993', '#4f6b76', { lit, seed: 21, awn: '#c98b2e' }) + house(776, 118, 80, 150, '#cfae94', '#7a4a3f', { lit, seed: 25 })
    s += `<path d="M0 268H844V390H0Z" fill="${ground}"/><path d="M0 268H844V276H0Z" fill="#000" opacity=".14"/><path d="M0 330H844M0 342H844" stroke="#3b3a38" stroke-opacity=".5" stroke-width="2"/>`
    for (let i = 0; i < 5; i++) { const x = 238 + i * 138; s += `<path d="M${x} 300V222" stroke="#2f3431" stroke-width="3"/><circle cx="${x}" cy="218" r="6" fill="#ffd98a"/><circle cx="${x}" cy="218" r="19" fill="#ffd98a" opacity="${night ? 0.3 : 0.16}"/>` }
    if (rain) for (let i = 0; i < 80; i++) { const x = r() * 880; const y = r() * 370; s += `<path d="M${x} ${y}l-5 15" stroke="#dbe8ee" stroke-opacity=".34" stroke-width="1.2"/>` }
    return s
  }
  const stars = (n, seed, h = 390) => { const r = rnd(seed); return Array.from({ length: n }, () => `<circle cx="${(r() * 844).toFixed(1)}" cy="${(r() * h).toFixed(1)}" r="${(r() * 1.4 + 0.3).toFixed(1)}" fill="${r() < 0.2 ? '#9fe8ff' : '#fff'}" opacity="${(r() * 0.7 + 0.15).toFixed(2)}"/>`).join('') }
  const hills = (cols, seed) => { const r = rnd(seed); return cols.map((c, k) => { let d = `M0 ${190 + k * 48}`; for (let x = 0; x <= 844; x += 106) d += `Q${x + 53} ${150 + k * 48 + r() * 50} ${x + 106} ${186 + k * 48 + r() * 18}`; return `<path d="${d}V390H0Z" fill="${c}"/>` }).join('') }
  const glow = (x, y, rad, c, o = 0.45) => { const g = 'gl' + ++uid; return `<defs><radialGradient id="${g}"><stop offset="0" stop-color="${c}" stop-opacity="${o}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient></defs><circle cx="${x}" cy="${y}" r="${rad}" fill="url(#${g})"/>` }
  const wood = (a, b) => `<rect width="844" height="390" fill="${a}"/>${Array.from({ length: 9 }, (_, i) => `<rect y="${i * 45}" width="844" height="43" fill="${b}" opacity="${0.28 + (i % 3) * 0.13}"/>`).join('')}`

  // ---------------------------------------------------------------- the screens
  const S = {}

  S['farm-day'] = () => `<div class="scr farm">${svg(city({ sky: [[0, '#9fb7bd'], [0.55, '#d8d6c4'], [1, '#f0dcb4']], far: '#8ba0a0', ground: '#a79a84', rain: true }))}
<div class="ribbon">Thursday · Spring 11 <em>Rain till noon</em></div>
<div class="paper today"><h4>Morning, Mayor</h4>
<button class="thr"><i class="dot way"></i><span><b>Hanne</b> has something to show you</span></button>
<button class="thr"><i class="dot said"></i><span>Supper you promised <b>Sunniva</b></span></button>
<button class="thr"><i class="dot now"></i><span>First rain of spring. <b>Odile</b> hates it</span></button>
<button class="thr"><i class="dot new"></i><span>Someone new is fixing the tram clock</span></button>
<p class="news">On the radio: two bakers, one ladder, no agreement.</p></div>
${chip('hanne', { x: 276, y: 184, s: 48, lit: true, label: true })}${chip('odile', { x: 468, y: 190, s: 48, mood: 'elsewhere', label: true })}${chip('lotte', { x: 516, y: 202, s: 40, mood: 'sunny' })}${chip('petra', { x: 672, y: 194, s: 44, mood: 'fired', label: true })}<span class="unk" style="left:378px;top:196px">?</span>
<div class="tag" style="left:262px;top:266px">Bakery</div><div class="tag" style="left:462px;top:266px">House Café · full</div><div class="tag" style="left:668px;top:266px">Workshops</div><div class="tag" style="left:362px;top:266px">Tram stop</div>
<div class="tram"><span class="lbl">Morning in</span><i class="ln"></i>${['Willowmere', 'Rookhaven', 'Heronsford', 'Emberwick', 'Larkcliff'].map((q, i) => `<button class="${i ? '' : 'on'}"><i></i>${q}</button>`).join('')}</div>
<div class="visits"><i class="on"></i><i class="on"></i><span>2 visits left this morning</span></div>
<button class="ticket"><small>Tonight · three free</small><b>Nobody yet</b></button></div>`

  S['quest-day'] = () => { const g = 'q' + ++uid; return `<div class="scr quest">${svg(`<defs>${grad(g, [[0, '#f2c98b'], [0.4, '#e9b48d'], [1, '#8fa08a']])}</defs><rect width="844" height="390" fill="url(#${g})"/>${glow(706, 70, 190, '#fff1c9', 0.8)}<circle cx="706" cy="70" r="32" fill="#fff4d6"/>${hills(['#8d9a86', '#6f8a68', '#55764f', '#3f5f40'], 11)}
<path d="M300 390C330 330 420 330 430 290C440 252 330 262 372 232C420 204 560 236 600 214C650 190 690 200 730 170" fill="none" stroke="#f0ddb0" stroke-width="11" stroke-linecap="round" opacity=".9"/><path d="M300 390C330 330 420 330 430 290C440 252 330 262 372 232C420 204 560 236 600 214C650 190 690 200 730 170" fill="none" stroke="#b98d52" stroke-width="2" stroke-dasharray="7 8"/>
<g fill="#e9dcc0" stroke="#7a5a3a" stroke-width="1.5"><path d="M330 226v-44l12-14l12 14v10h22v-24l14-16l14 16v58z"/><path d="M560 206v-26l18-14l18 14v-34l10-14l10 14v60z"/><path d="M706 160v-26l16-12l16 12v-8l12-9l12 9v34z"/></g><g fill="#a5324a"><path d="M330 182l12-14l12 14z"/><path d="M376 168l14-16l14 16z"/><path d="M596 144l10-14l10 14z"/><path d="M738 126l12-9l12 9z"/></g>`)}
<div class="qwheel"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="94" fill="#4a1222" stroke="#e7c27a" stroke-width="4"/><circle cx="100" cy="100" r="70" fill="#641a30" stroke="#e7c27a" stroke-opacity=".5"/>${Array.from({ length: 30 }, (_, i) => `<path d="M100 10V${i % 6 === 5 ? 30 : 21}" stroke="#f4dba6" stroke-width="${i % 6 === 5 ? 4 : 2}" transform="rotate(${i * 12 - 72} 100 100)"/>`).join('')}<circle cx="100" cy="100" r="13" fill="#e7c27a"/></svg><b>Highsun 14</b><span>Dawnbell</span></div>
<div class="qhead">Where will you spend the day?</div>
<button class="town on" style="left:272px;top:62px"><b>Mirrorgate</b><span>Half asleep, all quiet</span>${chip('signe', { game: 'quest', s: 30 })}${chip('petra', { game: 'quest', s: 30 })}</button>
<button class="town" style="left:480px;top:56px"><b>The mill town</b><span>It's fair day</span>${chip('dagny', { game: 'quest', s: 30, mood: 'sunny' })}</button>
<button class="town" style="left:640px;top:172px"><b>The ferry steps</b><span>Baths, and a bar</span>${chip('lotte', { game: 'quest', s: 30 })}<span class="unk sm">?</span></button>
<div class="beside"><small>On the road with you</small><div class="seat">${chip('bryn', { game: 'quest', s: 64, mood: 'fired', lit: true })}<p><b>Bryn</b> bets she'll be there first. She's already walking.</p></div><div class="alts"><small>Or</small>${chip('runa', { game: 'quest', s: 34 })}${chip('sunniva', { game: 'quest', s: 34 })}${chip('maren', { game: 'quest', s: 34 })}</div></div>
<button class="qgo">Set out</button></div>` }

  S['cyber-day'] = () => {
    const room = (x, y, w, h, n, on, who = '') => `<div class="room ${on ? 'on' : ''}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px"><small>${n}</small>${who}</div>`
    const c = (id, o = {}) => chip(id, { game: 'cyber', s: 34, ...o })
    return `<div class="scr cyber">${svg(`<rect width="844" height="390" fill="#070b14"/>${stars(150, 77)}<path d="M40 214C60 150 130 92 230 84L640 84C720 90 790 140 822 196C834 206 834 222 822 232C780 290 700 316 620 318L210 318C120 306 58 268 40 214Z" fill="#141e2d" stroke="#3b5570" stroke-width="2"/><path d="M40 214L4 196V232Z" fill="#1c2a3d"/><path d="M12 204L-10 214L12 224Z" fill="#7df6ff"/><path d="M210 318L640 318" stroke="#ff4fa3" stroke-width="2" opacity=".6"/><path d="M230 84L640 84" stroke="#7df6ff" stroke-width="2"/>`)}
<div class="ctop"><b>Free watch</b><span>Signal 9 · Homestretch, two days out</span><i class="strip"></i></div>
${room(176, 100, 118, 62, 'Quarters', 0, c('signe', { faint: true }))}${room(300, 100, 164, 62, 'Mess', 1, c('hanne', { mood: 'sunny' }) + c('dagny', { mood: 'sunny' }) + c('petra'))}${room(470, 100, 122, 62, 'Gym', 1, c('bryn', { mood: 'fired', lit: true }))}${room(598, 100, 128, 62, 'Bridge', 1, c('odile'))}
${room(112, 168, 148, 66, 'Engine room', 1, c('runa', { mood: 'worn' }))}${room(266, 168, 150, 66, 'Hangar', 0)}${room(422, 168, 126, 66, 'Medbay', 0)}${room(554, 168, 226, 66, 'Observation', 1, c('maren', { mood: 'elsewhere', lit: true, s: 40 }))}
${room(176, 240, 156, 62, 'Workshop', 1, '<span class="unk sm">?</span>' + c('lotte', { mood: 'restless' }))}${room(338, 240, 190, 62, 'Cargo', 0)}${room(534, 240, 170, 62, 'Garden', 0)}
<div class="cthr"><button><i class="dot now"></i>Maren hasn't moved in an hour</button><button><i class="dot way"></i>Bryn wants a word, and a rematch</button><button><i class="dot new"></i>Singing, below decks</button></div>
<button class="cnight"><small>Night</small><b>Open</b></button><div class="cvis"><i class="on"></i><i></i>1 visit left</div></div>` }

  S.evening = () => `<div class="scr farm eve" data-pick="one">${svg(city({ sky: [[0, '#26304f'], [0.5, '#7a5a72'], [1, '#e79a62']], far: '#3a3f5c', ground: '#4b4452', lit: 0.85, night: true }) + '<rect width="844" height="390" fill="#1a1428" opacity=".38"/>')}
<div class="eh">Who gets the evening?</div>
<button class="ecard one" data-set="one"><div class="eart">${bust('odile', { mood: 'soft', lit: true })}</div><b>Odile</b><span>The canal, now it's stopped raining</span><div class="four">${lights(4, 'pour')}</div></button>
<button class="ecard many" data-set="many"><div class="etable">${chip('hanne', { s: 56, mood: 'sunny' })}${chip('sunniva', { s: 56 })}${chip('petra', { s: 56, mood: 'fired' })}${chip('lotte', { s: 56, mood: 'sunny' })}</div><b>Supper for four</b><span>Two of them aren't speaking. Something about a ladder</span><div class="four">${lights(1, 'pour')}${lights(1, 'pour')}${lights(1, 'pour')}${lights(1, 'pour')}</div></button>
<div class="eside"><button data-set="out"><b>An evening out</b><span>With someone you're still getting to know</span></button><button data-set="early"><b>An early night</b><span>Someone will find you in the morning</span></button></div></div>`

  // One visit. The tier switch above the phone shows how much of her you can read.
  const TELL = {
    met: ['On her third coffee. Hasn’t sat down.', '', ''],
    friend: ['On her third coffee. Hasn’t sat down.', 'Worn out', ''],
    trusted: ['On her third coffee. Hasn’t sat down.', 'Worn out', 'Up since four with the ovens. Her sister’s away.'],
    dating: ['She told you herself, before you were dressed.', 'Worn out', '“Bring nothing. Expect nothing. Bring yourself.”'],
    love: ['She’s already moved the good chair to your side.', 'Worn out', 'Whatever you were about to do, she’s hoping for it.'],
  }
  const SAY = {
    tease: ['sunny', '“Three. You’re counting? Then make yourself useful and count the change as well.”', 'She laughs, and keeps moving. Now you know: it’s a long day, not a bad one.', false],
    hand: ['soft', 'You take the tray. She looks at her empty hands as if they belong to someone else, and then, for the first time today, she sits.', '“Five minutes,” she says. “Don’t tell the bread.”', true],
    listen: ['worn', '“Since four. Ask me again on Sunday and I’ll have a better story.”', 'She means it kindly. She’s still standing.', false],
  }
  S.talk = () => `<div class="scr farm talk" data-tier="friend">${svg(`<defs>${grad('caf', [[0, '#6d4a37'], [1, '#c58f5c']])}</defs><rect width="844" height="390" fill="url(#caf)"/><rect x="70" y="34" width="210" height="140" rx="6" fill="#b9cdd0"/><path d="M175 34V174M70 126H280" stroke="#f3e2c0" stroke-width="7"/><rect x="70" y="34" width="210" height="140" rx="6" fill="none" stroke="#f3e2c0" stroke-width="9"/>${Array.from({ length: 24 }, (_, i) => `<path d="M${84 + (i * 37) % 190} ${46 + (i * 53) % 108}l-4 13" stroke="#fff" stroke-opacity=".6" stroke-width="1.4"/>`).join('')}<rect x="330" y="60" width="460" height="10" fill="#4d3224"/><rect x="330" y="126" width="460" height="10" fill="#4d3224"/>${Array.from({ length: 13 }, (_, i) => `<rect x="${342 + i * 34}" y="${32 + (i % 3) * 5}" width="22" height="${28 - (i % 3) * 5}" rx="5" fill="${['#e9d9b8', '#c96f4a', '#8aa08a'][i % 3]}"/><rect x="${348 + i * 34}" y="${100 + (i % 2) * 6}" width="18" height="${26 - (i % 2) * 6}" rx="3" fill="${['#d9b26a', '#f3e2c0'][i % 2]}"/>`).join('')}<defs><radialGradient id="lampc"><stop offset="0" stop-color="#ffe2a0" stop-opacity=".6"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient></defs><circle cx="430" cy="30" r="190" fill="url(#lampc)"/><rect y="312" width="844" height="78" fill="#4a3022"/><rect y="306" width="844" height="10" fill="#8b5d3c"/>`)}
<div class="figure">${bust('hanne', { mood: 'worn' })}</div>
<div class="tell"><p data-t="0"></p><b data-t="1"></b><em data-t="2"></em></div>
<div class="nameplate"><b>Hanne</b>${lights(2, 'wick')}</div>
<div class="say"><p>Flour to the elbows, a queue of one, and it’s you.</p></div>
<div class="ways"><button data-way="tease"><small>Tease</small>Count her cups out loud</button><button data-way="hand"><small>Lend a hand</small>Take the tray off her</button><button data-way="listen"><small>Listen</small>Ask when she started</button></div>
<button class="again">Try another</button></div>`

  S.messages = () => `<div class="scr farm msg">${svg(city({ sky: [[0, '#c8d3cf'], [1, '#f3dfb8']], far: '#a9b5ac', ground: '#a79a84' }) + '<rect width="844" height="390" fill="#2a2018" opacity=".42"/>')}
<div class="phone"><div class="mlist"><button class="on">${chip('odile', { s: 40, lit: true })}<span><b>Odile</b>Friday. Wear shoes you can lose</span><i></i></button><button>${chip('hanne', { s: 40 })}<span><b>Hanne</b>I sat down. Tell no one</span></button><button><span class="stack">${chip('petra', { s: 28 })}${chip('lotte', { s: 28 })}</span><span><b>Ladder business</b>Petra: it was ALWAYS my ladder</span><i></i></button><button>${chip('sunniva', { s: 40 })}<span><b>Sunniva</b>A picture</span></button></div>
<div class="thread"><div class="mh">${chip('odile', { s: 34, lit: true })}<b>Odile</b><span>On the late tram, by the sound of it</span></div>
<p class="them">It's stopped raining. I'm taking that personally.</p><p class="them">Friday? I've found something. Wear shoes you can lose.</p><div class="plan"><div>${chip('odile', { s: 38 })}<span><b>Friday evening</b>Her turn to choose. You won't know where</span></div><button>Pin it to Friday</button><button class="alt">Another day</button></div><p class="hint">Friday's still open</p></div></div></div>`

  S.contest = () => `<div class="scr quest play" data-throws="0">${svg(`${wood('#3a1c16', '#6b3a26')}${glow(610, 120, 300, '#ffb45a')}<rect y="300" width="844" height="90" fill="#2a120e"/><g transform="translate(610 158)">${[[118, '#5a3220'], [106, '#e9d3a4'], [82, '#a5324a'], [56, '#e9d3a4'], [30, '#a5324a'], [10, '#f6d98b']].map(([r, c]) => `<circle r="${r}" fill="${c}"/>`).join('')}<g id="axes"></g></g>`)}
<div class="pfig">${bust('bryn', { game: 'quest', mood: 'fired', lit: false })}</div>
<div class="wager"><small>The wager · best of three</small><b>Loser buys supper and wears the hat</b><div class="score"><span>You <b data-s="you">0</b></span><span>Bryn <b data-s="her">1</b></span></div></div>
<p class="qline" data-line>“Take your time. I've got all night, and a very comfortable stool.”</p>
<div class="effort"><small>How hard are you trying?</small><div><button data-eff="0">Let her win</button><button data-eff="1" class="on">Play fair</button><button data-eff="2">Show off</button></div></div>
<button class="throw">Throw</button><button class="watch">Watch it instead</button></div>`

  S.quiet = () => `<div class="scr cyber quiet">${svg(`<defs>${grad('neb', [[0, '#2a1b52'], [0.5, '#0d3a56'], [1, '#050912']])}</defs><rect width="844" height="390" fill="#050912"/><g class="deep"><rect width="844" height="390" fill="url(#neb)" opacity=".75"/>${stars(320, 9, 330)}<path d="M90 90L170 60L232 112L330 84L392 132M232 112L214 196" stroke="#9fe8ff" stroke-width="1.2" fill="none" opacity=".8"/><circle cx="170" cy="60" r="3.4" fill="#fff"/><circle cx="330" cy="84" r="3.4" fill="#fff"/><circle cx="214" cy="196" r="3" fill="#ffb0dc"/></g>${stars(26, 31, 300)}<path d="M0 0H844V20H0ZM0 334H844V390H0Z" fill="#0b1320"/><path d="M270 20L236 334M590 20L628 334" stroke="#16243a" stroke-width="12"/><path d="M0 334H844" stroke="#7df6ff" stroke-opacity=".45" stroke-width="2"/>`)}
<div class="qfig">${bust('maren', { game: 'cyber', mood: 'elsewhere', lit: true })}</div>
<p class="qtext" data-q>She's looking at something. You could ask.</p><div class="ring"><button class="hold">Hold, and say nothing</button><i></i></div><button class="watch">Watch it instead</button></div>`

  S['her-move'] = () => `<div class="scr farm move">${svg(`<defs>${grad('nt', [[0, '#1b2138'], [1, '#3a2c42']])}<radialGradient id="lamp"><stop offset="0" stop-color="#ffd58a" stop-opacity=".85"/><stop offset="1" stop-color="#ffd58a" stop-opacity="0"/></radialGradient></defs><rect width="844" height="390" fill="url(#nt)"/>${Array.from({ length: 12 }, (_, r) => Array.from({ length: 16 }, (_, c) => `<rect x="${c * 56 - (r % 2) * 28}" y="${r * 28}" width="53" height="25" rx="2" fill="#5a3b40" opacity="${0.35 + ((r * 7 + c * 5) % 5) * 0.06}"/>`).join('')).join('')}<rect x="486" y="52" width="172" height="300" rx="6" fill="#2b1c1f"/><g class="door"><rect x="496" y="62" width="152" height="290" fill="#ffcf82"/><path d="M540 352V210h70v142" fill="#e0a55c" opacity=".5"/><path d="M520 352L560 232L640 200V62H496V352Z" fill="#fff0c8" opacity=".35"/></g><rect class="shutdoor" x="496" y="62" width="152" height="290" fill="#3d5a58"/><g class="shutdoor"><rect x="512" y="82" width="54" height="110" rx="4" fill="#2f4a48"/><rect x="578" y="82" width="54" height="110" rx="4" fill="#2f4a48"/><rect x="496" y="347" width="152" height="5" fill="#ffd58a"/></g><circle cx="452" cy="104" r="130" fill="url(#lamp)"/><path d="M452 76v14" stroke="#1c1416" stroke-width="3"/><rect x="441" y="88" width="22" height="30" rx="5" fill="#ffe2a0" stroke="#1c1416" stroke-width="3"/><path d="M0 352H844V390H0Z" fill="#2a2026"/>`)}
<div class="mfig">${bust('odile', { mood: 'soft', lit: true })}</div>
<div class="mline" data-m>“It's raining,” says Odile. It stopped an hour ago. She's holding the door with one foot, and your sleeve with two fingers. “You'd better come up.”</div>
<div class="two"><button data-ans="yes">Go up with her</button><button data-ans="no">Not tonight</button></div><button class="again">See it again</button></div>`

  S.morning = () => `<div class="scr cyber morn">${svg(`<defs>${grad('dawn', [[0, '#1a2740'], [1, '#33405c']])}</defs><rect width="844" height="390" fill="url(#dawn)"/><rect x="60" y="46" width="250" height="150" rx="60" fill="#0a1120" stroke="#4a6686" stroke-width="8"/>${stars(30, 4, 190).replace(/cx="(\d+)/g, (_, x) => `cx="${80 + (x % 210)}`)}<circle cx="250" cy="150" r="42" fill="#ffb98a"/>${glow(250, 150, 120, '#ffb98a')}<rect x="380" y="40" width="420" height="230" rx="10" fill="#243452"/><path d="M590 40V270" stroke="#17223a" stroke-width="4"/><rect y="300" width="844" height="90" fill="#141d30"/><rect y="296" width="844" height="6" fill="#ffcf9a" opacity=".5"/><rect x="396" y="206" width="78" height="54" rx="6" fill="#1a2740"/><path d="M410 206v-14h24v14" fill="#ff8ac0"/>`)}
<div class="mhead"><b>0540 · Signal 10</b><span>She's up already. Her jacket's still here.</span></div>
<div class="note"><p>Early watch. Didn't wake you.</p><p>You talk in your sleep. It was about soup.</p><p>Mess at noon, if you want to defend yourself.</p><em>M.</em></div>
<div class="mcard">${chip('maren', { game: 'cyber', s: 62, mood: 'soft', lit: true })}<div><b>Maren</b>${lights(4, 'seq')}<span>On the bridge until noon, then the mess. <em>Sunny</em></span></div></div>
<div class="gossip">${chip('dagny', { game: 'cyber', s: 34, mood: 'sunny' })}<p>“Soup?” says Dagny, on the open channel.</p></div><button class="cgo">Start the day</button></div>`

  S['farm-week'] = () => { const d = [['Thu', 11, 'rain', chip('sunniva', { s: 42 }), 'Supper'], ['Fri', 12, 'sun', chip('odile', { s: 42, lit: true }), 'Her turn to choose'], ['Sat', 13, 'sun', '', 'Market day'], ['Sun', 14, 'cloud', chip('hanne', { s: 42, faint: true }), 'Her day off. The coast?'], ['Mon', 15, '', '', 'Council. Bring snacks'], ['Tue', 16, '', chip('petra', { s: 42, faint: true }) + '<i class="candle"></i>', 'Petra’s birthday'], ['Wed', 17, '', '', '']]
    const wx = { rain: '<svg viewBox="0 0 24 24"><path d="M6 13a4 4 0 0 1 1-8a6 6 0 0 1 11 2a3 3 0 0 1 0 6z" fill="#8aa0ab"/><path d="M8 16l-2 4M13 16l-2 4M18 16l-2 4" stroke="#5e8aa8" stroke-width="2"/></svg>', sun: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="5" fill="#e6a02e"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" stroke="#e6a02e" stroke-width="2"/></svg>', cloud: '<svg viewBox="0 0 24 24"><path d="M6 17a4 4 0 0 1 1-8a6 6 0 0 1 11 2a3 3 0 0 1 0 6z" fill="#a7b3b5"/></svg>' }
    return `<div class="scr farm week">${svg(`<rect width="844" height="390" fill="#d9c49a"/>${Array.from({ length: 15 }, (_, i) => `<rect x="${i * 60}" width="29" height="390" fill="#cdb585" opacity=".55"/>`).join('')}<rect y="352" width="844" height="38" fill="#7a5238"/><rect y="346" width="844" height="8" fill="#9b6d4a"/>`)}<div class="wh"><b>Spring, week two</b><span>The Glasshouse Parade is nine days off</span></div>
<div class="notes">${d.map(([n, k, w, f, t], i) => `<button class="pin ${i ? '' : 'now'}" style="--r:${[-1.4, 0.9, -0.6, 1.5, -1, 0.7, -0.4][i]}deg"><span class="dn">${n}<b>${k}</b>${wx[w] ?? ''}</span><span class="df">${f}</span><span class="dt">${t}</span></button>`).join('')}</div>
<div class="tray"><span>Drag a face onto a day</span>${chip('lotte', { s: 44, label: true })}${chip('runa', { s: 44, label: true })}${chip('maren', { s: 44, label: true })}${chip('signe', { s: 44, label: true })}</div><button class="turn">Turn the day</button><i class="veil"></i></div>` }

  S['quest-wheel'] = () => {
    const cx = 220; const cy = 205; const pt = (r, a) => [cx + r * Math.sin((a * Math.PI) / 180), cy - r * Math.cos((a * Math.PI) / 180)].map((v) => v.toFixed(1)).join(' ')
    const seg = (i) => { const a = i * 12 - 5.6; const b = a + 11.2; const rest = i % 6 === 5; return `<path d="M${pt(112, a)}L${pt(164, a)}A164 164 0 0 1 ${pt(164, b)}L${pt(112, b)}A112 112 0 0 0 ${pt(112, a)}Z" fill="${rest ? '#8a2a42' : i % 12 < 6 ? '#5a1a2c' : '#4c1525'}" stroke="#e7c27a" stroke-opacity=".35"/><text x="${pt(149, i * 12).split(' ')[0]}" y="${pt(149, i * 12).split(' ')[1]}" transform="rotate(${i * 12} ${pt(149, i * 12)})" text-anchor="middle" dominant-baseline="middle" font-size="12" fill="#f4dba6">${i + 1}</text>` }
    const at = (i, h) => { const [x, y] = pt(127, i * 12).split(' '); return `<g transform="translate(${x} ${y}) rotate(${i * 12})">${h}</g>` }
    const crown = '<path d="M-8 5V-4L-4 0L0 -7L4 0L8 -4V5Z" fill="#ffd98a"/>'; const heart = (c) => `<circle r="7.5" fill="${c}" stroke="#ffe3a3" stroke-width="1.6"/>`
    return `<div class="scr quest qw">${svg(`${wood('#2b0f16', '#4a1c26')}${glow(220, 205, 330, '#ffb45a', 0.3)}`)}
<svg class="wheel" viewBox="0 0 844 390"><circle cx="${cx}" cy="${cy}" r="172" fill="#37101c" stroke="#e7c27a" stroke-width="5"/><g class="spin" style="transform-origin:${cx}px ${cy}px" data-day="13">${Array.from({ length: 30 }, (_, i) => seg(i)).join('')}${at(14, crown)}${at(4, crown)}${at(16, heart(W.dagny.hair))}${at(13, heart(W.bryn.hair))}${at(23, heart(W.signe.hair))}</g><circle cx="${cx}" cy="${cy}" r="108" fill="#641a30" stroke="#e7c27a" stroke-width="3"/><path d="M${cx - 11} 20h22l-11 22z" fill="#ffe3a3" stroke="#37101c" stroke-width="2"/></svg>
<div class="hub"><small>Greenwake · <b>Highsun</b> · Goldfall · Deepfrost</small><strong data-d>14</strong><span>Second day of week three</span></div>
<div class="qday"><h4 data-h>Highsun 14</h4><p data-p>The night before the Tourney of Five. Everyone's sharpening something.</p><div class="qrow">${chip('bryn', { game: 'quest', s: 48, mood: 'fired', lit: true })}<span><b>Tonight, Bryn</b>The tavern with the moved tables</span></div><div class="qrow faint">${chip('dagny', { game: 'quest', s: 48, faint: true })}<span><b>In three days, probably Dagny</b>She's nearly ready to tell you</span></div><div class="qrow"><i class="cr"></i><span><b>Tomorrow, the Tourney of Five</b>Runa entered without reading the rules</span></div></div><button class="turn">Turn the wheel</button></div>` }

  S['cyber-watch'] = () => {
    const days = ['9', '10', '11', '12', '13', '14', '15']; const f = (id, o = {}) => chip(id, { game: 'cyber', s: 28, ...o })
    const duty = [['runa', 'odile'], ['maren', 'dagny'], ['runa', 'petra'], ['bryn', 'dagny'], ['odile', 'petra'], ['maren', 'signe'], ['runa', 'lotte']]; const free = [['maren', 'bryn'], ['runa', 'lotte'], ['maren', 'signe'], ['lotte', 'odile'], ['maren', 'bryn'], ['runa', 'petra'], ['dagny', 'bryn']]
    const night = { 0: '', 1: f('maren', { lit: true, s: 32 }), 2: f('bryn', { s: 32 }), 5: f('odile', { s: 32, faint: true }) }
    return `<div class="scr cyber cw">${svg(`<rect width="844" height="390" fill="#0a111d"/>${stars(60, 5)}<rect x="40" y="58" width="764" height="260" fill="#101b2b" stroke="#2b415a"/>`)}
<div class="cwh"><b>Watch bill</b><span>Signal, week two</span><em>Port: Tidewell, the 12th and 13th</em></div>
<div class="grid"><span></span>${days.map((d, i) => `<span class="gd ${i ? '' : 'now'} ${i === 3 || i === 4 ? 'port' : ''}">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i]} <b>${d}</b></span>`).join('')}
<span class="gr">Duty<small>0600</small></span>${duty.map((r, i) => `<span class="gc d ${i === 1 ? 'swap' : ''}">${r.map((x) => f(x)).join('')}</span>`).join('')}
<span class="gr">Free<small>1400</small></span>${free.map((r, i) => `<span class="gc f ${i === 1 ? 'swap' : ''}">${r.map((x) => f(x)).join('')}</span>`).join('')}
<span class="gr">Night<small>2200</small></span>${days.map((_, i) => `<span class="gc n ${i === 3 || i === 4 ? 'port' : ''}">${night[i] ?? ''}${i === 3 ? '<u>Night market</u>' : ''}${i === 4 ? '<u>Shore leave</u>' : ''}</span>`).join('')}</div>
<div class="cwf"><p><b>One swap today.</b> Trade Maren's Tuesday duty with Runa, and she's free all day. What she does with it is up to her.</p><button class="cgo">Make the swap</button><button class="turn">Change the watch</button></div><i class="run"></i></div>` }

  S.tier = () => `<div class="scr quest tier">${svg(`<defs><radialGradient id="glow" cx=".5" cy=".42"><stop offset="0" stop-color="#ffe9b8"/><stop offset=".35" stop-color="#d88a4a"/><stop offset="1" stop-color="#3a0f1d"/></radialGradient></defs><rect width="844" height="390" fill="url(#glow)"/><g class="rays" style="transform-origin:300px 170px">${Array.from({ length: 18 }, (_, i) => `<path d="M300 170L${300 + 700 * Math.cos(i * 0.349)} ${170 + 700 * Math.sin(i * 0.349)}L${300 + 700 * Math.cos(i * 0.349 + 0.12)} ${170 + 700 * Math.sin(i * 0.349 + 0.12)}Z" fill="#fff3cf" opacity=".16"/>`).join('')}</g><defs>${grad("tshade", [[0, "#2a0a14", 0], [0.35, "#2a0a14", 0.72], [1, "#2a0a14", 0.86]], false)}</defs><rect x="380" width="464" height="390" fill="url(#tshade)"/>`)}
<div class="tframe"><div class="tart">${bust('dagny', { game: 'quest', mood: 'soft', lit: true })}</div><svg class="orn" viewBox="0 0 240 340"><rect x="6" y="6" width="228" height="328" rx="10" fill="none" stroke="#ffe3a3" stroke-width="5"/><rect x="14" y="14" width="212" height="312" rx="6" fill="none" stroke="#a5324a" stroke-width="2"/>${[[6, 6], [234, 6], [6, 334], [234, 334]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="#a5324a" stroke="#ffe3a3" stroke-width="3"/>`).join('')}</svg><div class="marks"><i class="on"></i><i class="on new"></i><i></i><i></i></div></div>
<div class="ttext"><small>Dagny</small><h3>Trusted</h3><p>“Next time we're in trouble, don't shout. Look at me. I'll already be moving.”</p><dl><dt>In battle</dt><dd>When her turn passes, she hands it on with a little extra</dd><dt>With you</dt><dd>You'll know what's behind her moods, not just what they are</dd></dl><button class="qgo2">Go on</button></div></div>`

  S.supper = () => { const seat = [['bryn', 262, 118, 'fired'], ['runa', 392, 92, 'restless'], ['petra', 522, 92, 'calm'], ['sunniva', 652, 118, 'sunny']]
    return `<div class="scr quest supper">${svg(`${wood('#2c1512', '#553022')}${glow(456, 170, 380, '#ffb45a')}<ellipse cx="456" cy="268" rx="300" ry="84" fill="#6b4028"/><ellipse cx="456" cy="258" rx="300" ry="84" fill="#8d5836"/><ellipse cx="456" cy="256" rx="276" ry="72" fill="none" stroke="#6b4028" stroke-width="2"/>${[[330, 244, '#c96f4a'], [410, 226, '#e9d3a4'], [500, 228, '#7b8a4a'], [586, 248, '#d9a24a'], [456, 276, '#a5324a']].map(([x, y, c]) => `<ellipse cx="${x}" cy="${y}" rx="34" ry="13" fill="#e9dcc0"/><ellipse cx="${x}" cy="${y - 3}" rx="22" ry="8" fill="${c}"/>`).join('')}${[[372, 262], [540, 268]].map(([x, y]) => `<rect x="${x - 3}" y="${y - 26}" width="6" height="26" fill="#f4e6c4"/><path d="M${x} ${y - 40}q6 8 0 14q-6-6 0-14" fill="#ffd98a"/>`).join('')}`)}
<div class="sh">Who sits by whom?</div>${seat.map(([id, x, y, m], i) => `<button class="seatb" data-seat="${i}" data-id="${id}" data-mood="${m}" style="left:${x}px;top:${y}px">${chip(id, { game: 'quest', s: 78, mood: m, label: true })}</button>`).join('')}
<div class="threads"><span style="left:366px;top:219px" data-th="0"></span><span style="left:496px;top:199px" data-th="1"></span><span style="left:626px;top:219px" data-th="2"></span></div>
<div class="yourseat">Your place</div><div class="scard"><b>One light each</b>${lights(1)}${lights(1)}${lights(1)}${lights(1)}<span>And whatever happens at the table</span></div><button class="qgo">Sit down</button></div>` }

  S.book = () => { const row = [['signe', 'Signe', 'Free tonight. Winning at cards', 1], ['maren', 'Maren', 'Free tonight. On the harbour wall', 1], ['lotte', 'Lotte', 'Free tonight, she says, twice', 1], ['', 'A bellringer', 'They say she sleeps up there', 0], ['hanne', 'Hanne', 'Free after the bread', 1], ['', 'A duellist', 'Has fallen in the canal twice', 0]]
    return `<div class="scr quest book">${svg(`${wood('#33191a', '#5a2f28')}<rect x="0" y="118" width="844" height="236" fill="#1f0d10" opacity=".55"/><rect y="350" width="844" height="12" fill="#e7c27a" opacity=".5"/>`)}
<div class="ask">${['Who’s free tonight?', 'Who’s nearby?', 'Who asked after me?', 'Who haven’t I seen lately?', 'Surprise me'].map((q, i) => `<button class="${i ? '' : 'on'}">${q}</button>`).join('')}</div>
<div class="find"><span>Or say a name</span></div><div class="wall">${row.map(([id, n, r, met], i) => `<button class="port ${met ? '' : 'sil'} ${i === 1 ? 'mid' : ''}">${met ? bust(id, { game: 'quest', mood: ['sunny', 'soft', 'fired', '', 'worn'][i], lit: i === 1 }) : bust(i === 3 ? 'petra' : 'runa', { game: 'quest' })}<b>${n}</b><span>${r}</span></button>`).join('')}</div>
<div class="count">12 of the 74 you've met · 126 still to meet</div></div>` }

  S['her-page'] = () => `<div class="scr cyber page">${svg(`<defs>${grad('pg', [[0, '#132238'], [1, '#0a111d']], false)}</defs><rect width="844" height="390" fill="url(#pg)"/><path d="M0 0H360L300 390H0Z" fill="#17304a"/><path d="M360 0L300 390" stroke="#7df6ff" stroke-width="2" opacity=".7"/>${glow(180, 150, 210, '#7df6ff', 0.28)}`)}
<div class="pfull">${bust('bryn', { game: 'cyber', mood: 'fired', lit: true })}</div><div class="pname"><h3>Bryn</h3><span>Dating · Striker</span></div><span class="stand">Stand-in story</span>
<div class="tabs">${['Her', 'Road', 'Dates', 'Journal', 'Battle', 'Wardrobe', 'Ties'].map((t, i) => `<button class="${i ? '' : 'on'}">${t}</button>`).join('')}</div>
<div class="p1"><small>Today</small><b>Fired up</b><p>Lost a bet to Dagny. Wants it back before anyone hears.</p></div>
<div class="p2"><small>Morale</small>${lights(3, 'big')}<p>Three perks lit. The finisher's resting.</p></div>
<div class="p3"><small>Next with her</small><b>What she left at the dock</b><div class="beads"><i class="on"></i><i class="on"></i><i class="on"></i><i></i></div><p>One more date, then this.</p></div>
<div class="p4"><small>When you can see her</small><div class="wk">${['T', 'F', 'S', 'S', 'M', 'T', 'W'].map((d, i) => `<i class="${[0, 2, 3, 5].includes(i) ? 'fr' : ''} ${i === 2 ? 'bk' : ''}">${d}</i>`).join('')}</div><p>Saturday's booked. Hoops, and a rematch.</p></div>
<div class="pact"><button>Find her</button><button class="alt">Message</button><button class="alt">Plan a day</button></div></div>`

  S['first-morning'] = () => `<div class="scr farm first">${svg(city({ sky: [[0, '#b9c9cc'], [0.55, '#f3dcb4'], [1, '#f7c98a']], far: '#a5b0a8', ground: '#ab9c84' }))}
<div class="ribbon">Your first morning <em>Spring 1</em></div>
<div class="paper today one"><h4>Morning, Mayor</h4><button class="thr"><i class="dot way"></i><span><b>Hanne</b> saved you the end of the loaf</span></button><p class="news">The rest of the city is still asleep.</p></div>
<button class="her1">${chip('hanne', { s: 66, mood: 'sunny', label: true })}<i class="ring1"></i></button><div class="tag" style="left:262px;top:282px">Bakery</div>
<div class="paper hers"><div class="hart">${bust('hanne', { mood: 'sunny', crop: '40 0 220 250' })}</div><div><h4>Hanne</h4><small>You've met</small><p>She bakes. She worries. Last night, she bloomed.</p><div class="bd"><i class="on"></i><i></i></div><p class="nx">One more time together, then: <b>The spare key</b></p></div></div>
<button class="ticket big"><small>Tonight</small><b data-t>Nobody yet</b><span class="slot"></span></button><p class="ask1" data-a></p></div>`

  // Cyberpunk before the ship arrives: you're a voice on her channel (LF29).
  S['cyber-call'] = () => `<div class="scr cyber call">${svg(`<defs>${grad('cw', [[0, '#2b2038'], [1, '#5a3b3a']])}${grad('cs', [[0, '#060a12'], [1, '#0c1524']])}</defs><path d="M0 0H560L470 390H0Z" fill="url(#cw)"/><rect x="60" y="40" width="190" height="150" rx="4" fill="#16203a"/>${Array.from({ length: 9 }, (_, i) => `<rect x="${66 + i * 20}" y="${120 - ((i * 37) % 44)}" width="17" height="${70 + ((i * 37) % 44)}" fill="#0c1428"/><rect x="${71 + i * 20}" y="${134 - ((i * 37) % 44)}" width="4" height="5" fill="${['#ff4fa3', '#7df6ff', '#ffcf9a'][i % 3]}"/>`).join('')}${Array.from({ length: 20 }, (_, i) => `<path d="M${68 + (i * 41) % 178} ${46 + (i * 29) % 130}l-4 13" stroke="#9fc4e0" stroke-opacity=".5"/>`).join('')}<rect x="60" y="40" width="190" height="150" rx="4" fill="none" stroke="#1a1424" stroke-width="7"/>${glow(400, 60, 190, '#ffb06a', 0.55)}<rect y="330" width="560" height="60" fill="#231820"/><path d="M560 0H844V390H470Z" fill="url(#cs)"/>${stars(70, 19).replace(/cx="([\d.]+)"/g, (_, x) => `cx="${(575 + (+x % 265)).toFixed(0)}"`)}<path d="M560 0L470 390" stroke="#7df6ff" stroke-width="2" opacity=".8"/>`)}
<svg class="wave" viewBox="0 0 740 40"><path d="${Array.from({ length: 75 }, (_, i) => `${i ? 'L' : 'M'}${i * 10} ${20 + (i % 2 ? 1 : -1) * (3 + 13 * Math.abs(Math.sin(i * 0.41)) * Math.abs(Math.cos(i * 0.13)))}`).join('')}" fill="none" stroke="#7df6ff" stroke-width="2"/></svg>
<div class="cfig">${bust('runa', { game: 'farm', mood: 'elsewhere' })}</div>
<div class="chead"><b>Night watch</b><span>A frequency nobody uses. Nearly nobody</span></div>
<div class="you"><small>Homestretch, a long way out</small><div class="dark">${['Quarters', 'Mess', 'Gym', 'Engine', 'Hangar', 'Bridge', 'Workshop', 'Garden'].map((n) => `<i class="${n === 'Bridge' ? 'on' : ''}" data-r="${n}">${n}</i>`).join('')}</div><p data-y>You, and the lamp on the bridge.</p></div>
<div class="csay" data-c>“You again.” She doesn't sound sorry. “Whoever you are. I've made too much soup, and nobody here I'd trust with it.”</div>
<div class="cways"><button data-cw="eat">Eat with her</button><button data-cw="ask">Ask what she can see</button><button data-cw="name">Tell her you're a long way off</button></div><button class="again">Try another</button></div>`

  // ---------------------------------------------------------------- what the screens do when you touch them
  const TH = { 'bryn runa': 'old rivals', 'petra runa': 'never spoken', 'petra sunniva': 'sisters-in-crime', 'bryn petra': 'a feud about a hat', 'runa sunniva': 'getting on far too well', 'bryn sunniva': 'share one spoon, always' }
  const ACT = {
    talk(el, box) {
      const set = (t) => { el.dataset.tier = t; TELL[t].forEach((s, i) => { el.querySelector(`[data-t="${i}"]`).textContent = s }) }
      const seg = document.createElement('div'); seg.className = 'seg'
      seg.innerHTML = '<span>You are</span>' + [['met', 'Met'], ['friend', 'Friend'], ['trusted', 'Trusted'], ['dating', 'Dating'], ['love', 'True Love']].map(([k, n]) => `<button data-k="${k}">${n}</button>`).join('')
      box.before(seg); const on = (k) => { set(k); seg.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.k === k)) }
      seg.addEventListener('click', (e) => e.target.dataset.k && on(e.target.dataset.k)); on('friend')
      const start = el.querySelector('.say').innerHTML
      el.addEventListener('click', (e) => {
        const b = e.target.closest('[data-way]')
        if (b) { const [mood, a, c, hit] = SAY[b.dataset.way]; el.querySelector('.figure').innerHTML = bust('hanne', { mood, lit: hit }); el.querySelector('.say').innerHTML = `<p>${a}</p><p class="${hit ? 'hit' : ''}">${c}</p>`; el.classList.add('done'); el.classList.toggle('landed', hit); el.querySelector('.lights').outerHTML = lights(hit ? 3 : 2, 'wick' + (hit ? ' pop' : '')) }
        if (e.target.closest('.again')) { el.querySelector('.figure').innerHTML = bust('hanne', { mood: 'worn' }); el.querySelector('.say').innerHTML = start; el.classList.remove('done', 'landed'); el.querySelector('.lights').outerHTML = lights(2, 'wick') }
      })
    },
    'first-morning'(el) {
      const says = ['', '“There\'s soup tonight at the House Café,” she says, to the loaf. “If you\'re not busy being Mayor.”', 'She writes it on her hand. She\'s bringing someone you haven\'t met.']; let k = 0
      const put = () => { el.dataset.k = k; el.querySelector('[data-a]').textContent = says[Math.min(k, 2)]; el.querySelector('[data-t]').textContent = k === 2 ? 'Supper' : 'Nobody yet'; el.querySelector('.slot').innerHTML = k === 2 ? chip('hanne', { s: 44, mood: 'sunny', lit: true }) : '' }
      put(); el.addEventListener('click', () => { k = (k + 1) % 3; put() })
    },
    'cyber-call'(el) {
      const T = { eat: ['sunny', '“Good. Eat, then.” You carry a tin down to the mess and find the switch. She talks with her mouth full, and doesn\'t apologise.', 'The mess seats forty. Tonight, one.', 'Mess'], ask: ['soft', '“Rain. Two lamps. A patrol that thinks I can\'t count.” She turns the set so the window can hear you too.', 'You, and the lamp, and her rain.', ''], name: ['laughing', '“Everyone\'s a long way off,” she says. “You\'re the only one who calls.”', 'You, and the lamp on the bridge.', ''] }
      const first = el.querySelector('[data-c]').innerHTML; const y = el.querySelector('[data-y]'); const y0 = y.textContent
      const fig = (m, lit) => { el.querySelector('.cfig').innerHTML = bust('runa', { game: 'farm', mood: m, lit }) }
      const dark = () => el.querySelectorAll('[data-r]').forEach((x) => x.classList.toggle('on', x.dataset.r === 'Bridge'))
      el.addEventListener('click', (e) => {
        const b = e.target.closest('[data-cw]')
        if (b) { const [m, line, mine, room] = T[b.dataset.cw]; fig(m === 'laughing' ? 'sunny' : m, b.dataset.cw === 'eat'); el.querySelector('[data-c]').innerHTML = line; y.textContent = mine; dark(); if (room) el.querySelector(`[data-r="${room}"]`).classList.add('on', 'new'); el.classList.add('done') }
        if (e.target.closest('.again')) { fig('elsewhere'); el.querySelector('[data-c]').innerHTML = first; y.textContent = y0; dark(); el.classList.remove('done') }
      })
    },
    evening(el) { el.addEventListener('click', (e) => { const b = e.target.closest('[data-set]'); if (b) { el.dataset.pick = ''; void el.offsetWidth; el.dataset.pick = b.dataset.set } }) },
    contest(el) {
      let eff = 1; let n = 0; let you = 0; const q = (s) => el.querySelector(s)
      el.addEventListener('click', (e) => {
        const b = e.target.closest('[data-eff]'); if (b) { eff = +b.dataset.eff; el.querySelectorAll('[data-eff]').forEach((x) => x.classList.toggle('on', x === b)) }
        if (e.target.closest('.throw')) {
          if (n >= 2) { n = 0; you = 0; q('#axes').innerHTML = '' }
          const r = [74, 34, 12][eff] + Math.random() * 14; const a = Math.random() * 6.28; n++; if (eff) you++
          q('#axes').innerHTML += `<g class="axe" transform="translate(${(r * Math.cos(a)).toFixed(0)} ${(r * Math.sin(a)).toFixed(0)}) rotate(${(a * 40).toFixed(0)})"><g><rect x="-3" y="-4" width="6" height="50" rx="3" fill="#3b2114"/><path d="M-18 -14Q0 -4 18 -14L15 8Q0 2 -15 8Z" fill="#c9d1d8" stroke="#5d6770"/></g></g>`
          q('[data-s="you"]').textContent = you
          q('[data-line]').textContent = eff === 0 ? '“You missed on purpose. Don’t you dare miss on purpose.”' : eff === 1 ? '“Oh. Oh, you can actually do this. Move, it’s my turn.”' : '“Fine. That was very good. I’m not going to say it twice.”'
        }
      })
    },
    quiet(el) {
      const lines = ['She\'s looking at something. You could ask.', 'You don\'t.', '“That one\'s home,” she says, after a while. “The dull one.”', 'Her shoulder finds yours. Nobody mentions it.']; let t; let k = 0
      const go = (on) => { clearInterval(t); el.classList.toggle('held', on); if (on) t = setInterval(() => { k = Math.min(3, k + 1); el.querySelector('[data-q]').textContent = lines[k]; el.dataset.k = k }, 1300); else setTimeout(() => { if (!el.classList.contains('held')) { k = 0; el.dataset.k = 0; el.querySelector('[data-q]').textContent = lines[0] } }, 2600) }
      const h = el.querySelector('.hold'); h.addEventListener('pointerdown', () => go(true)); for (const v of ['pointerup', 'pointerleave', 'pointercancel']) h.addEventListener(v, () => el.classList.contains('held') && go(false))
      h.addEventListener('keydown', (e) => e.key === ' ' && !e.repeat && go(true)); h.addEventListener('keyup', (e) => e.key === ' ' && go(false))
    },
    'her-move'(el) {
      const m = el.querySelector('[data-m]'); const first = m.innerHTML
      el.addEventListener('click', (e) => { const b = e.target.closest('[data-ans]'); if (b) { el.classList.add(b.dataset.ans); m.innerHTML = b.dataset.ans === 'yes' ? 'The door closes. The light under it stays on a while.' : '“Then walk slowly,” she says, “so I can wave.” She does, too, from the window, with a saucepan.' } if (e.target.closest('.again')) { el.classList.remove('yes', 'no'); m.innerHTML = first } })
    },
    'farm-week'(el) { let i = 0; el.addEventListener('click', (e) => { if (!e.target.closest('.turn')) return; el.classList.remove('turning'); void el.offsetWidth; el.classList.add('turning'); setTimeout(() => { const p = el.querySelectorAll('.pin'); i = (i + 1) % 7; p.forEach((x, j) => { x.classList.toggle('now', j === i); x.classList.toggle('past', j < i) }) }, 620) }) },
    'quest-wheel'(el) {
      let d = 13; const q = (x) => el.querySelector(x); const rows = el.querySelectorAll('.qrow'); const N = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Rest']; const WK = ['one', 'two', 'three', 'four', 'five']
      const inDays = (n) => (n === 0 ? 'Tonight' : n === 1 ? 'Tomorrow' : `In ${['', '', 'two', 'three'][n]} days`)
      const put = () => {
        const k = d % 30; q('.spin').style.transform = `rotate(${-d * 12}deg)`; q('[data-d]').textContent = k + 1; q('[data-h]').textContent = `Highsun ${k + 1}`; q('.hub span').textContent = `${N[k % 6]} day of week ${WK[Math.floor(k / 6)]}`
        q('[data-p]').textContent = k === 13 ? "The night before the Tourney of Five. Everyone's sharpening something." : k === 14 ? 'The Tourney of Five. Runa has read the rules now. She looks pleased.' : 'An ordinary day, which is to say somebody has a plan.'
        rows[0].style.display = k === 13 ? '' : 'none'; rows[1].style.display = k >= 13 && k <= 16 ? '' : 'none'; rows[2].style.display = k === 13 || k === 14 ? '' : 'none'
        if (k <= 16 && k >= 13) rows[1].querySelector('b').textContent = `${inDays(16 - k)}, probably Dagny`; rows[2].querySelector('b').textContent = `${k === 14 ? 'Today' : 'Tomorrow'}, the Tourney of Five`
      }
      put(); el.addEventListener('click', (e) => { if (e.target.closest('.turn')) { d++; put() } })
    },
    'cyber-watch'(el) { el.addEventListener('click', (e) => { if (e.target.closest('.turn')) { el.classList.remove('running'); void el.offsetWidth; el.classList.add('running') } if (e.target.closest('.cgo')) { const [a, b] = el.querySelectorAll('.swap'); if (a && b) { const x = a.children[0]; const y = b.children[0]; a.prepend(y); b.prepend(x); el.classList.toggle('swapped') } } }) },
    supper(el) {
      let pick = null; const ids = () => [...el.querySelectorAll('.seatb')].map((s) => s.dataset.id)
      const draw = () => { const o = ids(); el.querySelectorAll('[data-th]').forEach((t, i) => { t.textContent = TH[[o[i], o[i + 1]].sort().join(' ')] ?? '' }) }; draw()
      el.addEventListener('click', (e) => { const s = e.target.closest('.seatb'); if (!s) return; if (!pick) { pick = s; s.classList.add('up'); return } if (pick !== s) { for (const k of ['id', 'mood']) [pick.dataset[k], s.dataset[k]] = [s.dataset[k], pick.dataset[k]]; for (const x of [pick, s]) x.innerHTML = chip(x.dataset.id, { game: 'quest', s: 78, mood: x.dataset.mood, label: true }); draw() } pick.classList.remove('up'); pick = null })
    },
    tier(el) { el.addEventListener('click', () => { el.classList.remove('play'); void el.offsetWidth; el.classList.add('play') }); el.classList.add('play') },
  }

  function mount() {
    for (const box of document.querySelectorAll('[data-screen]')) {
      const k = box.dataset.screen; if (!S[k]) { box.textContent = `No screen called ${k}`; continue }
      box.innerHTML = `<div class="fit">${S[k]()}</div>`; const el = box.querySelector('.scr'); ACT[k]?.(el, box)
      const fit = () => { const z = Math.min(1, box.clientWidth / 844); box.style.height = 390 * z + 'px'; box.firstChild.style.transform = `scale(${z})` }
      fit(); addEventListener('resize', fit)
    }
  }
  window.LIFE_SCREENS = Object.keys(S)
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount()
})()
