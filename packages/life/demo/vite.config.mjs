import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
// Port 6300 is the Life track's on this Mac (docs/ecosystem/program.md).
export default defineConfig({ root: new URL('.', import.meta.url).pathname, plugins: [react()], server: { port: 6300, strictPort: true, host: '127.0.0.1', fs: { allow: [new URL('../../..', import.meta.url).pathname] } } })
