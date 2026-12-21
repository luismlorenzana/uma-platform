// Turns a road into the pack the games load (contracts.md, "Content packs"). One road covers every Heroine, so its piece
// ids say `heroine/*/<piece>`: the loader looks for `heroine/<id>/<piece>` in the authored pack first, then here.
import { createHash } from 'node:crypto'
import type { Guide, Hold, Pack, Piece, Scene } from './contracts.ts'
import { beats, PARTS } from './beats.ts'
import type { Road } from './check.ts'
import { HOLD } from './hold.ts'

export interface Compiled { pack: Pack; files: { path: string; body: string }[] }

export const ANY = 'heroine/*/'

export function compile(road: Road, previous?: string): Compiled {
  const partOf = new Map(beats(road.game).map((beat) => [beat.id, beat.part]))
  const order = new Map(beats(road.game).map((beat, index) => [beat.id, index]))
  const bodies: [string, unknown][] = PARTS.map((part) => {
    const pieces: Piece<Scene>[] = road.pieces.filter((piece) => partOf.get(piece.id) === part)
      .sort((a, b) => order.get(a.id)! - order.get(b.id)!)
      .map((piece) => ({ id: ANY + piece.id, source: 'stand-in', data: { ...piece.scene, id: ANY + piece.id } }))
    return [part, pieces]
  })
  const guide: Guide = { cast: road.book.cast, places: road.book.places, tokens: road.book.tokens }
  const hold: Hold = HOLD
  bodies.push(['guide', guide], ['hold', hold])

  const files: Compiled['files'] = []
  const parts: Pack['parts'] = {}
  for (const [name, value] of bodies) {
    const body = JSON.stringify(value)
    const sha256 = createHash('sha256').update(body).digest('hex')
    const path = `${road.game}/${name}.${sha256.slice(0, 16)}.json`
    parts[name] = { path, sha256, bytes: Buffer.byteLength(body) }
    files.push({ path, body })
  }
  const release = `stand-in-${road.game}-${createHash('sha256').update(JSON.stringify(parts)).digest('hex').slice(0, 12)}`
  const pack: Pack = { schema: 1, game: road.game, release, ...(previous ? { previous } : {}), parts }
  files.push({ path: `${road.game}/pack.json`, body: JSON.stringify(pack, null, 2) + '\n' })
  return { pack, files }
}
