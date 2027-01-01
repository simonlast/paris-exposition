// node tools/sculpture/alone.mjs lambert-mother out.jpg [turn/distance/eye/aim/fov ...]
//
// One statue by itself with a sun and a sky, in about four seconds. It uses the
// real stone from src/kit/sculpture.ts, so grain and weathering can be tuned here
// before the much slower view in the garden. Heights are above the statue's foot.
import { writeFileSync } from 'node:fs'
import { createServer } from 'vite'
import { chromium } from 'playwright'

const [cast, out, ...turns] = process.argv.slice(2)
if (!out) throw Error('Give a cast and a picture to write')
const views = (
  turns.length ? turns : ['330/3/.9/.85/36', '0/3/.9/.85/36', '90/3/.9/.85/36', '180/3/.9/.85/36']
).map((t) => t.split('/').map(Number))
const server = await createServer({ server: { host: '127.0.0.1', port: 4456 }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const page = await browser.newPage()
page.on('pageerror', (e) => console.error(e.message))
page.on('console', (m) => m.type() === 'error' && console.error(m.text().slice(0, 900)))
await page.addInitScript(() => (globalThis.drawResting = true))
await page.route('**/bare.html', (r) =>
  r.fulfill({ contentType: 'text/html', body: '<!doctype html><canvas></canvas>' }),
)
await page.goto(server.resolvedUrls.local[0] + 'bare.html')
const picture = await page.evaluate(
  async ({ cast, views }) => {
    const T = await import('/@id/three')
    const { sculpture, loadSculpture } = await import('/src/kit/sculpture.ts')
    const { sites } = await import('/src/kit/sculptureSites.ts')
    const { closeCity } = await import('/src/kit/kit.ts')
    const site = sites.find((s) => s.cast === cast)
    if (!site) throw Error('No statue ' + cast)
    const size = 700
    const r = new T.WebGLRenderer({
      canvas: document.querySelector('canvas'),
      antialias: true,
      preserveDrawingBuffer: true,
    })
    r.setSize(size * views.length, size)
    r.toneMapping = T.ACESFilmicToneMapping
    r.shadowMap.enabled = true
    r.autoClear = false
    r.setScissorTest(true)
    const scene = new T.Scene()
    scene.background = new T.Color(0x8fa9c4)
    sculpture(scene, await loadSculpture())
    for (const o of scene.children) if (o.isGroup && o.name !== site.name) o.visible = false
    const at = new T.Vector3(site.x, site.y, site.z)
    const sun = new T.DirectionalLight(0xfff0d8, 3.6)
    // Turns and sun are counted from the way the statue faces.
    const front = (site.facing * Math.PI) / 180
    sun.position.copy(at).add(new T.Vector3(-6, 9, 7).applyAxisAngle(new T.Vector3(0, 1, 0), front))
    sun.target.position.copy(at).y += 0.8
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2 })
    sun.shadow.camera.layers.enableAll()
    scene.add(sun, sun.target, new T.HemisphereLight(0xb8d0ee, 0x8a8068, 1.3))
    views.forEach(([turn, away, eye, aim, fov], i) => {
      const c = new T.PerspectiveCamera(fov, 1, 0.05, 400)
      c.layers.enable(closeCity)
      const a = (turn * Math.PI) / 180 + front
      c.position.copy(at).add(new T.Vector3(away * Math.sin(a), eye, away * Math.cos(a)))
      c.lookAt(at.x, at.y + aim, at.z)
      r.setViewport(i * size, 0, size, size)
      r.setScissor(i * size, 0, size, size)
      scene.updateMatrixWorld()
      r.render(scene, c)
    })
    return r.domElement.toDataURL('image/jpeg', 0.93).split(',')[1]
  },
  { cast, views },
)
writeFileSync(out, Buffer.from(picture, 'base64'))
await browser.close()
await server.close()
process.exit(0)
