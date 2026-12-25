// Profile CPU construction independently of image decode, shader compile
// and first draw. Each sample gets a fresh scene and module-level state.
// tests/performance.mjs remains the end-to-end startup gate.
import { createServer } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { summary } from './budgets.mjs'
import { mkdir, writeFile } from 'node:fs/promises'

// Timed runs must never pay for browser sampling. With --profile, record
// one fresh build for Chrome's Performance panel instead of reporting budgets.
const profile = process.argv.includes('--profile')
const dir = process.env.QA_DIR || '.test'

async function trace(page) {
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Profiler.enable')
  await cdp.send('Profiler.setSamplingInterval', { interval: 100 })
  await cdp.send('Profiler.start')
  return async () => {
    const { profile } = await cdp.send('Profiler.stop')
    const path = dir + '/construction.cpuprofile'
    await mkdir(dir, { recursive: true })
    await writeFile(path, JSON.stringify(profile))
    console.log('CPU samples saved to', path)
    const parent = new Map()
    const nodes = new Map(profile.nodes.map((n) => [n.id, n]))
    for (const n of profile.nodes) for (const id of n.children ?? []) parent.set(id, n.id)
    const builders = new Map()
    for (const id of profile.samples) {
      // Attribute library calls to the closest builder in the scene source.
      let site
      for (let i = id; i; i = parent.get(i)) {
        const { functionName, url, lineNumber } = nodes.get(i).callFrame
        const file = url.split('/src/')[1]?.split('?')[0]
        if (!file) continue
        site ??= file + ':' + (lineNumber + 1) + ' ' + functionName
        if (file === 'places/district.ts' && functionName === 'district') {
          builders.set(site, (builders.get(site) ?? 0) + 1)
          break
        }
      }
    }
    assert.ok(builders.size, 'Missing district samples')
    console.table(
      [...builders]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 16)
        .map(([builder, samples]) => ({ builder, samples })),
    )
  }
}

const server = await createServer({
  server: { host: '127.0.0.1', watch: null, hmr: false },
  logLevel: 'error',
})
const browser = await chromium.launch({ channel: 'chrome' })
try {
  await server.listen()
  const samples = []
  for (let i = 0; i < (profile ? 1 : 9); i++) {
    const page = await browser.newPage()
    try {
      await page.route('**/build.html', (r) =>
        r.fulfill({ contentType: 'text/html', body: '<!doctype html><link rel="icon" href="data:,">' }),
      )
      await page.goto(server.resolvedUrls.local[0] + 'build.html')
      const finish = profile && (await trace(page))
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
            { loadForms },
          ] = await Promise.all([
            import('/node_modules/three/build/three.module.js'),
            import('/src/places/district.ts'),
            import('/src/kit/streetMaterials.ts'),
            import('/src/kit/gilding.ts'),
            import('/src/plants/foliage.ts'),
            import('/src/loading/ironTask.ts'),
            import('/src/places/architectureForms.ts'),
          ])
          const renderer = new WebGLRenderer()
          const startBuild = performance.now()
          const iron = beginIron()
          const [m, g, t] = await Promise.all([
            streetMaterials(),
            loadGilding(),
            foliageTexture(renderer),
            loadForms(),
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
      if (finish) await finish()
    } finally {
      await page.close()
    }
  }
  const rows = {}
  for (const key of Object.keys(samples[0])) {
    const { p50, max } = summary(samples.map((row) => row[key]))
    rows[key] = { median: +p50.toFixed(2), max: +max.toFixed(2) }
  }
  assert.ok(rows.city && rows.street && rows['street / bridge'] && rows['street / quay'])
  if (!profile) {
    console.table(rows)
    // Preserve the individual runs. The sum of component medians can
    // hide a slow cold load or imply a speedup that no load achieved.
    await mkdir(dir, { recursive: true })
    await writeFile(
      dir + '/construction.json',
      JSON.stringify({ browser: browser.version(), unit: 'ms', rows, samples }, null, 2),
    )
  }
} finally {
  await browser.close()
  await server.close()
}
