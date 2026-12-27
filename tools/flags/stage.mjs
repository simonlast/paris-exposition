// node tools/flags/stage.mjs out.jpg kind design [seconds/turn/distance/height/fov/sun ...]
//
// Flags by themselves with a pole, a sun and a sky, in a few seconds, with the
// finish and the movement of the real scene. The sun is counted from the camera.
// FILM=dir writes a run of frames 1/15 s apart instead, from the first view.
import { mkdirSync, writeFileSync } from 'node:fs'
import { createServer } from 'vite'
import { chromium } from 'playwright'

const [out, kind, design, ...given] = process.argv.slice(2)
if (!design) throw Error('Give a picture to write, a kind and a design')
const views = (
  given.length ? given : ['0/0/16/0/36/40', '0/60/16/0/36/40', '3/0/16/0/36/200', '6/180/5/-3/36/120']
).map((t) => t.split('/').map(Number))
const film = process.env.FILM
const server = await createServer({
  server: { host: '127.0.0.1', port: +(process.env.PORT ?? 4457), hmr: false, watch: null },
  logLevel: 'error',
})
await server.listen()
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const page = await browser.newPage()
page.on('pageerror', (e) => console.error(e.message))
page.on('console', (m) => m.type() === 'error' && console.error(m.text().slice(0, 1500)))
await page.route('**/bare.html', (r) =>
  r.fulfill({ contentType: 'text/html', body: '<!doctype html><canvas></canvas>' }),
)
await page.goto(server.resolvedUrls.local[0] + 'bare.html')
await page.evaluate(
  async ({ kind, design, columns, size }) => {
    const T = await import('/@id/three')
    const { loadCloth } = await import('/src/kit/flags/cloth.ts')
    const { fly, hoistFlags } = await import('/src/kit/flags/index.ts')
    await loadCloth()
    const r = new T.WebGLRenderer({
      canvas: document.querySelector('canvas'),
      antialias: true,
      preserveDrawingBuffer: true,
    })
    r.setSize(size * columns, size)
    r.toneMapping = T.ACESFilmicToneMapping
    r.shadowMap.enabled = true
    r.autoClear = false
    r.setScissorTest(true)
    const scene = new T.Scene()
    scene.background = new T.Color(0x9fb4cc)
    fly(kind, design, [0, 0, 0], { bearing: 0 })
    const advance = hoistFlags(scene)
    const [flag] = scene.children
    const pole = new T.Mesh(
      new T.CylinderGeometry(0.05, 0.075, 15, 20),
      new T.MeshStandardMaterial({ color: 0xe9e6de, roughness: 0.6 }),
    )
    pole.position.y = -6.6
    pole.castShadow = pole.receiveShadow = true
    scene.add(pole, new T.HemisphereLight(0xc4d6ee, 0x9a8f7c, 1.6))
    const sun = new T.DirectionalLight(0xfff0d8, 3.6)
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    sun.shadow.bias = -0.0008
    sun.shadow.normalBias = 0.03
    Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 60 })
    scene.add(sun, sun.target)
    sun.target.position.set(1, -4, 0)
    window.draw = (views) => {
      views.forEach(([seconds, turn, distance, height, fov, light = 40], k) => {
        const a = (turn * Math.PI) / 180,
          b = a + (light * Math.PI) / 180
        const camera = new T.PerspectiveCamera(fov, 1, 0.05, 300)
        const mid = window.mid ?? [0.6, -3.8]
        camera.position.set(mid[0] + Math.sin(a) * distance, height + mid[1], Math.cos(a) * distance)
        camera.lookAt(mid[0], distance < 9 ? height + mid[1] : mid[1], 0)
        sun.position.set(1 + 20 * Math.sin(b), 14, 20 * Math.cos(b))
        advance(0, camera.position)
        // Straight from the recording, without the waits of the scene.
        const { beat } = flag.geometry.attributes
        beat.setX(0, (seconds * 10) % 288)
        beat.needsUpdate = true
        r.shadowMap.needsUpdate = true
        r.setViewport(k * size, 0, size, size)
        r.setScissor(k * size, 0, size, size)
        r.render(scene, camera)
      })
      return document.querySelector('canvas').toDataURL('image/jpeg', 0.93).split(',')[1]
    }
  },
  { kind, design, columns: film ? 1 : views.length, size: +(process.env.SIZE ?? 700) },
)
if (process.env.MID) await page.evaluate((m) => (window.mid = m), process.env.MID.split(',').map(Number))
if (film) {
  mkdirSync(film, { recursive: true })
  const [first, ...rest] = views[0]
  for (let k = 0; k < +(process.env.FRAMES ?? 90); k++)
    writeFileSync(
      `${film}/${String(k).padStart(4, '0')}.jpg`,
      Buffer.from(await page.evaluate((v) => window.draw([v]), [first + k / 15, ...rest]), 'base64'),
    )
} else writeFileSync(out, Buffer.from(await page.evaluate((v) => window.draw(v), views), 'base64'))
await browser.close()
await server.close()
process.exit()
