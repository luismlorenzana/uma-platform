// Builds the review pages, each into one self-contained file that opens from disk: docs/stand-in-art/index.html (every
// picture) and sounds.html (every sound). `pnpm --filter @luismlorenzana/uma-stand-in-art review`, or one: `… review sounds`.
// For live pages, `pnpm --filter … review:serve` (port 6500).
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'

const here = dirname(fileURLToPath(import.meta.url)), docs = resolve(here, '../../../docs/stand-in-art'), PAGES = ['index', 'sounds']
async function page(name) {
  const outDir = resolve(here, '.cache', name)
  await rm(outDir, { recursive: true, force: true })
  await build({ root: here, base: './', logLevel: 'warn', build: { outDir, emptyOutDir: true, cssCodeSplit: false, modulePreload: false, rollupOptions: { input: resolve(here, `${name}.html`), output: { inlineDynamicImports: true } } } })
  let html = await readFile(resolve(outDir, `${name}.html`), 'utf8')
  for (const [whole, file] of html.matchAll(/<script type="module" crossorigin src="\.\/([^"]+)"><\/script>/g)) { const js = (await readFile(resolve(outDir, file), 'utf8')).replaceAll('</script', '<\\/script'); html = html.replace(whole, '').replace('</body>', () => `<script type="module">${js}</script>\n</body>`) }
  for (const [whole, file] of html.matchAll(/<link rel="stylesheet" crossorigin href="\.\/([^"]+)">/g)) { const css = await readFile(resolve(outDir, file), 'utf8'); html = html.replace(whole, () => `<style>${css}</style>`) }
  if (/(?:src|href)="\.\/assets/.test(html)) throw new Error('an asset wasn’t inlined')
  await writeFile(resolve(docs, `${name}.html`), html)
  console.log(`docs/stand-in-art/${name}.html: ${(html.length / 1024).toFixed(0)} KB`)
}
const asked = process.argv.slice(2)
await mkdir(docs, { recursive: true })
for (const name of asked.length ? asked : PAGES) await page(name)
