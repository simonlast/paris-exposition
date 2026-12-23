// Which way of drawing makes tiny triangles cheap? Draws the same pieces of a dense field
// in several ways, first compares the pictures, then takes the times.
// node tools/rasterTrial.mjs [--gpu] [--frames=60] [--dense=1,4] [--at=over] [--apart=90] [--only=now,tiny]
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'

const args = process.argv.slice(2)
const gpu = args.includes('--gpu')
const given = (name) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3)
const frames = +(given('frames') ?? (gpu ? 60 : 0))
const local = '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  ...(gpu ? { channel: 'chromium' } : {}),
  ...(existsSync(local) ? { executablePath: local } : {}),
  args: gpu
    ? [
        '--use-angle=metal',
        '--ignore-gpu-blocklist',
        '--enable-unsafe-webgpu',
        '--enable-webgpu-developer-features',
      ]
    : [
        '--enable-unsafe-swiftshader',
        '--enable-unsafe-webgpu',
        '--enable-features=Vulkan',
        '--use-webgpu-adapter=swiftshader',
      ],
})
const server = await createServer({
  cacheDir: '.test/perf/vite-raster',
  logLevel: 'error',
  server: { host: '127.0.0.1', hmr: false, watch: null },
})
await server.listen()
try {
  mkdirSync('.test/raster', { recursive: true })
  const all = []
  for (const dense of (given('dense') ?? (gpu ? '1,4' : '1')).split(',').map(Number)) {
    const page = await browser.newPage()
    page.on('pageerror', (e) => console.log(e.message))
    // The first faults tell the cause, the rest follow from them.
    let faults = 0
    page.on('console', (m) => {
      if (['error', 'warning'].includes(m.type()) && faults++ < 6) console.log(m.text().slice(0, 700))
    })
    await page.route('**/trial.html', (r) =>
      r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Trial</title>' }),
    )
    await page.goto(server.resolvedUrls.local[0].replace('127.0.0.1', 'localhost') + 'trial.html')
    const { pictures, rows, ...rest } = await page.evaluate(
      async (how) => (await import('/tools/rasterTrial.js')).trial(how),
      {
        kinds: [
          ['privet', 120],
          ['feather', 2500],
          ['carpet', 1500],
          ['lowLeaves', 3000],
        ].map(([kind, many]) => [kind, Math.round(many * dense), +(given('apart') ?? 90)]),
        frames,
        only: given('only')?.split(','),
        at: given('at')?.split(','),
      },
    )
    console.log({ dense, apart: given('apart'), version: browser.version(), ...rest })
    console.table(rows)
    all.push({ dense, apart: given('apart'), version: browser.version(), ...rest, rows })
    for (const [name, data] of Object.entries(pictures))
      writeFileSync(
        `.test/raster/${dense}-${name.replace(/[^\w]+/g, '-')}.png`,
        Buffer.from(data.split(',')[1], 'base64'),
      )
    await page.close()
  }
  writeFileSync(`.test/raster/result-${given('apart') ?? 90}.json`, JSON.stringify(all, null, 2))
} finally {
  await browser.close()
  await server.close()
}
