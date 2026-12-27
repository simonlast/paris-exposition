// Where the first view goes. Drains the graphics card after every upload and
// draw of the first frame and adds up the time by kind, then lists the slowest.
// node tools/firstView.mjs [--gpu]
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { existsSync } from 'node:fs'

const gpu = process.argv.includes('--gpu')
const local = '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  ...(gpu ? { channel: 'chromium' } : {}),
  ...(existsSync(local) ? { executablePath: local } : {}),
  args: gpu
    ? ['--use-angle=metal', '--ignore-gpu-blocklist']
    : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const server = await createServer({
  cacheDir: '.test/perf/vite-first',
  logLevel: 'error',
  server: { host: '127.0.0.1', hmr: false, watch: null },
})
await server.listen()
try {
  // The second page finds compiled shaders in the browser's cache, as a return visit does.
  for (const visit of gpu ? ['new browser', 'again'] : ['new browser']) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    page.setDefaultTimeout(600000)
    page.on('pageerror', (e) => console.error(e.message))
    await page.addInitScript(() => {
      const gl = WebGL2RenderingContext.prototype
      const read = gl.readPixels,
        parameter = gl.getParameter,
        bind = gl.bindFramebuffer
      const pixel = new Uint8Array(4)
      const drain = (g) => {
        // Reading the canvas alone would not wait for work in another target.
        g.finish()
        const bound = parameter.call(g, g.READ_FRAMEBUFFER_BINDING)
        bind.call(g, g.READ_FRAMEBUFFER, null)
        read.call(g, 0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, pixel)
        bind.call(g, g.READ_FRAMEBUFFER, bound)
      }
      let stage = 'start',
        program,
        target
      const drawn = new Map()
      window.log = undefined
      const open = []
      window.renderProbe = {
        begin(name) {
          open.push(stage)
          stage = name
        },
        end() {
          stage = open.pop()
        },
        frame() {},
        present() {},
      }
      const kinds = {
        upload: [
          'texStorage2D',
          'texStorage3D',
          'texImage2D',
          'texImage3D',
          'texSubImage2D',
          'texSubImage3D',
          'compressedTexSubImage2D',
          'compressedTexImage2D',
          'compressedTexSubImage3D',
        ],
        mipmaps: ['generateMipmap'],
        buffer: ['bufferData', 'bufferSubData'],
        draw: [
          'drawElements',
          'drawArrays',
          'drawElementsInstanced',
          'drawArraysInstanced',
          'multiDrawElementsInstancedWEBGL',
        ],
        resolve: ['blitFramebuffer'],
        lookup: [
          'getProgramParameter',
          'getUniformLocation',
          'getActiveUniform',
          'getAttribLocation',
          'getActiveAttrib',
          'getProgramInfoLog',
        ],
      }
      const link = gl.useProgram
      gl.useProgram = function (p) {
        program = p
        link.call(this, p)
      }
      gl.bindFramebuffer = function (at, f) {
        if (at !== this.READ_FRAMEBUFFER) target = f
        bind.call(this, at, f)
      }
      // Joined parts are drawn by an extension. Its calls act on the context.
      const extension = gl.getExtension
      gl.getExtension = function (wanted) {
        const found = extension.call(this, wanted)
        if (wanted !== 'WEBGL_multi_draw' || !found) return found
        joinedDraw.inner ??= found
        return {
          multiDrawElementsInstancedWEBGL: (...args) => this.multiDrawElementsInstancedWEBGL(...args),
        }
      }
      gl.multiDrawElementsInstancedWEBGL = function (...args) {
        return joinedDraw.inner.multiDrawElementsInstancedWEBGL(...args)
      }
      const joinedDraw = gl.multiDrawElementsInstancedWEBGL
      let serial = 0
      const id = (o) => (o ? (o.serial ??= ++serial) : 0)
      for (const [kind, names] of Object.entries(kinds))
        for (const name of names) {
          const call = gl[name]
          gl[name] = function (...args) {
            if (!window.log) {
              if (kind === 'draw') drawn.set(id(program) + '/' + id(target), true)
              return call.apply(this, args)
            }
            const start = performance.now()
            const result = call.apply(this, args)
            if (kind !== 'lookup') drain(this)
            const ms = performance.now() - start
            let label = kind,
              what = name
            if (kind === 'draw') {
              const own = [...drawn.keys()].some((k) => k.startsWith(id(program) + '/'))
              const here = drawn.has(id(program) + '/' + id(target))
              label = here
                ? 'draw, ready'
                : own
                  ? 'draw, first in this target'
                  : 'draw, first of its program'
              drawn.set(id(program) + '/' + id(target), true)
              what =
                (window.current ?? '?') +
                ' · ' +
                (name.endsWith('Instanced') ? args.at(-1) + ' × ' : '') +
                (name.startsWith('multi')
                  ? args.at(-1) + ' pieces'
                  : args[name.startsWith('drawElements') ? 1 : 2])
            } else if (kind === 'upload')
              what =
                name +
                ' ' +
                args
                  .filter((a) => typeof a === 'number')
                  .slice(0, 9)
                  .join(',')
            window.log.push([stage, label, what, ms])
            return result
          }
        }
    })
    await page.route('**/first.html', (r) =>
      r.fulfill({
        contentType: 'text/html',
        body: '<body style="margin:0"><canvas id="view" style="width:1440px;height:900px"></canvas></body>',
      }),
    )
    await page.goto(server.resolvedUrls.local[0] + 'first.html')
    await page.evaluate(() => import('/tools/perfScene.js'))
    const { log, total } = await page.evaluate(async () => {
      const { world } = await import('/src/app/world.ts')
      const { parts } = await import('/tools/perfScene.js')
      const view = { x: 0, z: 55, y: 1.62, yaw: 0, pitch: 3 }
      const draw = await world(document.querySelector('#view'), undefined, undefined, view)
      for (const { meshes } of Object.values(parts()))
        for (const o of meshes) {
          let own = o.onBeforeRender
          const m = Array.isArray(o.material) ? o.material[0] : o.material
          const label = [
            o.name || o.geometry.name,
            m.name,
            m.customProgramCacheKey().split('}').at(-1).slice(0, 60),
          ]
            .filter(Boolean)
            .join(' ')
          Object.defineProperty(o, 'onBeforeRender', {
            configurable: true,
            get: () =>
              function (...args) {
                window.current = label
                return own.apply(this, args)
              },
            set: (f) => (own = f),
          })
        }
      window.log = []
      const start = performance.now()
      draw(view, 0)
      const total = performance.now() - start
      return { log: window.log, total }
    })
    console.log(`${visit}: ${Math.round(total)} ms with the card drained after every step`)
    const sums = {}
    for (const [stage, kind, , ms] of log) {
      const row = (sums[stage + ' / ' + kind] ??= { count: 0, ms: 0 })
      row.count++
      row.ms += ms
    }
    for (const row of Object.values(sums)) row.ms = Math.round(row.ms)
    console.table(sums)
    console.table(
      log
        .sort((a, b) => b[3] - a[3])
        .slice(0, 45)
        .map(([stage, kind, what, ms]) => ({
          ms: Math.round(ms),
          stage,
          kind,
          what: what.slice(0, 110),
        })),
    )
    await page.close()
  }
} finally {
  await browser.close()
  await server.close()
}
