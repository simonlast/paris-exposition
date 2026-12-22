// node tools/sculpture/inplate.mjs CAST PLATE-ID x0,y0,x1,y1 out.jpg [plate.jpg]
//
// A statue through the camera of the photograph that shows it, beside the plate at the same
// scale: the plate, ours, and our outline over the plate. The box is in pixels of a plate
// 2000 wide. Judge proportions here first, before the all-round sheet: the camera is the
// survey's, so a head that is too small shows at once, however steep the view.
// --turn=8 tries another facing, in degrees, without touching the scene.
import { readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { comparisonViews } from '../../src/matches.ts'

const [cast, id, box, out, file = `public/photos/${id}.jpg`] = process.argv
  .slice(2)
  .filter((a) => !a.startsWith('--'))
const turn = Number(process.argv.find((a) => a.startsWith('--turn='))?.slice(7) ?? 0)
if (!out) throw Error('Give a cast, a plate, a box and a picture to write')
const view = comparisonViews.find((m) => m.id === id)
if (!view) throw Error('No surveyed plate ' + id)
const plate = 'data:image/jpeg;base64,' + readFileSync(file).toString('base64')
const server = await createServer({
  server: { host: '127.0.0.1', port: 4900 + (process.pid % 90) },
  logLevel: 'error',
})
await server.listen()
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const page = await browser.newPage()
page.on('pageerror', (e) => console.error(e.message))
await page.addInitScript(() => (globalThis.drawResting = true))
await page.route('**/bare.html', (r) =>
  r.fulfill({ contentType: 'text/html', body: '<!doctype html><canvas></canvas>' }),
)
await page.goto(server.resolvedUrls.local[0] + 'bare.html')
const picture = await page.evaluate(
  async ({ cast, view, box, plate, turn }) => {
    const T = await import('/@id/three')
    const { sculpture, loadSculpture } = await import('/src/sculpture.ts')
    const { sites } = await import('/src/sculptureSites.ts')
    const { closeCity } = await import('/src/kit.ts')
    const site = sites.find((s) => s.cast === cast)
    if (!site) throw Error('No statue ' + cast)
    const photo = new Image()
    photo.src = plate
    await photo.decode()
    const [x0, y0, x1, y1] = box
    const high = 1100
    const k = high / (y1 - y0)
    const wide = Math.round((x1 - x0) * k)
    const W = 2000
    const H = W / view.aspect
    const r = new T.WebGLRenderer({
      canvas: document.querySelector('canvas'),
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    })
    r.setSize(wide, high)
    r.toneMapping = T.ACESFilmicToneMapping
    r.shadowMap.enabled = true
    const scene = new T.Scene()
    sculpture(scene, await loadSculpture())
    for (const o of scene.children)
      if (o.isLOD && o.name === site.name) o.rotateY((turn * Math.PI) / 180)
      else if (o.isLOD) o.visible = false
    const at = new T.Vector3(site.x, site.y, site.z)
    const c = new T.PerspectiveCamera(view.fov, view.aspect, 0.05, 400)
    c.layers.enable(closeCity)
    c.position.set(view.x, view.eye, view.z)
    const rad = Math.PI / 180
    c.rotation.set(view.pitch * rad, -view.yaw * rad, (view.roll ?? 0) * rad, 'YXZ')
    c.setViewOffset(W, H, x0, y0, x1 - x0, y1 - y0)
    c.updateProjectionMatrix()
    // The plate's rise: the whole picture moves down by this part of its height.
    c.projectionMatrix.elements[9] += (2 * view.shift * H) / (y1 - y0)
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert()
    const sun = new T.DirectionalLight(0xfff0d8, 3.4)
    const off = new T.Vector3().subVectors(c.position, at).setY(0).normalize()
    sun.position
      .copy(at)
      .addScaledVector(off.applyAxisAngle(new T.Vector3(0, 1, 0), -0.9), 8)
      .setY(at.y + 8)
    sun.target.position.copy(at).y += 0.8
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3 })
    sun.shadow.camera.layers.enableAll()
    scene.add(sun, sun.target, new T.HemisphereLight(0xc4d6ee, 0x9a9078, 1.7))
    scene.updateMatrixWorld()
    r.render(scene, c)
    const sheet = document.createElement('canvas')
    sheet.width = wide * 3 + 20
    sheet.height = high
    const g = sheet.getContext('2d')
    g.fillStyle = '#7d8a99'
    g.fillRect(0, 0, sheet.width, high)
    const s = photo.naturalWidth / W
    const crop = [x0 * s, y0 * s, (x1 - x0) * s, (y1 - y0) * s]
    g.drawImage(photo, ...crop, 0, 0, wide, high)
    g.drawImage(r.domElement, wide + 10, 0)
    g.drawImage(photo, ...crop, 2 * wide + 20, 0, wide, high)
    // Where our shape ends, a red line.
    const probe = new OffscreenCanvas(wide, high).getContext('2d')
    probe.drawImage(r.domElement, 0, 0)
    const { data } = probe.getImageData(0, 0, wide, high)
    const on = (x, y) => data[4 * (y * wide + x) + 3] > 128
    g.fillStyle = '#ff2a1a'
    for (let y = 1; y < high - 1; y++)
      for (let x = 1; x < wide - 1; x++)
        if (on(x, y) && !(on(x - 1, y) && on(x + 1, y) && on(x, y - 1) && on(x, y + 1)))
          g.fillRect(2 * wide + 20 + x, y, 1.5, 1.5)
    return sheet.toDataURL('image/jpeg', 0.93).split(',')[1]
  },
  { cast, view, box: box.split(',').map(Number), plate, turn },
)
writeFileSync(out, Buffer.from(picture, 'base64'))
await browser.close()
await server.close()
process.exit(0)
