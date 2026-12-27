// What our own code costs for a frame of many draws, and where it goes. The card has
// next to nothing to do. Not of the fair, and only good for comparing two states of the
// code on the same quiet machine.
// node tests/marquetry/calls.mjs [--webgl] [--top=20]
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { existsSync } from 'node:fs'

const args = process.argv.slice(2)
const top = +(args.find((a) => a.startsWith('--top='))?.slice(6) ?? 20)
const local = '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  ...(existsSync(local) ? { executablePath: local } : {}),
  args: [
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--enable-unsafe-webgpu',
    '--enable-features=Vulkan',
    '--use-webgpu-adapter=swiftshader',
  ],
})
const server = await createServer({
  cacheDir: '.test/perf/vite-webgpu',
  logLevel: 'error',
  server: { host: 'localhost', hmr: false, watch: null },
})
await server.listen()
try {
  const page = await browser.newPage()
  page.on('pageerror', (e) => console.log(e.message))
  page.on(
    'console',
    (m) => ['error', 'warning'].includes(m.type()) && console.log(m.text().slice(0, 400)),
  )
  await page.route('**/calls.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Calls</title>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'calls.html')
  await page.evaluate(async (webgl) => {
    const T = await import('/tests/marquetry/three.js')
    const canvas = document.createElement('canvas')
    const over = webgl
      ? undefined
      : await (await import('/src/marquetry/webgpu.ts')).openWebGPU(canvas, { show: false })
    const renderer = new T.WebGLRenderer({ canvas, ...(over ? { context: over.gl } : {}) })
    renderer.setSize(32, 32, false)
    renderer.shadowMap.enabled = true
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(60, 1, 0.1, 200)
    camera.position.set(0, 20, 60)
    camera.lookAt(0, 0, 0)
    const sun = new T.DirectionalLight(0xffffff, 3)
    sun.position.set(20, 40, 10)
    sun.castShadow = true
    sun.shadow.mapSize.set(64, 64)
    for (const side of ['left', 'bottom']) sun.shadow.camera[side] = -40
    for (const side of ['right', 'top']) sun.shadow.camera[side] = 40
    scene.add(sun, new T.AmbientLight(0xffffff, 0.4))
    const picture = (k) => {
      const map = new T.DataTexture(new Uint8Array(16).fill(100 + k), 2, 2)
      map.needsUpdate = true
      return map
    }
    const shapes = [
      new T.BoxGeometry(),
      new T.TetrahedronGeometry(),
      new T.PlaneGeometry(),
      new T.ConeGeometry(1, 1, 4),
    ]
    const surfaces = Array.from(
      { length: 60 },
      (_, k) =>
        new T.MeshStandardMaterial({
          map: picture(k),
          normalMap: k % 2 ? picture(k) : null,
          roughnessMap: k % 3 ? picture(k) : null,
          side: k % 5 ? T.FrontSide : T.DoubleSide,
        }),
    )
    for (let i = 0; i < 1500; i++) {
      const mesh = new T.Mesh(shapes[i % 4], surfaces[(i * 7) % 60])
      mesh.position.set((i % 40) - 20, 0, Math.floor(i / 40) - 19)
      mesh.castShadow = mesh.receiveShadow = true
      scene.add(mesh)
    }
    // Shaders are translated in the background.
    window.frames = async (n) => {
      const list = []
      for (let i = 0; i < n; i++) {
        camera.position.x = Math.sin(i)
        const began = performance.now()
        renderer.render(scene, camera)
        list.push(performance.now() - began)
        if (over) await over.gl.getExtension('MARQUETRY_card').device.queue.onSubmittedWorkDone()
        else renderer.getContext().readPixels(0, 0, 1, 1, 6408, 5121, new Uint8Array(4))
        await new Promise((done) => setTimeout(done))
      }
      return list.sort((a, b) => a - b)[n >> 1]
    }
  }, args.includes('--webgl'))
  await page.evaluate(() => window.frames(60))
  const session = await page.context().newCDPSession(page)
  const own = await page.evaluate(() => window.frames(100))
  await session.send('Profiler.enable')
  await session.send('Profiler.setSamplingInterval', { interval: 200 })
  await session.send('Profiler.start')
  await page.evaluate(() => window.frames(60))
  const { profile } = await session.send('Profiler.stop')
  const self = new Map(),
    byId = new Map(profile.nodes.map((n) => [n.id, n]))
  profile.samples.forEach((id, i) => {
    const { functionName, url, lineNumber } = byId.get(id).callFrame
    const name = `${functionName || '(no name)'} ${url.replace(/.*\//, '').replace(/\?.*/, '')}:${lineNumber + 1}`
    self.set(name, (self.get(name) ?? 0) + (profile.timeDeltas[i + 1] ?? 0) / 60000)
  })
  console.log(`${own.toFixed(2)} ms of our own code a frame, for 3000 draws`)
  for (const [name, ms] of [...self].sort((a, b) => b[1] - a[1]).slice(0, top))
    console.log(ms.toFixed(2).padStart(7), name)
} finally {
  await browser.close()
  await server.close()
}
