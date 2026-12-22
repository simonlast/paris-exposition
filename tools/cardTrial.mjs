// Would the renderer gain from letting the card choose what to draw? Draws one dense
// field with Marquetry (WebGL) and with pieces chosen on the card (WebGPU).
// node tools/cardTrial.mjs [--gpu] [--frames=60]
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'

const args = process.argv.slice(2)
const gpu = args.includes('--gpu')
const frames = +(args.find((a) => a.startsWith('--frames='))?.slice(9) ?? (gpu ? 60 : 3))
const local = '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  ...(gpu ? { channel: 'chromium' } : {}),
  ...(existsSync(local) ? { executablePath: local } : {}),
  args: gpu
    ? ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu']
    : [
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
        '--enable-unsafe-webgpu',
        '--enable-features=Vulkan',
        '--use-webgpu-adapter=swiftshader',
      ],
})
const server = await createServer({
  cacheDir: '.test/perf/vite-card',
  logLevel: 'error',
  server: { host: '127.0.0.1', hmr: false, watch: null },
})
await server.listen()
try {
  const page = await browser.newPage()
  page.on('pageerror', (e) => console.log(e.message))
  page.on('console', (m) => m.type() === 'error' && console.log(m.text().slice(0, 1500)))
  await page.route('**/trial.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Trial</title>' }),
  )
  await page.goto(server.resolvedUrls.local[0].replace('127.0.0.1', 'localhost') + 'trial.html')
  mkdirSync('.test/card', { recursive: true })
  for (const dense of gpu ? [1, 4, 10] : [1]) {
    const kinds = [
      ['privet', 120, 90],
      ['feather', 2500, 90],
      ['carpet', 1500, 90],
      ['lowLeaves', 3000, 90],
    ].map(([kind, many, wide]) => [kind, many * dense, wide])
    const { pictures, rows, ...rest } = await page.evaluate(
      async ([kinds, frames]) => (await import('/tools/cardTrial.js')).trial(kinds, frames),
      [kinds, frames],
    )
    console.log(rest)
    if (rows) console.table(rows)
    pictures?.forEach((data, i) =>
      writeFileSync(
        `.test/card/${['webgl', 'webgpu'][i]}-${dense}.png`,
        Buffer.from(data.split(',')[1], 'base64'),
      ),
    )
    // Let go of the first field before the next.
    await page.reload()
  }
} finally {
  await browser.close()
  await server.close()
}
