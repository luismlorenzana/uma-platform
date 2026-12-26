// The sample place, on this machine. Nothing private in it: a kit drawn in code, and stand-in people (build uma-stand-in-art first).
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

const here = dirname(fileURLToPath(import.meta.url)), packages = resolve(here, '../../..')
export default defineConfig({
  root: here,
  base: './',
  resolve: { alias: { '@stand-in-art': resolve(packages, 'stand-in-art/dist/index.js') } },
  server: { host: '127.0.0.1', port: 4412, strictPort: true, fs: { allow: [resolve(packages, '..')] } },
})
