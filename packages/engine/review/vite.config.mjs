import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
// Port 6200 is the engine's on this Mac (docs/ecosystem/program.md).
export default defineConfig({ root: new URL('./app', import.meta.url).pathname, plugins: [react()], server: { port: 6200, strictPort: true, host: '127.0.0.1', fs: { allow: [new URL('../../..', import.meta.url).pathname] } } })
