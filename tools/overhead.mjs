// Draw the small overhead picture of the site from the scene itself.
// Run it after changes that show from above: node tools/overhead.mjs
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { writeFileSync } from 'node:fs'

// Matches `span` in src/main.ts. Metres, north up.
const span = { x: -320, z: -330, w: 700, d: 980 }
const width = 360,
  height = Math.round((width * span.d) / span.w)
const server = await createServer({ server: { host: '127.0.0.1', port: 4299 }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 720, height: (720 * span.d) / span.w } })
  await page.route('**/overhead.html', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<body style="margin:0"><canvas id="view" style="width:100vw;height:100vh;display:block"></canvas>',
    }),
  )
  await page.goto('http://127.0.0.1:4299/overhead.html')
  const url = await page.evaluate(
    async ({ span, width, height }) => {
      const { world } = await import('/src/world.ts')
      const canvas = document.getElementById('view')
      const draw = await world(canvas)
      // A long lens from high up, so that walls barely lean.
      const y = 1900
      const pose = { x: span.x + span.w / 2, z: span.z + span.d / 2, y, yaw: 0, pitch: -89.9 }
      const lens = { ...pose, id: 'overhead', eye: y, shift: 0, near: 1000 }
      lens.fov = (2 * Math.atan(span.d / 2 / y) * 180) / Math.PI
      lens.aspect = span.w / span.d
      draw(pose, 0, lens)
      draw(pose, 0, lens)
      const small = document.createElement('canvas')
      small.width = width
      small.height = height
      const ctx = small.getContext('2d')
      ctx.imageSmoothingQuality = 'high'
      // The haze of two kilometres of air flattens the picture. Undo it.
      ctx.filter = 'contrast(1.45) saturate(1.5) brightness(0.92)'
      ctx.drawImage(canvas, 0, 0, width, height)
      return small.toDataURL('image/jpeg', 0.86)
    },
    { span, width, height },
  )
  writeFileSync('public/ground/overhead.jpg', Buffer.from(url.split(',')[1], 'base64'))
} finally {
  await browser.close()
  await server.close()
}
