// node tools/sculpture/round.mjs CAST [CAST ...] [--out=.test/statues] [--keep]
//
// The all-round sheet of a statue: twelve views in a circle, one from above,
// and what a visitor sees from a few steps away on every side. The same light
// and the same real material as in the scene. Views are only numbered, in the
// order below, so a critic can't tell which side the photograph shows.
//
// --keep also stores a small copy and the shape's fingerprint in
// docs/critique/statues, which tools/statueCheck.mjs --check asks for.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { fingerprint, record, wall } from '../statueCheck.mjs'

const casts = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const out = process.argv.find((a) => a.startsWith('--out='))?.slice(6) ?? '.test/statues'
const keep = process.argv.includes('--keep')
if (!casts.length) throw Error('Name at least one cast')
mkdirSync(out, { recursive: true })

const server = await createServer({
  server: { host: '127.0.0.1', port: 4470 + (process.pid % 400) },
  logLevel: 'error',
})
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
await page.evaluate(async () => {
  const T = await import('/@id/three')
  const { sculpture, loadSculpture } = await import('/src/kit/sculpture.ts')
  const { sites } = await import('/src/kit/sculptureSites.ts')
  const { groundHeight } = await import('/src/world/model.ts')
  const { closeCity } = await import('/src/kit/kit.ts')
  const cell = 560
  const r = new T.WebGLRenderer({
    canvas: document.querySelector('canvas'),
    antialias: true,
    preserveDrawingBuffer: true,
  })
  r.setSize(cell * 4, cell * 5)
  r.toneMapping = T.ACESFilmicToneMapping
  r.shadowMap.enabled = true
  r.autoClear = false
  r.setScissorTest(true)
  const scene = new T.Scene()
  scene.background = new T.Color(0x8fa9c4)
  sculpture(scene, await loadSculpture())
  const pieces = scene.children.slice()
  const sun = new T.DirectionalLight(0xfff0d8, 3.4)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.camera.layers.enableAll()
  scene.add(sun, sun.target, new T.HemisphereLight(0xc4d6ee, 0x9a9078, 1.7))
  const up = new T.Vector3(0, 1, 0)

  window.drawRound = (cast, flat) => {
    const site = sites.find((s) => s.cast === cast)
    if (!site) throw Error('No statue ' + cast)
    const whole = pieces.find(
      (o) => o.isLOD && o.name === site.name && o.position.distanceTo(site) < 1e-3,
    )
    // Its own caster stays with it. A second cast set at the same spot does not.
    // One carving in several casts is drawn whole, with this cast in the middle.
    const carving = /^belgian-front-/.exec(cast)?.[0]
    const beside = carving ? sites.filter((s) => s.cast.startsWith(carving)) : []
    for (const o of pieces)
      o.visible =
        o === whole ||
        (!o.isLOD && o.position.distanceTo(site) < 1e-3) ||
        beside.some((s) => o.position.distanceTo(s) < 1e-3)
    scene.updateMatrixWorld(true)
    const box = new T.Box3().setFromObject(whole.levels[0].object, true)
    const middle = box.getCenter(new T.Vector3())
    const size = box.getSize(new T.Vector3())
    const front = (site.facing * Math.PI) / 180
    const reach = Math.max(size.y, Math.hypot(size.x, size.z))
    Object.assign(sun.shadow.camera, {
      left: -reach,
      right: reach,
      top: reach,
      bottom: -reach,
      far: reach * 12,
    })
    sun.shadow.camera.updateProjectionMatrix()
    // A flat panel needs a margin, or its wall shades itself in broad bands.
    sun.shadow.normalBias = flat ? 0.02 : 0
    sun.shadow.bias = flat ? -0.0006 : 0
    sun.target.position.copy(middle)
    const from = (turn, away, y) =>
      new T.Vector3(Math.sin(turn + front) * away, y, Math.cos(turn + front) * away)
    const rad = Math.PI / 180
    const views = []
    const ring = flat
      ? [-75, -60, -45, -30, -15, 0, 15, 30, 45, 60, 75, 85]
      : [...Array(12).keys()].map((i) => i * 30)
    // Close: the whole piece fills the square.
    for (const turn of ring) views.push({ turn, away: reach * 2.6, lift: reach * 0.12, fov: 25 })
    // From above, then the upper third from three sides.
    views.push({ turn: 20, away: reach * 1.9, lift: reach * 1.8, fov: 25 })
    for (const turn of flat ? [-40, 0, 40] : [0, 75, -75])
      views.push({ turn, away: reach * 1.5, lift: size.y * 0.32, fov: 20, aim: size.y * 0.32 })
    // A visitor's eye, a few steps away, on the ground the piece stands on.
    const floor = groundHeight(site.x, site.z)
    const steps = Math.max(2.5, reach * 1.8, (middle.y - floor - 1.65) * 1.3)
    for (const turn of flat ? [0, -45, 45, 65] : [0, 90, 180, 270])
      views.push({
        turn,
        away: steps,
        eye: floor + 1.65,
        fov: (2.6 * Math.atan(reach / 1.6 / steps)) / rad,
      })
    // What it stands on, as a plain block: without one a raised piece shows its underside.
    const foot = new T.Box3()
    const at = new T.Vector3()
    whole.levels[0].object.traverse((o) => {
      // A panel is an open sheet. Lit through its back, the lamp's shadow drew a step across it.
      if (flat && o.material) o.material.shadowSide = T.DoubleSide
      const p = o.geometry?.getAttribute('position')
      for (let i = 0; p && i < p.count; i++) {
        at.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld)
        if (at.y < box.min.y + size.y * 0.02) foot.expandByPoint(at)
      }
    })
    const [wide, , deep] = foot.getSize(at).toArray()
    const high = box.min.y - floor
    const block = new T.Mesh(
      new T.BoxGeometry(wide * 1.06, Math.max(high, 0.01), deep * 1.06),
      new T.MeshStandardMaterial({ color: 0x9c988e, roughness: 0.9 }),
    )
    foot.getCenter(block.position).setY(box.min.y - Math.max(high, 0.01) / 2 - 0.002)
    block.receiveShadow = true
    block.layers.enableAll()
    scene.add(block)
    views.forEach((v, i) => {
      block.visible = !flat && high > 0.1 && v.eye !== undefined
      const c = new T.PerspectiveCamera(v.fov, 1, 0.02, 600)
      c.layers.enable(closeCity)
      const turn = v.turn * rad
      c.position.copy(middle).add(from(turn, v.away, v.lift ?? 0))
      if (v.eye !== undefined) c.position.y = v.eye
      c.lookAt(middle.x, middle.y + (v.aim ?? 0), middle.z)
      // The sun goes round with the camera, high and from the left, so no side hides in shade.
      sun.position.copy(middle).add(from(turn - 0.9, reach * 4, reach * 3.6))
      const x = (i % 4) * cell
      const y = (4 - Math.floor(i / 4)) * cell
      r.setViewport(x, y, cell, cell)
      r.setScissor(x, y, cell, cell)
      scene.updateMatrixWorld()
      r.render(scene, c)
    })
    const sheet = document.createElement('canvas')
    sheet.width = r.domElement.width
    sheet.height = r.domElement.height
    const g = sheet.getContext('2d')
    g.drawImage(r.domElement, 0, 0)
    g.font = '600 30px sans-serif'
    g.fillStyle = 'white'
    views.forEach((_, i) =>
      g.fillText(String(i + 1), (i % 4) * cell + 14, Math.floor(i / 4) * cell + 38),
    )
    const small = document.createElement('canvas')
    small.width = 1280
    small.height = 1600
    small.getContext('2d').drawImage(sheet, 0, 0, 1280, 1600)
    return [sheet.toDataURL('image/jpeg', 0.92), small.toDataURL('image/webp', 0.8)].map(
      (d) => d.split(',')[1],
    )
  }
})
for (const cast of casts) {
  const [sheet, small] = await page.evaluate(
    ([c, flat]) => window.drawRound(c, flat),
    [cast, wall(cast)],
  )
  writeFileSync(`${out}/${cast}.jpg`, Buffer.from(sheet, 'base64'))
  if (keep) {
    writeFileSync(
      new URL(`../../docs/critique/statues/${cast}.webp`, import.meta.url),
      Buffer.from(small, 'base64'),
    )
    const all = JSON.parse(readFileSync(record, 'utf8'))
    const old = all[cast]
    const shape = fingerprint(cast)
    // A new shape loses the old verdict.
    all[cast] = old?.shape === shape ? old : { shape, verdict: 'waiting' }
    writeFileSync(record, JSON.stringify(Object.fromEntries(Object.entries(all).sort()), null, 2) + '\n')
  }
  console.log(cast)
}
await browser.close()
await server.close()
process.exit(0)
