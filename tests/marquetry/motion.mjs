// Whether the picture stays right in every frame while a visitor moves and files arrive.
// node tests/marquetry/motion.mjs [part of a name] [--seed=1] [--late=4,60] [--show=12,13]
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { sheet } from './sheet.mjs'

const option = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3)
const [part = ''] = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const numbers = (text) => text?.split(',').map(Number)
const only = numbers(option('show'))
const settings = {
  seed: Number(option('seed') ?? 1),
  late: numbers(option('late')),
  only,
  rest: !process.argv.includes('--unrested'),
}
const folder = '.test/motion'
const local = '/opt/pw-browsers/chromium'
const cores = String(availableParallelism())
const browser = await chromium.launch({
  ...(existsSync(local) ? { executablePath: local } : {}),
  env: { ...process.env, SWIFTSHADER_THREADS: cores, SWIFTSHADER_SUSTAINED_THREADS: cores },
  args: [
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--enable-unsafe-webgpu',
    '--enable-features=Vulkan',
    '--use-webgpu-adapter=swiftshader',
  ],
})
const server = await createServer({
  cacheDir: '.test/perf/vite-motion',
  logLevel: 'error',
  server: { host: 'localhost', port: 5390, hmr: false, watch: null },
})
await server.listen()
try {
  const open = async () => {
    const page = await browser.newPage()
    await page.addInitScript(() => (window.renderProbe = {}))
    page.setDefaultTimeout(900000)
    page.on('pageerror', (e) => console.log('  error:', e.message))
    page.on(
      'console',
      (m) =>
        ['error', 'warning'].includes(m.type()) &&
        !/ReadPixels/.test(m.text()) &&
        console.log('  ' + m.text().slice(0, 300)),
    )
    await page.route('**/motion.html', (r) =>
      r.fulfill({ contentType: 'text/html', body: '<title>Motion</title>' }),
    )
    await page.goto(server.resolvedUrls.local[0] + 'motion.html')
    return page
  }
  const page = await open()
  const names = await page.evaluate(async () =>
    Object.keys((await import('/tests/marquetry/motion.js')).paths),
  )
  for (const name of names.filter((n) => n.includes(part))) {
    const from = Date.now()
    const frames = await page.evaluate(
      async ([name, settings]) => (await import('/tests/marquetry/motion.js')).run(name, settings),
      [name, { ...settings, late: settings.late ?? undefined }],
    )
    console.log(`${name} · ${Math.round((Date.now() - from) / 1000)} s`)
    for (const { pictures, ...f } of frames) {
      console.log('  ' + JSON.stringify(f))
      if (!pictures) continue
      mkdirSync(folder, { recursive: true })
      const path = `${folder}/${name.replaceAll(' ', '-')}-${f.frame}.png`
      writeFileSync(path, sheet(...pictures, 480, 300))
      console.log('    ' + path)
    }
  }
} finally {
  await browser.close()
  await server.close()
}
