// Translates the shaders of the scene for WebGPU and keeps them in src/shaders.json, so that
// no visitor has to. Opens the whole scene, without a graphics card. Run it when finishes have
// changed; a shader that is not in the file is translated while the page runs.
//
//   npm run shaders
import { writeFileSync, existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const root = resolve(import.meta.dirname, '..')
// One view for each kind of thing that only some places have.
const views = [
  { x: 0, z: 150, y: 1.62, yaw: 180, pitch: 3 },
  { x: 0, z: -60, y: 1.62, yaw: 0, pitch: 0 },
  { x: 0, z: 40, y: 260, yaw: 0, pitch: -80 },
]
const server = await createServer({
  root,
  logLevel: 'error',
  cacheDir: '.test/shaders',
  server: { host: 'localhost', hmr: false, watch: null },
})
await server.listen()
const path = process.env.CHROME ?? '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  ...(existsSync(path) ? { executablePath: path } : {}),
  args: [
    '--enable-unsafe-webgpu',
    '--enable-features=Vulkan',
    '--use-webgpu-adapter=swiftshader',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
  ],
})
let made
try {
  const page = await browser.newPage({ viewport: { width: 320, height: 200 } })
  page.on('pageerror', (e) => console.log(e.stack))
  page.on('console', (m) => /error|log/.test(m.type()) && console.log(m.text().slice(0, 600)))
  await page.route('**/shaders.html*', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><title>Shaders</title><canvas id="view" style="width:320px;height:200px"></canvas>',
    }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'shaders.html?gpu&core=new')
  made = await page.evaluate(async (views) => {
    const { cutShape } = await import('/src/marquetry/shape.ts')
    const none = () => {}
    // The shader depends on how a shape is laid out, not on how much of it there is.
    const cut = ({ index, from, count, numbers, ...job }) => {
      const few = Array.from({ length: Math.min(count, 96) }, (_, i) => index?.[from + i] ?? from + i)
      const kept = [...new Set(few)]
      return cutShape({
        ...job,
        index: few.map((v) => kept.indexOf(v)),
        from: 0,
        count: few.length,
        numbers: numbers.map(({ array, size, ...rest }) => ({
          ...rest,
          size,
          array: array.constructor.from(
            kept.flatMap((v) => Array.from({ length: size }, (_, k) => array[v * size + k])),
          ),
        })),
      })
    }
    const probe = { begin: none, end: none, frame: none, present: none, unseen: true, cut }
    window.renderProbe = probe
    const { world } = await import('/src/world.ts')
    const { keep } = await import('/src/marquetry/kept.ts')
    const began = performance.now()
    const say = (what) => console.log(`${what} ${((performance.now() - began) / 1000).toFixed(0)} s`)
    const draw = await world(document.querySelector('#view'))
    say('Open after')
    const { over } = probe
    await draw.settled()
    say('Cut after')
    for (const view of views)
      for (let i = 0; i < 2; i++) {
        draw(view, 0)
        await over.idle()
      }
    return { file: JSON.stringify(keep(over.shaders)), many: over.shaders.size, ...over.translating }
  }, views)
} finally {
  await browser.close()
  await server.close()
}
writeFileSync(join(root, 'src/shaders.json'), made.file + '\n')
console.log(
  `${made.many} stages in ${(made.file.length / 1e6).toFixed(1)} MB, translated in ${(made.ms / 1000).toFixed(1)} s`,
)
process.exit(0)
