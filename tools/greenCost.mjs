// What a view costs, by kind of work and by kind of thing. Takes one kind of thing out of the frame at
// a time, in turn, so that a drifting machine affects all alike.
// node tools/greenCost.mjs [--gpu] [--views=garden,esplanade]
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { existsSync } from 'node:fs'
import { installMeter, openWalk } from './perfPage.mjs'
import { views } from './perfModel.mjs'

const gpu = process.argv.includes('--gpu')
const chosen = (
  process.argv.find((a) => a.startsWith('--views='))?.slice(8) ?? 'garden,esplanade'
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
  cacheDir: '.test/perf/vite-green',
  logLevel: 'error',
  server: { host: '127.0.0.1', hmr: false, watch: null },
})
await server.listen()
// Runs before the page's own scripts.
function installSwitches() {
  const gl = WebGL2RenderingContext.prototype
  const make = gl.renderbufferStorageMultisample
  window.samples = 4
  gl.renderbufferStorageMultisample = function (target, samples, ...rest) {
    return make.call(this, target, samples && window.samples, ...rest)
  }
  // The share of each draw's triangles to keep, at least one.
  window.keep = 1
  const cut = (n) =>
    window.keep === 1 || n < 9 ? n : Math.max(3, 3 * Math.floor((n * window.keep) / 3))
  const at = { drawElements: 1, drawArrays: 2, drawElementsInstanced: 1, drawArraysInstanced: 2 }
  for (const [name, k] of Object.entries(at)) {
    const draw = gl[name]
    gl[name] = function (...a) {
      if (!window.keep) return
      a[k] = cut(a[k])
      return draw.apply(this, a)
    }
  }
  const find = gl.getExtension
  gl.getExtension = function (name) {
    const found = find.call(this, name)
    if (name === 'WEBGL_multi_draw' && found && !found.cut) {
      found.cut = true
      const draw = found.multiDrawElementsInstancedWEBGL
      found.multiDrawElementsInstancedWEBGL = function (mode, counts, ...rest) {
        if (window.keep) return draw.call(this, mode, counts.map(cut), ...rest)
      }
    }
    return found
  }
}
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 932 }, deviceScaleFactor: 2 })
  page.setDefaultTimeout(900000)
  page.on('pageerror', (e) => console.error(e.message))
  await page.addInitScript(installSwitches)
  await page.addInitScript(installMeter)
  await page.route('**/perf.html', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<body style="margin:0"><canvas id="view" style="width:1440px;height:932px"></canvas></body>',
    }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'perf.html')
  await page.evaluate(() => import('/tools/perfScene.js'))
  console.log(await page.evaluate(openWalk))
  for (const { name, pose } of views.filter((v) => chosen.includes(v.name))) {
    const rows = await page.evaluate(
      async ({ pose: [x, z, y, yaw, pitch], pixels, frames, rounds }) => {
        const { meshes } = await import('/tools/perfScene.js')
        const gl = document.querySelector('#view').getContext('webgl2')
        const pixel = new Uint8Array(4)
        const median = (list) => list.sort((a, b) => a - b)[list.length >> 1]
        let step = 0
        const frame = (share, turn = step % 2 ? 0.04 : -0.04) => {
          step++
          window.renderProbe.walkPixels = pixels * share
          window.draw({ x, z, y, yaw: yaw + turn, pitch }, step * 33)
        }
        const run = ({ hide, share = 1, samples = 4, keep = 1, still = false }) => {
          window.samples = samples
          // Another size makes the targets again, with these samples.
          if (samples !== 4) share *= 0.98
          frame(share)
          const masks = hide ? meshes().filter((m) => hide.test(m.kind)) : []
          for (const m of masks) m.mesh.layers.mask = 0
          frame(share)
          const taken = [],
            cpu = []
          window.keep = keep
          if (still) frame(share, 0)
          for (let i = 0; i < frames; i++) {
            const began = performance.now()
            frame(share, still ? 0 : undefined)
            cpu.push(performance.now() - began)
            gl.finish()
            gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
            taken.push(performance.now() - began)
          }
          const triangles = window.meter.triangles
          for (const m of masks) m.mesh.layers.mask = m.mask
          window.samples = 4
          window.keep = 1
          return [median(taken), triangles / 1e6, median(cpu)]
        }
        const kinds = {
          'whole frame': {},
          'standing still': { still: true },
          'no draws': { keep: 0 },
          'one triangle a draw': { keep: 1e-9 },
          'half the triangles of each draw': { keep: 0.5 },
          'a fiftieth of the pixels': { share: 1 / 50 },
          'half the pixels': { share: 1 / 2 },
          'no more than one sample': { samples: 0 },
          'without leaves of trees': { hide: /^tree-leaf/ },
          'without any planting': { hide: /Bedding|^tree-|^plant-/ },
          'without anything else': { hide: /^(?!.*(Bedding|tree-|plant-))/ },
          'nothing but sky and screen passes': { hide: /./ },
        }
        const taken = Object.fromEntries(Object.keys(kinds).map((k) => [k, []]))
        for (let r = 0; r < rounds; r++)
          for (const [k, kind] of Object.entries(kinds)) taken[k].push(run(kind))
        return Object.fromEntries(
          Object.entries(taken).map(([k, list]) => {
            const all = list.map((v) => v[0])
            return [
              k,
              {
                ms: +median(all.slice()).toFixed(1),
                'before the card': +median(list.map((v) => v[2])).toFixed(1),
                least: +Math.min(...all).toFixed(1),
                'M triangles': +list[0][1].toFixed(2),
              },
            ]
          }),
        )
      },
      { pose, pixels: gpu ? 2400000 : 200000, frames: gpu ? 6 : 1, rounds: gpu ? 5 : 1 },
    )
    console.log(name)
    console.table(rows)
  }
} finally {
  await browser.close()
  await server.close()
}
