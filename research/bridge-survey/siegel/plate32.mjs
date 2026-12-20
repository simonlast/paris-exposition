// Private calibration. Supply the unscaled positive locally. No app route,
// catalogue edit or photo upload. Run from the checkout to be measured.
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

const [input, flag] = process.argv.slice(2)
assert(
  input && (!flag || flag === '--check'),
  'usage: node plate32.mjs /private/path/fig7.png [--check]',
)
const photo = readFileSync(input)
const mime = photo[0] === 137 ? 'image/png' : 'image/jpeg'
const script = fileURLToPath(new URL('./mirror.py', import.meta.url))
const lens = JSON.parse(execFileSync('python3', [script, '--lens']))
const width = 623,
  height = 814
const dir = '.test/plate32'
mkdirSync(dir, { recursive: true })
const server = await createServer({
  configFile: false,
  cacheDir: dir + '/vite',
  logLevel: 'error',
  server: { host: '127.0.0.1', hmr: false, watch: null },
  plugins: [
    {
      name: 'private-plate32',
      enforce: 'pre',
      transform(code, id) {
        if (id !== resolve('src/world.ts')) return
        assert(code.includes('return draw\n'), 'world factory changed')
        return code.replace(
          'return draw\n',
          'return { draw, camera, scene, T, panes: [finishes.secondaryGlass, finishes.glass.siegel.material] }\n',
        )
      },
    },
  ],
})
let browser
try {
  await server.listen()
  const base = server.resolvedUrls.local[0]
  browser = await chromium.launch({ channel: 'chrome' })
  const p = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.route('**/*', (route) => {
    const u = route.request().url()
    if (u === base)
      return route.fulfill({
        contentType: 'text/html',
        body: '<body style="margin:0"><canvas style="width:100vw;height:100vh"></canvas></body>',
      })
    return u.startsWith(base) || u.startsWith('data:') || u.startsWith('blob:')
      ? route.continue()
      : route.abort()
  })
  await p.goto(base)
  const result = await p.evaluate(
    async ({ data, width, height, lens }) => {
      const ref = new Image()
      ref.src = data
      await ref.decode()
      if (ref.width !== width || ref.height !== height)
        throw Error('Supply uncropped 623 × 814 figure 7, upright positive')
      const canvas = document.querySelector('canvas')
      const { world } = await import('/src/world.ts')
      const { draw, camera, scene, T, panes } = await world(canvas)
      draw({ ...lens, y: lens.eye }, 0, { ...lens, id: 'Herbst-32' })
      const frame = canvas.toDataURL()
      const pair = document.createElement('canvas')
      pair.width = width * 2
      pair.height = height
      const ctx = pair.getContext('2d')
      ctx.drawImage(ref, 0, 0)
      ctx.drawImage(canvas, width, 0)
      const pixels = ctx.getImageData(width, 0, width, height).data
      if (!pixels.some((v, i) => i % 4 === 1 && v > 60)) throw Error('Empty render')
      const plain = pair.toDataURL()
      const cases = []
      scene.traverseVisible((o) => {
        if (!panes.includes(o.material) || !o.isInstancedMesh || !camera.layers.test(o.layers)) return
        for (let i = 0; i < o.count; i++) {
          const mat = new T.Matrix4()
          o.getMatrixAt(i, mat)
          mat.premultiply(o.matrixWorld)
          const { x, z } = new T.Vector3().setFromMatrixPosition(mat)
          if (x > -11 && x < -8.65 && z > 17.6 && z < 22) cases.push(mat)
        }
      })
      if (cases.length !== 3) throw Error('Expecting three Siegel glass panes, found ' + cases.length)
      cases.sort((a, b) => b.elements[14] - a.elements[14])
      const controls = []
      function check(label, m, x, y, u, v) {
        const p = new T.Vector3(x, y, 0).applyMatrix4(m).project(camera)
        const a = ((1 + p.x) * width) / 2,
          b = ((1 - p.y) * height) / 2
        const dx = a - u,
          dy = b - v
        controls.push({ label, u, v, x: a, y: b, dx, dy, err: Math.hypot(dx, dy) })
        for (const offset of [0, width]) {
          ctx.strokeStyle = '#ff9933'
          ctx.beginPath()
          ctx.arc(u + offset, v, 4, 0, 2 * Math.PI)
          ctx.stroke()
          ctx.strokeStyle = '#32ffff'
          ctx.beginPath()
          ctx.moveTo(u + offset, v)
          ctx.lineTo(a + offset, b)
          ctx.stroke()
          ctx.fillStyle = '#32ffff'
          ctx.fillRect(a + offset - 1.5, b - 1.5, 3, 3)
        }
      }
      const [left, rear, right] = cases
      // Corners refer to the inside of each frame. The rear sill hides
      // ~3 cm of glass, so the observed baseline is slightly higher.
      check('left TL', left, -0.5, 0.5, 106, 404)
      check('left BR', left, 0.5, -0.5, 146, 537)
      check('right TL', right, -0.5, 0.5, 487, 402)
      check('right BR', right, 0.5, -0.5, 526, 537)
      check('rear BL', rear, -0.5, -0.5, 187, 663)
      check('rear BR', rear, 0.5, -0.5, 455, 663)
      return { controls, frame, plain, marked: pair.toDataURL() }
    },
    { width, height, lens, data: 'data:' + mime + ';base64,' + photo.toString('base64') },
  )
  assert.deepEqual(errors, [])
  const { controls, ...images } = result
  const rms = Math.sqrt(controls.reduce((a, c) => a + c.err * c.err, 0) / controls.length)
  const max = Math.max(...controls.map((c) => c.err))
  assert(Number.isFinite(rms))
  for (const [key, data] of Object.entries(images))
    writeFileSync(dir + '/' + key + '.png', Buffer.from(data.split(',')[1], 'base64'))
  const report = { width, height, lens, controls, rms, max }
  writeFileSync(dir + '/residuals.json', JSON.stringify(report, null, 2) + '\n')
  console.log(JSON.stringify(report, (_, v) => (typeof v === 'number' ? +v.toFixed(2) : v), 2))
  if (flag === '--check')
    assert(max < 12, 'Unregistered candidate. A calibration corner misses by ' + max.toFixed(1) + ' px')
} finally {
  await browser?.close()
  await server.close()
}
