// Draws photographs with the page and notes for every dot how far it is, whether it is a leaf
// and how the page shades that leaf. trace.py starts its rays from there.
//   node tools/light/plate/draw.mjs <folder> <id> … [--size=1400] [--gpu] [--part=0/18]
import { mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { comparisonViews } from '../../../src/matches.ts'

const args = process.argv.slice(2)
const option = (name, fallback) =>
  args.find((a) => a.startsWith('--' + name + '='))?.slice(name.length + 3) ?? fallback
const [folder, ...named] = args.filter((a) => !a.startsWith('--'))
// Neighbours go together, as they share most of what has to be loaded.
const [part, parts] = option('part', '0/1').split('/').map(Number)
const ids = named.length
  ? named
  : [...comparisonViews]
      .sort((a, b) => a.z - b.z)
      .map((m) => m.id)
      .filter((_, i, all) => Math.floor((i * parts) / all.length) === part)
const size = Number(option('size', 1400))
mkdirSync(folder, { recursive: true })

const server = await createServer({
  logLevel: 'silent',
  server: { port: 5360, host: '127.0.0.1', hmr: false, ws: false, watch: null },
  cacheDir: join(tmpdir(), 'plate-draw'),
})
await server.listen()
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: args.includes('--gpu')
    ? ['--use-angle=metal', '--ignore-gpu-blocklist']
    : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const page = await browser.newPage({ viewport: { width: size, height: size } })
page.setDefaultTimeout(1200000)
page.on('pageerror', (e) => console.error(e.message))
// The page keeps its buffers to itself, so these lines hand them out.
const patches = [
  [
    'src/renderer/contact.ts',
    'renderer.render(quad, screen)',
    'renderer.render(quad, screen);globalThis.drawn={renderer,target,shade,quad,screen}',
  ],
  ['src/world.ts', 'const stops = lens', 'globalThis.air=air;const stops = lens'],
  // The light that is there already must not get in the way.
  ['src/lightPlates.ts', 'export function lightPlate(id) {', 'export function lightPlate(id) {return;'],
]
for (const [file, from, to] of patches)
  await page.route(
    (u) => u.pathname.endsWith(file),
    async (r) => {
      const answer = await r.fetch()
      const text = await answer.text()
      if (!text.includes(from)) throw new Error('nothing to hand out in ' + file)
      await r.fulfill({ response: answer, body: text.replace(from, to) })
    },
  )
await page.addInitScript(() => {
  window.asked = window.busy = 0
  for (const name of ['fetch', 'createImageBitmap']) {
    const plain = window[name].bind(window)
    window[name] = (...a) => {
      window.asked++
      window.busy++
      return plain(...a).finally(() => window.busy--)
    }
  }
})
const settled = async () => {
  await page.waitForLoadState('networkidle')
  for (let calm = 0; calm < 3;) {
    await page.waitForTimeout(150)
    calm = (await page.evaluate(() => window.busy)) > 0 ? 0 : calm + 1
  }
}
const url = server.resolvedUrls.local[0] + 'plate.html'
await page.route(url, (r) =>
  r.fulfill({ contentType: 'text/html', body: '<canvas id="view" style="display:block"></canvas>' }),
)
await page.goto(url)
await page.evaluate(async () => {
  const { start } = await import('/tools/locatePage.js')
  window.locate = await start(document.querySelector('#view'))
})
await settled()
const said = () => Math.round(process.uptime()) + ' s'
console.log('open', said())
for (const id of ids) {
  const view = { ...comparisonViews.find((m) => m.id === id), flat: true }
  const draw = () => page.evaluate(([v, l]) => void window.locate(v, l), [view, size])
  for (let before = -1, n = 0; n < 4; n++) {
    await draw()
    await settled()
    const now = await page.evaluate(() => window.asked)
    if (now === before) break
    before = now
  }
  const parts = {}
  for (const [name, smoke, which] of [
    ['full', 0, 'target'],
    ['far', 0, 'shade'],
    ['paint', -1, 'target'],
  ]) {
    parts[name] = await page.evaluate(
      ([smoke, which, v, l]) => {
        const { smoke: air } = globalThis.air.uniforms
        const was = air.value
        air.value = smoke
        window.locate(v, l)
        air.value = was
        const { renderer, quad, screen, ...maps } = globalThis.drawn
        const map = maps[which]
        const { width: w, height: h } = map
        const copy = (globalThis.copy ??= Object.assign(
          new quad.constructor(
            quad.geometry,
            new quad.material.constructor({
              uniforms: { a: { value: null } },
              depthTest: false,
              depthWrite: false,
              vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
              fragmentShader:
                'uniform sampler2D a;void main(){gl_FragColor=texelFetch(a,ivec2(gl_FragCoord.xy),0);}',
            }),
          ),
          { frustumCulled: false },
        ))
        const out = new map.constructor(w, h, { type: 1015, depthBuffer: false })
        copy.material.uniforms.a.value = map.texture
        renderer.setRenderTarget(out)
        renderer.render(copy, screen)
        const all = new Float32Array(w * h * 4)
        renderer.readRenderTargetPixels(out, 0, 0, w, h, all)
        renderer.setRenderTarget(null)
        out.dispose()
        const bytes = new Uint8Array(all.buffer)
        const text = []
        for (let i = 0; i < bytes.length; i += 24576)
          text.push(btoa(String.fromCharCode(...bytes.subarray(i, i + 24576))))
        return { w, h, ray: map.ray, text: text.join('') }
      },
      [smoke, which, view, size],
    )
  }
  const { w, h } = parts.far
  const of = (name) => new Float32Array(Buffer.from(parts[name].text, 'base64').buffer)
  const full = of('full'),
    far = of('far'),
    paint = of('paint')
  // Top row first: one over the distance along the view, and for a leaf the page's own shading.
  const out = new Float32Array(w * h * 2)
  const grey = (a, i) => 0.2126 * a[i] + 0.7152 * a[i + 1] + 0.0722 * a[i + 2]
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = 4 * ((h - 1 - y) * w + x),
        o = 2 * (y * w + x)
      const leaf = paint[i + 1] > paint[i] * 1.04 && paint[i + 1] > paint[i + 2] * 1.25
      out[o] = far[i + 1]
      out[o + 1] = leaf ? grey(full, i) / Math.max(grey(paint, i), 0.01) : -1
    }
  writeFileSync(join(folder, id + '.dots'), Buffer.from(out.buffer))
  const { fov, shift = 0 } = view
  const tall = 2 * Math.tan((fov * Math.PI) / 360)
  writeFileSync(
    join(folder, id + '.json'),
    JSON.stringify({ w, h, ray: [(tall * w) / h, tall, (-tall * w) / h / 2, -tall / 2 + shift * tall] }),
  )
  console.log(id, w, h, said())
}
await browser.close()
await server.close()
