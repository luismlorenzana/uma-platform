// node scripts/read.ts: the reading page, on http://127.0.0.1:6400. It compiles the roads on every request, so an edit
// shows on reload. This Mac only.
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { join } from 'node:path'
import { beats } from '../src/beats.ts'
import { checkRoad, TARGETS } from '../src/check.ts'
import { loadRoads, ROOT } from '../src/load.ts'
import { longest } from '../src/measure.ts'
import type { ParsedPiece } from '../src/parse.ts'
import { roster } from './roster.ts'

const port = Number(process.env.PORT ?? 6400)
const DOCS = ['beat-sheet', 'write-farm', 'write-quest', 'write-cyberpunk', 'milestone-2']

const byId = (pieces: readonly ParsedPiece[]) => Object.fromEntries(pieces.map((piece) => [piece.id, { ...piece.scene, words: longest(piece.scene.steps) }]))

function data() {
  const roads = loadRoads().map((road) => {
    const { findings, measures } = checkRoad(road)
    return {
      game: road.game, book: road.book, beats: beats(road.game), findings, measures, target: TARGETS[road.game], days: road.days,
      pieces: byId(road.pieces),
    }
  })
  const docs = Object.fromEntries(DOCS.map((name) => {
    try { return [name, readFileSync(join(ROOT, 'docs', `${name}.md`), 'utf8')] } catch { return [name, ''] }
  }))
  return { roads, roster: roster(), docs }
}

createServer((request, response) => {
  const send = (status: number, type: string, body: string) => {
    response.writeHead(status, { 'content-type': `${type}; charset=utf-8`, 'cache-control': 'no-store' })
    response.end(body)
  }
  const path = new URL(request.url ?? '/', 'http://localhost').pathname
  try {
    if (path === '/') send(200, 'text/html', readFileSync(join(ROOT, 'reader/index.html'), 'utf8'))
    else if (path === '/data.json') send(200, 'application/json', JSON.stringify(data()))
    else send(404, 'text/plain', 'Not here')
  } catch (error) { send(500, 'text/plain', String(error)) }
}).listen(port, '127.0.0.1', () => console.log(`The stand-in stories: http://127.0.0.1:${port}`))
