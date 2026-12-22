// Ways to draw many times today's triangles: the solid shapes round a view,
// each triangle split in 1, 4 or 16, with one plain finish.
// node tools/coreTrial.mjs [--gpu] [--views=garden] [--steps=0,1,2] [--out=.test/core]
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { openWalk } from './perfPage.mjs'
import { views } from './perfModel.mjs'

const option = (name, or) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const gpu = process.argv.includes('--gpu')
const chosen = option('views', 'garden').split(',')
const steps = option('steps', gpu ? '0,1,2' : '0')
  .split(',')
  .map(Number)
const out = option('out')
const size = gpu ? [2880, 1864] : [960, 620]
const frames = gpu ? 30 : 4
const local = '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  ...(gpu ? { channel: 'chromium' } : {}),
  ...(existsSync(local) ? { executablePath: local } : {}),
  args: gpu
    ? ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu']
    : [
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
        '--ignore-gpu-blocklist',
        '--enable-unsafe-webgpu',
        '--use-webgpu-adapter=swiftshader',
        '--enable-features=Vulkan',
        '--use-vulkan=swiftshader',
      ],
})
const server = await createServer({
  cacheDir: '.test/perf/vite-core',
  logLevel: 'error',
  optimizeDeps: {
    include: [
      'three',
      'three/webgpu',
      'three/tsl',
      'three/addons/pipelines/MeshletDrawingPipeline.js',
      'three/addons/pipelines/VisibilityBufferDrawingPipeline.js',
      'meshoptimizer',
    ],
  },
  server: { host: '127.0.0.1', hmr: false, watch: null },
})
await server.listen()
try {
  for (const { name, pose } of views.filter((v) => chosen.includes(v.name))) {
    const page = await browser.newPage({ viewport: { width: 640, height: 400 } })
    page.setDefaultTimeout(1500000)
    page.on('pageerror', (e) => console.error(e.message))
    page.on('console', (m) => m.type() === 'error' && console.error(m.text().slice(0, 600)))
    await page.route('**/perf.html', (r) =>
      r.fulfill({ contentType: 'text/html', body: '<canvas id="view" width=640 height=400></canvas>' }),
    )
    await page.goto(server.resolvedUrls.local[0] + 'perf.html')
    await page.evaluate(() => import('/tools/perfScene.js'))
    console.log(await page.evaluate(openWalk))
    const run = (name, ...args) =>
      page.evaluate(
        async ([name, args]) => (await import('/tools/coreTrial.js'))[name](...args),
        [name, args],
      )
    console.log(name, 'shapes', await run('gather', pose, 100))
    for (const step of steps) {
      const { own, all } = await run('detail', step)
      console.log(
        `\n${name}, ${4 ** step} times: ${(all / 1e6).toFixed(1)} M triangles in place, ${(own / 1e6).toFixed(1)} M of their own`,
      )
      const kinds = {
        'all of the detail': 0,
        'pieces, off by half a pixel': 0.5,
        'pieces, off by one pixel': 1,
      }
      const old = await run('webgl', pose, size, frames, kinds)
      console.log(`cut in ${(old.build / 1000).toFixed(1)} s, ${(old.bytes / 1e6).toFixed(0)} MB`)
      const rows = { ...old.rows, ...(await run('webgpu', pose, size, frames)) }
      for (const [kind, r] of Object.entries(rows)) {
        const { picture, ...rest } = r
        console.log(
          kind.padEnd(30),
          Object.entries(rest)
            .map(([k, v]) => `${k} ${typeof v === 'number' ? +v.toFixed(1) : v}`)
            .join(', '),
        )
        if (out && picture) {
          mkdirSync(out, { recursive: true })
          writeFileSync(
            `${out}/${name}-${step}-${kind.replaceAll(/\W+/g, '-')}.png`,
            picture.split(',')[1],
            'base64',
          )
        }
      }
    }
    await page.close()
  }
} finally {
  await browser.close()
  await server.close()
}
