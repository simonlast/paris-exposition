// Exercise the real match controls. Capture each submitted main camera,
// including the first frame after a change even if it is immediately replaced.
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { chromium } from 'playwright'

const server = await createServer({
  root: process.env.DEPTH_ROOT || '.',
  server: { host: '127.0.0.1', port: 4217 },
  logLevel: 'error',
  plugins: [
    {
      name: 'submitted-camera',
      enforce: 'pre',
      transform(code, id) {
        if (!id.split('?')[0].endsWith('/src/app/world.ts')) return
        const hook = 'markers?.(camera)'
        assert.ok(code.includes(hook))
        return code.replace(
          hook,
          `{
        const p=camera.projectionMatrix.elements, inv=camera.projectionMatrixInverse.elements
        window.film.push({id:lens?.id||'walk',near:camera.near,far:camera.far,
          projected:p[14]/(p[10]-1),unprojected:(inv[10]-inv[14])/(inv[15]-inv[11]),
          shift:p[9], view:camera.view?.enabled||false})
      }
      ` + hook,
        )
      },
    },
  ],
})
const browser = await chromium.launch({ channel: 'chrome' })
try {
  await server.listen()
  const page = await browser.newPage({ viewport: { width: 1360, height: 850 }, reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 300))
  })
  await page.addInitScript(() => {
    window.film = []
  })
  const url = server.resolvedUrls.local[0] + '#1,0,0,1.72,0,0,0,-1,explore&match='
  const reached = (id) => page.waitForFunction((name) => window.film.at(-1)?.id === name, id)
  await page.goto(url + '751')
  await reached('751')
  await page.click('#closePair')
  await page.click('#closePhoto')
  await reached('walk')
  await page.evaluate(
    (hash) => {
      location.hash = hash
    },
    new URL(url + 'A73764X').hash,
  )
  await reached('A73764X')
  await page.click('#closePair')
  await page.click('#closePhoto')
  await page.keyboard.down('w')
  try {
    await reached('walk')
  } finally {
    await page.keyboard.up('w')
  }
  const frames = await page.evaluate(() => window.film)
  const route = frames.map((f) => f.id).filter((id, i) => !i || frames[i - 1].id !== id)
  assert.deepEqual(route, ['751', 'walk', 'A73764X', 'walk'])
  for (const f of frames) {
    const near = f.id === 'walk' ? 0.12 : 4
    assert.equal(f.near, near, f.id)
    assert.equal(f.far, 2500)
    assert.ok(
      Math.abs(f.projected - near) < 1e-8 && Math.abs(f.unprojected - near) < 1e-8,
      'Stale matrix ' + JSON.stringify(f),
    )
    assert.ok(!f.view)
    if (f.id === 'walk') assert.equal(Math.abs(f.shift), 0)
  }
  assert.deepEqual(errors, [])
  console.log(route.join(' → '), frames.length, 'camera frames including first submissions passed')
} finally {
  await browser.close()
  await server.close()
}
