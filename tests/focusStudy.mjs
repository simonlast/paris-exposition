// Offline finite-aperture reference. Every ray sample renders the full 3D world.
// Keep the plane of focus fixed in screen space as the lens sample moves.
// This is intentionally too expensive to run on a walk.
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { writeFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'

const out = process.env.QA_DIR || '.test/focus'
mkdirSync(out, { recursive: true })
const server = await createServer({
  cacheDir: out + '/vite',
  server: { host: '127.0.0.1', hmr: false, watch: null },
  plugins: [
    {
      name: 'finite-aperture',
      enforce: 'pre',
      transform(src, id) {
        if (!id.endsWith('/src/world.ts')) return
        const line = 'const nearStreet ='
        assert.equal(src.split(line).length, 2)
        return src.replace(
          line,
          `
    if (window.sample) {
      const [x,y,d] = window.sample
      camera.rotation.set(v.pitch*rad,-v.yaw*rad,0,'YXZ')
      camera.translateX(x)
      camera.translateY(y)
      const p=camera.projectionMatrix.elements
      p[8]-=p[0]*x/d
      p[9]-=p[5]*y/d
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
      const u=(p[0]*(-x)/d-p[8])*canvas.width
      const w=(p[5]*(-y)/d-p[9])*canvas.height
      if(Math.abs(u)+Math.abs(w)>1e-6)throw Error('Focus plane drift')
    }
    ` + line,
        )
      },
    },
  ],
})
const browser = await chromium.launch({ channel: 'chrome' })
try {
  await server.listen()
  const page = await browser.newPage({ viewport: { width: 1440, height: 932 }, deviceScaleFactor: 2 })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.route('**/focus.html', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<body style="margin:0"><canvas style="width:100vw;height:100vh"></canvas></body>',
    }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'focus.html')
  await page.evaluate(async () => {
    window.draw = await (await import('/src/world.ts')).world(document.querySelector('canvas'))
  })
  for (const [key, x, z, yaw, pitch, d] of [
    ['avenue', 0, 10, 0, 4, 6],
    ['window', 10.1, -4.1, 43, 5, 1.45],
    ['rail', 19, 43, 88, -21, 25],
  ]) {
    for (const diameter of [0, 0.003, 0.012]) {
      const result = await page.evaluate(
        ({ view, d, diameter }) => {
          const canvas = document.querySelector('canvas')
          const gl = canvas.getContext('webgl2')
          window.sample = null
          window.draw(view, 0)
          const w = canvas.width,
            h = canvas.height
          const pixels = new Uint8Array(w * h * 4)
          const sum = new Float32Array(pixels.length)
          const decode = Float32Array.from({ length: 256 }, (_, i) =>
            i < 11 ? i / 3294.6 : ((i / 255 + 0.055) / 1.055) ** 2.4,
          )
          const n = diameter === 0 ? 1 : 32
          for (let j = 0; j < n; j++) {
            const r = 0.5 * diameter * Math.sqrt(((j >> 1) + 0.5) / Math.ceil(n / 2))
            const a = (j >> 1) * 2.3999632297 + (j % 2) * Math.PI
            window.sample = [r * Math.cos(a), r * Math.sin(a), d]
            window.draw(view, 0)
            gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
            if (gl.getError()) throw Error('GL')
            for (let i = 0; i < pixels.length; i++) sum[i] += decode[pixels[i]]
          }
          const picture = document.createElement('canvas')
          picture.width = w
          picture.height = h
          const context = picture.getContext('2d')
          const image = context.createImageData(w, h)
          for (let y = 0; y < h; y++)
            for (let i = 0; i < w * 4; i++) {
              const c = sum[(h - 1 - y) * w * 4 + i] / n
              image.data[y * w * 4 + i] =
                255 * (c < 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)
            }
          context.putImageData(image, 0, 0)
          return { w, h, encoded: picture.toDataURL().split(',')[1] }
        },
        { view: { x, z, y: 1.72, yaw, pitch }, diameter, d },
      )
      assert.ok(result.encoded.length > 10000)
      console.log(
        key,
        diameter,
        result.w,
        result.h,
        'infinity blur diameter px',
        (((result.h * 0.5) / Math.tan((55 * Math.PI) / 360)) * diameter) / d,
      )
      writeFileSync(
        out + '/' + key + '-' + Math.round(1000 * diameter) + '.png',
        Buffer.from(result.encoded, 'base64'),
      )
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
