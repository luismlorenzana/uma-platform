// Builds the review page into one self-contained file, docs/stand-in-art/index.html, which opens from disk.
// `pnpm --filter @luismlorenzana/uma-stand-in-art review`. For a live page, `pnpm --filter … review:serve` (port 6500).
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'

const here = dirname(fileURLToPath(import.meta.url)), docs = resolve(here, '../../../docs/stand-in-art'), outDir = resolve(here, '.cache')
await rm(outDir, { recursive: true, force: true })
await build({ root: here, base: './', logLevel: 'warn', build: { outDir, emptyOutDir: true, cssCodeSplit: false, modulePreload: false, rollupOptions: { output: { inlineDynamicImports: true } } } })
let html = await readFile(resolve(outDir, 'index.html'), 'utf8')
for (const [whole, file] of html.matchAll(/<script type="module" crossorigin src="\.\/([^"]+)"><\/script>/g)) { const js = (await readFile(resolve(outDir, file), 'utf8')).replaceAll('</script', '<\\/script'); html = html.replace(whole, '').replace('</body>', () => `<script type="module">${js}</script>\n</body>`) }
for (const [whole, file] of html.matchAll(/<link rel="stylesheet" crossorigin href="\.\/([^"]+)">/g)) { const css = await readFile(resolve(outDir, file), 'utf8'); html = html.replace(whole, () => `<style>${css}</style>`) }
if (/(?:src|href)="\.\/assets/.test(html)) throw new Error('an asset wasn’t inlined')
await mkdir(docs, { recursive: true })
await writeFile(resolve(docs, 'index.html'), html.replace(/\r+\n/g, '\n'))
console.log(`docs/stand-in-art/index.html: ${(html.length / 1024).toFixed(0)} KB`)
