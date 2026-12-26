import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
// Port 6200 is the engine's own.
export default defineConfig({ root: fileURLToPath(new URL('./app', import.meta.url)), plugins: [react()], server: { port: 6200, strictPort: true, host: '127.0.0.1', fs: { allow: [fileURLToPath(new URL('../../..', import.meta.url))] } } })
