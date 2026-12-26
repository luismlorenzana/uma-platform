// Dev only: SVGs side by side as a PNG. draw.ts out.png <what> [game]
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { readdirSync } from 'node:fs'
import { MOODS, LOOKS, type Game } from '../src/ids.js'
import { standIn } from '../src/index.js'
import { personOf } from '../src/person.js'
import { dress } from '../src/sprites/wardrobe.js'
import { EXTERIORS, INTERIORS, place } from '../src/draw/place.js'
import { crest, GLYPH_NAMES, icon } from '../src/draw/icon.js'
import { fx, FX_KINDS } from '../src/draw/fx.js'
import { map } from '../src/draw/map.js'
import { splash } from '../src/draw/splash.js'
import { expression, portrait } from '../src/draw/portrait.js'
const root = new URL('../../../node_modules/.pnpm/', import.meta.url), dir = readdirSync(root).find((d) => d.startsWith('sharp@0.35'))!, sharp = createRequire(import.meta.url)(fileURLToPath(new URL(`${dir}/node_modules/sharp`, root)))
const [, , out, what, game = 'farm', scale = '1', extra = ''] = process.argv as [string, string, string, Game, string, string]
const sitter = (id: string, look: (typeof LOOKS)[number], mood: (typeof MOODS)[number], g: Game = game) => { const d = dress(g, look); return { game: g, person: personOf(id), outfit: d.outfit, mood, traits: d.wings ? { wings: d.wings } : {} } }
let pics: string[] = [], cols = 4
if (what === 'games') { cols = 3; pics = (['farm', 'quest', 'cyberpunk'] as Game[]).map((g) => portrait(sitter('someone-3', 'spring', 'happy', g), '')) }
if (what === 'looks') { cols = 6; pics = LOOKS.map((l, i) => portrait(sitter(`someone-${i}`, l, MOODS[i]!), '')) }
if (what === 'moods') { cols = 8; pics = MOODS.map((m) => expression(sitter('someone-3', 'spring', m), '')) }
if (what === 'inside' || what === 'outside') { cols = 5; const h = (extra || 'day') as 'day'; pics = (what === 'inside' ? INTERIORS : EXTERIORS).map((kind, i) => place({ game, id: `p-${i}`, kind, hour: h }, '')) }
if (what === 'hours') { cols = 5; pics = (['farm', 'quest', 'cyberpunk'] as Game[]).flatMap((g) => (['morning', 'day', 'dusk', 'night', 'hollow'] as const).map((hour) => place({ game: g, id: 'plaza', hour, weather: hour === 'night' ? 'rain' : hour === 'morning' ? 'petals' : 'clear' }, ''))) }
if (what === 'maps') { cols = 3; pics = [['farm', 'willow-city'], ['farm', 'hollow'], ['farm', 'lantern-house'], ['quest', 'river'], ['quest', 'world'], ['quest', 'dungeon'], ['cyberpunk', 'arclight-system'], ['cyberpunk', 'deck'], ['cyberpunk', 'city']].map(([g, id]) => map(g as Game, id!, '')) }
if (what === 'icons') { cols = 24; pics = GLYPH_NAMES.map((g) => icon(game, g, '')) }
if (what === 'crests') { cols = 12; pics = (['farm', 'quest', 'cyberpunk'] as Game[]).flatMap((g) => Array.from({ length: 12 }, (_, i) => crest(g, `team-${i}`, ''))) }
if (what === 'fx') { cols = 1; pics = FX_KINDS.map((f) => fx(game, f, '')) }
if (what === 'splash') { cols = 4; pics = ['date-1', 'date-2/night', 'date-3/morning', 'date-4', 'true-love', 'met', 'festival', 'strike', 'season-4', 'confession', 'ending', 'lost'].map((m, i) => splash({ game, subject: `someone-${i}`, name: m }, '')) }
if (what === 'foes') { cols = 10; pics = (['farm', 'quest', 'cyberpunk'] as Game[]).flatMap((g) => ['arclight.outer.queen', 'arclight.inner.herald-1', 'nacre.outer.lieutenant-2', 'nacre.inner.queen', 'cindervale.outer.herald-2', 'cindervale.inner.lieutenant-1', 'far-meridian.outer.queen', 'far-meridian.inner.herald-3', 'virelai.inner.queen', g === 'farm' ? 'hollowborn-umbrella' : g === 'quest' ? 'wild-wolf' : 'mute-walker'].map((subject, i) => decodeURIComponent(standIn({ game: g, kind: 'portrait', subject, mood: MOODS[i]!, mark: i === 0 }).url.slice(19)))) }
const k = Number(scale), tiles = await Promise.all(pics.map(async (p) => sharp(Buffer.from(p)).resize({ width: Math.round(Number(/width=["'](\d+)/.exec(p)![1]) * k) }).png().toBuffer({ resolveWithObject: true }))), w = tiles[0].info.width, h = tiles[0].info.height, rows = Math.ceil(tiles.length / cols)
await sharp({ create: { width: cols * (w + 6), height: rows * (h + 6), channels: 4, background: '#3a3a44' } }).composite(tiles.map((t: { data: Buffer }, i: number) => ({ input: t.data, left: (i % cols) * (w + 6), top: Math.floor(i / cols) * (h + 6) }))).png().toFile(out)
console.log(pics.map((p) => p.length).join(' '))
