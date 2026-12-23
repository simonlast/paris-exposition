// Joined drawing against every part drawn by itself (src/renderer/joined.ts):
// no part may be lost or drawn twice, and the pictures must match, shadows
// included. Takes some minutes without a graphics card.
// node tests/joinedScene.mjs [garden,gant]
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { PNG } from 'pngjs'
import { createServer } from 'vite'
import { openWalk } from '../tools/perfPage.mjs'
import { views } from '../tools/perfModel.mjs'

const [width, height] = [900, 580]
const poses = Object.fromEntries(views.map(({ name, pose }) => [name, pose]))
Object.assign(poses, {
  gant: [7.16, 171.17, 1.72, 31, 0],
  morocco: [-541.28, -27.8, 1.72, 26, 12],
  above: [0, 60, 45, 180, -25],
})
// The photographer's back is against a wall here. It shows if backs are drawn.
// The door takes a moment to open, and the frieze to arrive.
poses.italy = [-29.0242, -128.3538, 1.6, -137.4, -20, 14]
const chosen = (process.argv[2] ?? 'garden,gant,avenue,above,italy,morocco').split(',')
const local = '/opt/pw-browsers/chromium'
const browser = await chromium.launch({
  ...(existsSync(local) ? { executablePath: local } : {}),
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const server = await createServer({
  cacheDir: '.test/joined-scene',
  logLevel: 'error',
  server: { host: '127.0.0.1', hmr: false, watch: null },
})
await server.listen()

async function open(apart) {
  const unsaid = []
  const page = await browser.newPage({ viewport: { width, height } })
  page.setDefaultTimeout(600000)
  page.on('pageerror', (e) => console.error(e.message))
  await page.addInitScript((apart) => {
    const still = () => {}
    window.renderProbe = { begin: still, end: still, frame: still, present: still, apart }
  }, apart)
  await page.route('**/perf.html', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: `<body style="margin:0"><canvas id="view" style="width:${width}px;height:${height}px"></canvas></body>`,
    }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'perf.html')
  await page.evaluate(() => import('/tools/perfScene.js'))
  await page.evaluate(openWalk)
  // Every part, wherever it is drawn: its finish, shape, place and copies. Crowds
  // and tiers share their copies out in another way. The pictures tell of those.
  const parts = await page.evaluate(async () => {
    const { meshes } = await import('/tools/perfScene.js')
    const shared = ({ isInstancedMesh, instanceMatrix, frustumCulled }) =>
      isInstancedMesh && !frustumCulled && instanceMatrix.usage === 35048
    return meshes()
      .filter(({ mesh }) => mesh.geometry && !shared(mesh))
      .map(({ mesh, kind }) => {
        const g = mesh.geometry
        const place = Array.from(mesh.matrixWorld.elements.slice(12, 15), (v) => v.toFixed(2))
        const count = (g.index ?? g.attributes.position)?.count
        const copies = mesh.isInstancedMesh ? mesh.instanceMatrix.count : 0
        const finish = kind.replace(/\s+/g, ' ').slice(-60)
        return `${finish} | ${count} corners, ${copies} copies at ${place}`
      })
  })
  // The pieces of a part must hold all its corners, once for each copy. A set that
  // is filled again is drawn as one piece.
  const short = await page.evaluate(async () => {
    const { joinedIn } = await import('/src/renderer/joined.ts')
    const { sceneOf } = await import('/tools/perfScene.js')
    const wrong = []
    for (const { items, counts, copies } of joinedIn(sceneOf())?.groups ?? [])
      for (const { mesh, from, to, versions, refill, whole } of items) {
        if (versions || !whole.count) continue
        let held = 0
        for (let i = from; i < to; i++) held += counts[i] * (refill ? 1 : copies[i])
        const matrix = mesh.instanceMatrix?.array
        // A copy without a size is not there.
        const there = matrix && !refill ? held / whole.count : 1
        const fits =
          matrix && !refill
            ? Number.isInteger(there) && there <= matrix.length / 16
            : held === whole.count
        if (!fits || (refill && to - from !== 1))
          wrong.push(`${mesh.name} ${whole.count} ${held} ${to - from}`)
      }
    return wrong
  })
  const pictures = {}
  await page.evaluate(async () => {
    const { sceneOf } = await import('/tools/perfScene.js')
    sceneOf().onBeforeRender = (renderer) => (window.renderer = renderer)
  })
  for (const name of chosen) {
    pictures[name] = await page.evaluate(async ([x, z, y, yaw, pitch, more = 0]) => {
      const canvas = document.querySelector('#view')
      // The river's mirror waits for an answer from the card.
      for (let i = 0; i < 2 + more; i++) {
        window.draw({ x, z, y, yaw, pitch }, 0)
        if (i <= more) await new Promise((go) => setTimeout(go, more ? 400 : 50))
      }
      return canvas.toDataURL()
    }, poses[name])
    // What three believes of the card must be so, or the next picture shows the
    // backs of walls.
    const known = await page.evaluate(() => {
      const { state } = window.renderer
      const gl = window.renderer.getContext()
      state.enable(gl.CULL_FACE)
      const on = gl.isEnabled(gl.CULL_FACE)
      state.disable(gl.CULL_FACE)
      return on && !gl.isEnabled(gl.CULL_FACE)
    })
    if (!known) unsaid.push(name)
  }
  await page.close()
  return { parts, short, pictures, unsaid }
}

// The square of twenty pixels where two pictures differ most.
function worst(a, b) {
  const side = 20
  let most = { difference: 0 }
  for (let y = 0; y + side <= a.height; y += side)
    for (let x = 0; x + side <= a.width; x += side) {
      let sum = 0
      for (let j = y; j < y + side; j++)
        for (let i = x; i < x + side; i++) {
          const at = 4 * (j * a.width + i)
          sum += Math.max(...[0, 1, 2].map((k) => Math.abs(a.data[at + k] - b.data[at + k])))
        }
      if (sum / side ** 2 > most.difference) most = { difference: sum / side ** 2, x, y }
    }
  return most
}

let failed = false
try {
  // One after the other: two of the whole fair do not fit in 16 GB.
  const apart = await open(true)
  const joined = await open(false)
  const left = new Map()
  for (const part of apart.parts) left.set(part, (left.get(part) ?? 0) + 1)
  for (const part of joined.parts) left.set(part, (left.get(part) ?? 0) - 1)
  const wrong = [...left].filter(([, n]) => n)
  console.log(`${apart.parts.length} parts, ${wrong.length} lost or drawn twice when joined`)
  for (const [part, n] of wrong.slice(0, 10)) console.log(n > 0 ? 'lost ' : 'twice', part)
  if (wrong.length) failed = true
  console.log(`${joined.short.length} parts not whole`)
  for (const part of joined.short.slice(0, 10)) console.log('short', part)
  if (joined.short.length) failed = true
  const { unsaid } = joined
  console.log(`${unsaid.length} views leave backs in another state than three believes`, ...unsaid)
  if (unsaid.length) failed = true
  const out = '.test/joined-scene-pictures'
  mkdirSync(out, { recursive: true })
  for (const name of chosen) {
    const [a, b] = [apart, joined].map(({ pictures }, i) => {
      const bytes = Buffer.from(pictures[name].split(',')[1], 'base64')
      writeFileSync(`${out}/${name}-${i ? 'joined' : 'apart'}.png`, bytes)
      return PNG.sync.read(bytes)
    })
    const { difference, x, y } = worst(a, b)
    // A finer step kept a little longer reached 4. A plant without half its leaves, 6.
    const same = difference < 5
    console.log(
      `${same ? 'same   ' : 'DIFFERS'} ${name}: at most ${difference.toFixed(1)} at ${x}, ${y}`,
    )
    if (!same) failed = true
  }
} finally {
  await browser.close()
  await server.close()
}
if (failed) process.exitCode = 1
