// Profile CPU construction independently of image decode, shader compile
// and first draw. Each sample gets a fresh scene and module-level state.
// npm run perf remains the end-to-end startup gate.
import { createServer } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { summary } from './budgets.mjs'

const server = await createServer({
  server: { host: '127.0.0.1', watch: null, hmr: false },
  logLevel: 'error',
})
const browser = await chromium.launch({ channel: 'chrome' })
try {
  await server.listen()
  const samples = []
  for (let i = 0; i < 9; i++) {
    const page = await browser.newPage()
    try {
      await page.route('**/build.html', (r) =>
        r.fulfill({ contentType: 'text/html', body: '<!doctype html><link rel="icon" href="data:,">' }),
      )
      await page.goto(server.resolvedUrls.local[0] + 'build.html')
      samples.push(
        await page.evaluate(async () => {
          const row = {}
          let previous, start, section
          window.renderProbe = {
            begin(name) {
              section = name
              previous = start = performance.now()
            },
            mark(part) {
              const now = performance.now()
              row[section + ' / ' + part] = now - previous
              previous = now
            },
            end() {
              row[section] = performance.now() - start
            },
          }
          const [
            { Scene, WebGLRenderer },
            { district },
            { streetMaterials },
            { loadGilding },
            { foliageTexture },
            { beginIron },
          ] = await Promise.all([
            import('/node_modules/three/build/three.module.js'),
            import('/src/district.ts'),
            import('/src/streetMaterials.ts'),
            import('/src/gilding.ts'),
            import('/src/foliage.ts'),
            import('/src/ironTask.ts'),
          ])
          const renderer = new WebGLRenderer()
          const startBuild = performance.now()
          const iron = beginIron()
          const [m, g, t] = await Promise.all([
            streetMaterials(),
            loadGilding(),
            foliageTexture(renderer),
          ])
          const scene = new Scene()
          district(scene, m, t, g, iron.layers, iron.lamps)
          const built = performance.now()
          await iron.finish()
          row['iron wait'] = performance.now() - built
          row['assets + construction'] = performance.now() - startBuild
          if (
            !scene.getObjectByName('Western passage') ||
            !scene.getObjectByName('North landing bollard')
          )
            throw Error('Incomplete district')
          return row
        }),
      )
    } finally {
      await page.close()
    }
  }
  const rows = {}
  for (const key of Object.keys(samples[0])) {
    const { p50, max } = summary(samples.map((row) => row[key]))
    rows[key] = { median: +p50.toFixed(2), max: +max.toFixed(2) }
  }
  assert.ok(rows.city && rows.street && rows['city / bridge'] && rows['street / quay'])
  console.table(rows)
} finally {
  await browser.close()
  await server.close()
}
