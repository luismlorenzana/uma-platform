import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { gamePwa } from '../dist/pwa/index.js'

const here = (path) => fileURLToPath(new URL(path, import.meta.url))
const pwa = gamePwa({ name: 'The test game', short: 'Test game', description: 'The shell the three Uma games share.', night: '#1b1a2e' })
// Port 6100 is the kit's own. There's no API behind it, so the game says it's offline and plays on.
export default defineConfig({
  root: here('.'),
  plugins: [react(), VitePWA({ ...pwa, manifest: { ...pwa.manifest, icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }] } })],
  build: { outDir: here('./dist'), emptyOutDir: true, target: 'es2022' },
  server: { port: 6100, strictPort: true, host: '127.0.0.1', fs: { allow: [here('../../..')] } },
  preview: { port: 6100, strictPort: true, host: '127.0.0.1' },
})
