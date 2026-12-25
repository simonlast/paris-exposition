import { createServer } from 'vite'
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
import cameras from './poses.json' with { type: 'json' }
const studies = [
  ['h38', 2310, 1075, 228, 282],
  ['mus8', 3760, 3520, 500, 680],
  ['w29', 4340, 2090, 540, 756],
]
const [folder, output] = process.argv.slice(2)
assert.ok(folder && output, 'Supply a scan folder and a separate output folder')
assert.notEqual(resolve(folder), resolve(output), 'Output must not overwrite the scans')
mkdirSync(output, { recursive: true })
const server = await createServer({
  server: { host: '127.0.0.1', watch: null, hmr: false },
  logLevel: 'error',
})
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const p = await browser.newPage({ viewport: { width: 1456, height: 1200 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text().slice(0, 140))
  })
  await p.route('**/stone-study.html', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,"><style>body{display:flex;margin:12px;gap:12px;color:#fff;background:#122624;font:16px system-ui}canvas{display:block;margin-top:8px}</style><div><span></span><canvas id="photo"></canvas></div><div>Reconstruction · Rol 751 light<canvas id="model"></canvas></div>',
    }),
  )
  await p.goto(server.resolvedUrls.local[0] + 'stone-study.html')
  await p.evaluate(async () => {
    const { world } = await import('/src/app/world.ts')
    window.draw = await world(document.getElementById('model'))
  })
  for (const [id, x, y, w, h] of studies) {
    const {
      width,
      height,
      pose: [X, Y, Z, yaw, pitch, roll, fov, shift],
    } = cameras[id]
    await p.route('**/' + id + '.jpg', (r) => r.fulfill({ path: resolve(folder, id + '.jpg') }))
    const clip = await p.evaluate(
      async ({ id, crop, pose }) => {
        const { groundHeight } = await import('/src/world/model.ts')
        const img = new Image()
        img.src = id + '.jpg'
        await img.decode()
        if (img.naturalWidth !== crop.width || img.naturalHeight !== crop.height)
          throw Error('Wrong scan ' + id)
        const a = document.getElementById('photo'),
          b = document.getElementById('model')
        document.querySelector('span').textContent = id + ' · ' + crop.width + ' × ' + crop.height
        a.width = 700
        a.height = Math.round((a.width * crop.h) / crop.w)
        b.style.width = a.width + 'px'
        b.style.height = a.height + 'px'
        a.getContext('2d').drawImage(img, crop.x, crop.y, crop.w, crop.h, 0, 0, a.width, a.height)
        const eye = pose.y - groundHeight(pose.x, pose.z)
        const lens = { ...pose, id: '751', eye, near: 1, shadowTarget: [-23, 57] }
        window.draw(lens, 0, lens, crop)
        return { x: 0, y: 0, width: 1436, height: Math.ceil(b.getBoundingClientRect().bottom) + 12 }
      },
      {
        id,
        crop: { width, height, x, y, w, h },
        pose: { x: X, y: Y, z: Z, yaw, pitch, roll, fov, shift },
      },
    )
    await p.screenshot({ path: output + '/' + id + '.jpg', quality: 98, clip })
    console.log(id, clip)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
