// Sprite frames as a picture's address: a palette PNG written here, so it needs no canvas and is the same everywhere. The
// compression is small on purpose: runs and repeated rows are nearly all there is in scaled-up pixel art.
import type { BuiltSet, SetFrame } from '../sprites/set.js'
import { TEXEL } from '../sprites/set.js'

const CRC = /* @__PURE__ */ (() => { const t = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[i] = c >>> 0 } return t })()
const LENGTHS = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LENGTH_BITS = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0]
const DISTANCES = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577]

/** Deflate with the fixed codes and the last place each three bytes were seen. */
function deflate(data: Uint8Array): Uint8Array {
  let out = new Uint8Array(4096), size = 0, held = 0, bits = 0
  const byte = (b: number): void => { if (size === out.length) { const next = new Uint8Array(size * 2); next.set(out); out = next } out[size++] = b }
  const put = (value: number, count: number): void => { held |= value << bits; bits += count; while (bits >= 8) { byte(held & 255); held >>>= 8; bits -= 8 } }
  const code = (value: number, count: number): void => { let r = 0; for (let i = 0; i < count; i++) r = r << 1 | value >> i & 1; put(r, count) }
  const literal = (v: number): void => { if (v < 144) code(48 + v, 8); else if (v < 256) code(400 + v - 144, 9); else if (v < 280) code(v - 256, 7); else code(192 + v - 280, 8) }
  put(1, 1); put(1, 2)
  const seen = new Int32Array(1 << 14).fill(-1), n = data.length
  for (let i = 0; i < n;) {
    let length = 0, back = 0
    if (i + 3 <= n) {
      const h = (data[i]! * 251 ^ data[i + 1]! * 8191 ^ data[i + 2]! * 131071) & 16383, j = seen[h]!; seen[h] = i
      if (j >= 0 && i - j <= 32768) { let l = 0; while (l < 258 && i + l < n && data[j + l] === data[i + l]) l++; if (l >= 4) { length = l; back = i - j } }
    }
    if (!length) { literal(data[i++]!); continue }
    let a = LENGTHS.length - 1; while (LENGTHS[a]! > length) a--
    literal(257 + a); put(length - LENGTHS[a]!, LENGTH_BITS[a]!)
    let d = DISTANCES.length - 1; while (DISTANCES[d]! > back) d--
    code(d, 5); put(back - DISTANCES[d]!, d < 2 ? 0 : (d >> 1) - 1)
    i += length
  }
  literal(256); if (bits) put(0, 8 - bits)
  return out.subarray(0, size)
}

const text = (s: string): number[] => [...s].map((c) => c.charCodeAt(0))
const long = (v: number): number[] => [v >>> 24, v >>> 16 & 255, v >>> 8 & 255, v & 255]
/** A palette PNG; index 0 is clear. */
export function png(width: number, height: number, px: Uint8Array, colours: readonly (readonly [number, number, number])[]): Uint8Array {
  const raw = new Uint8Array((width + 1) * height); let a = 1, b = 0
  for (let y = 0; y < height; y++) raw.set(px.subarray(y * width, (y + 1) * width), y * (width + 1) + 1)
  for (let i = 0; i < raw.length;) { const end = Math.min(raw.length, i + 3800); for (; i < end; i++) { a += raw[i]!; b += a } a %= 65521; b %= 65521 }
  const parts: number[][] = [[137, 80, 78, 71, 13, 10, 26, 10]], chunks: Uint8Array[] = []
  const chunk = (name: string, body: Uint8Array): void => { const all = new Uint8Array(body.length + 12); all.set(long(body.length)); all.set(text(name), 4); all.set(body, 8); let c = 0xffffffff; for (let i = 4; i < body.length + 8; i++) c = CRC[(c ^ all[i]!) & 255]! ^ (c >>> 8); all.set(long((c ^ 0xffffffff) >>> 0), body.length + 8); chunks.push(all) }
  chunk('IHDR', Uint8Array.from([...long(width), ...long(height), 8, 3, 0, 0, 0])); chunk('PLTE', Uint8Array.from([0, 0, 0, ...colours.flat()])); chunk('tRNS', Uint8Array.from([0]))
  const z = deflate(raw), body = new Uint8Array(z.length + 6); body.set([0x78, 1]); body.set(z, 2); body.set(long((b << 16 | a) >>> 0), z.length + 2); chunk('IDAT', body); chunk('IEND', new Uint8Array(0))
  const total = parts[0]!.length + chunks.reduce((s, c) => s + c.length, 0), file = new Uint8Array(total); file.set(parts[0]!); let at = 8; for (const c of chunks) { file.set(c, at); at += c.length }
  return file
}
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
export function base64(b: Uint8Array): string { const out: string[] = []; for (let i = 0; i < b.length; i += 3) { const v = b[i]! << 16 | (b[i + 1] ?? 0) << 8 | (b[i + 2] ?? 0); out.push(B64[v >> 18]! + B64[v >> 12 & 63]! + (i + 1 < b.length ? B64[v >> 6 & 63]! : '=') + (i + 2 < b.length ? B64[v & 63]! : '=')) } return out.join('') }

/** Frames placed on one sheet. `scale` is picture pixels a drawn texel; `at` is where the frame's foot goes. */
export function sheet(width: number, height: number, set: BuiltSet, frames: readonly { frame: SetFrame; at: readonly [number, number] }[], scale: number): string {
  const px = new Uint8Array(width * height), colours: [number, number, number][] = [], index = new Map<number, number>(), { foot } = set.set
  for (const { frame: f, at } of frames) {
    const page = set.pages[f.page]!, x0 = Math.round(at[0] + (f.dx - foot.x) / TEXEL * scale), y0 = Math.round(at[1] + (f.dy - foot.y - 1) / TEXEL * scale)
    for (let v = 0; v < f.h / TEXEL; v++) for (let u = 0; u < f.w / TEXEL; u++) {
      const k = ((f.y + v * TEXEL) * page.width + f.x + u * TEXEL) * 4
      if (!page.data[k + 3]) continue
      const key = page.data[k]! << 16 | page.data[k + 1]! << 8 | page.data[k + 2]!
      let c = index.get(key); if (!c) { if (colours.length > 254) continue; colours.push([page.data[k]!, page.data[k + 1]!, page.data[k + 2]!]); c = colours.length; index.set(key, c) }
      for (let j = 0; j < scale; j++) { const y = y0 + v * scale + j; if (y < 0 || y >= height) continue; for (let i = 0; i < scale; i++) { const x = x0 + u * scale + i; if (x >= 0 && x < width) px[y * width + x] = c } }
    }
  }
  return 'data:image/png;base64,' + base64(png(width, height, px, colours))
}
