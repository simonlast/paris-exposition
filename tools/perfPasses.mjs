// What a frame spends outside its meshes. Times each pass with the graphics
// card drained in between, then the whole frame with no meshes, with a quarter
// of the pixels, and with a ballast of textures, to see whether memory is short.
// node tools/perfPasses.mjs [--gpu] [--views=delza,gallery]
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { existsSync } from 'node:fs'
import { installMeter, openWalk, drawView } from './perfPage.mjs'
import { views } from './perfModel.mjs'

const gpu = process.argv.includes('--gpu')
const chosen = (
  process.argv.find((a) => a.startsWith('--views='))?.slice(8) ?? 'delza,garden,esplanade,gallery'
).split(',')
const local = '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  ...(gpu ? { channel: 'chromium' } : {}),
  ...(existsSync(local) ? { executablePath: local } : {}),
  args: gpu
    ? ['--use-angle=metal', '--ignore-gpu-blocklist']
    : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const server = await createServer({
  cacheDir: '.test/perf/vite-passes',
  logLevel: 'error',
  server: { host: '127.0.0.1', hmr: false, watch: null },
})
await server.listen()
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 932 }, deviceScaleFactor: 2 })
  page.setDefaultTimeout(600000)
  page.on('pageerror', (e) => console.error(e.message))
  await page.addInitScript(installMeter)
  await page.route('**/perf.html', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<body style="margin:0"><canvas id="view" style="width:1440px;height:932px"></canvas></body>',
    }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'perf.html')
  await page.evaluate(() => import('/tools/perfScene.js'))
  await page.evaluate(openWalk)
  await page.evaluate(() => {
    const gl = document.querySelector('#view').getContext('webgl2')
    const pixel = new Uint8Array(4)
    const drain = () => {
      // Reading the canvas alone would not wait for work in another target.
      gl.finish()
      const bound = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null)
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, bound)
    }
    const open = []
    let passes
    window.renderProbe.begin = (name) => {
      if (!passes) return
      drain()
      open.push([name, performance.now()])
    }
    window.renderProbe.end = () => {
      if (!passes) return
      drain()
      const [name, start] = open.pop()
      passes[name] = (passes[name] ?? 0) + performance.now() - start
    }
    window.drained = async (draw, options) => {
      passes = {}
      await draw(options)
      const row = passes
      passes = undefined
      return Object.fromEntries(Object.entries(row).map(([k, ms]) => [k, ms / options.frames]))
    }
    window.show = async (visible) => {
      const { parts } = await import('/tools/perfScene.js')
      if (visible) return window.hidden.forEach(([m, mask]) => (m.layers.mask = mask))
      window.hidden = Object.values(parts()).flatMap((p) => p.meshes.map((m) => [m, m.layers.mask]))
      for (const [m] of window.hidden) m.layers.mask = 0
    }
    // Pictures that the driver has to keep, drawn from once so that they are real.
    window.ballast = (count) => {
      window.held ??= []
      const bound = gl.getParameter(gl.TEXTURE_BINDING_2D)
      while (window.held.length > count) gl.deleteTexture(window.held.pop())
      const data = new Uint8Array(4096 * 2048 * 4).fill(127)
      while (window.held.length < count) {
        const texture = gl.createTexture()
        gl.bindTexture(gl.TEXTURE_2D, texture)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 4096, 2048, 0, gl.RGBA, gl.UNSIGNED_BYTE, data)
        window.held.push(texture)
      }
      gl.bindTexture(gl.TEXTURE_2D, bound)
      drain()
    }
  })
  const pixels = gpu ? 2400000 : 300000
  const frames = gpu ? 12 : 1
  for (const { name, pose } of views.filter((v) => chosen.includes(v.name))) {
    const time = async (n = pixels) => {
      const options = { pose, pixels: n, frames }
      await page.evaluate(drawView, options)
      return +(await page.evaluate(drawView, options)).wall.toFixed(1)
    }
    const rows = { 'whole frame': await time() }
    const passes = await page.evaluate(
      ([draw, options]) => window.drained((0, eval)(`(${draw})`), options),
      [drawView.toString(), { pose, pixels, frames }],
    )
    for (const [pass, ms] of Object.entries(passes)) rows['pass / ' + pass] = +ms.toFixed(1)
    await page.evaluate(() => window.show(false))
    rows['no meshes'] = await time()
    await page.evaluate(() => window.show(true))
    rows['a quarter of the pixels'] = await time(pixels / 4)
    for (const count of gpu ? [8, 16] : [1]) {
      await page.evaluate((count) => window.ballast(count), count)
      rows[`with ${Math.round(count * 33.6)} MB of ballast`] = await time()
    }
    await page.evaluate(() => window.ballast(0))
    rows['whole frame again'] = await time()
    console.log(name)
    console.table(Object.fromEntries(Object.entries(rows).map(([k, ms]) => [k, { ms }])))
  }
  console.log(await page.evaluate(() => window.meter.memory()))
} finally {
  await browser.close()
  await server.close()
}
