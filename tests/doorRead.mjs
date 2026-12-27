// Paired contrast check for the reconstructed inscription. Keep shadow,
// glass and room in the same pose. Remove only the individual letter wires
// for the matching negative control. This is a visibility diagnostic.
// Readability and fidelity must be judged from the saved views as well.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import * as T from 'three'
import { deck, groundHeight, rad, walkable } from '../src/world/model.ts'
import { acropoleZ } from '../src/places/bridge/shops/boutiques.ts'

const views = [
  ['both', 1260, 810, 6.68, acropoleZ, 90, -4],
  ['street', 1250, 900, 5.68, acropoleZ, 90, -3],
  ['opposite', 1440, 960, 4.6, acropoleZ, 90, -1],
  ['first', 1250, 900, 7.78, acropoleZ - 0.869, 90, -7],
  ['second', 1250, 900, 7.78, acropoleZ + 0.904, 90, -7],
  ['left', 1250, 900, 5.58, acropoleZ - 2.715, 132, 0],
  ['right', 1250, 900, 5.58, acropoleZ + 2.725, 48, 0],
]
const labels = [
  '',
  '',
  'L',
  'L',
  'tick',
  'A',
  'A',
  'A',
  'A',
  'C',
  'R',
  'R',
  'R',
  'O1',
  'P',
  'P',
  'O2',
  'L2',
  'L2',
  'E',
  'E',
  'E',
  'E',
]
// Sample the actual swept centrelines at about one point per output pixel.
// UV seams have duplicate vertices, so average the first six of each seven.
function project(wires, pose) {
  const [name, w, h, x, z, yaw, pitch] = pose
  assert.ok(walkable(x, z))
  assert.equal(wires.length, 2 * labels.length + 1)
  const c = new T.PerspectiveCamera(55, w / h, 0.12, 2500)
  c.position.set(x, 1.62 + groundHeight(x, z), z)
  c.rotation.set(pitch * rad, -yaw * rad, 0, 'YXZ')
  c.updateMatrixWorld()
  const surface = new T.Matrix4()
    .makeRotationY(-Math.PI / 2)
    .setPosition(8.5, deck(0, acropoleZ), acropoleZ)
  const letters = {}
  for (const [i, xyz] of wires.slice(0, -1).entries()) {
    const label = labels[i % labels.length]
    if (!label) continue
    const leaf = i < labels.length ? 'left' : 'right'
    if ((name === 'first' && leaf === 'right') || (name === 'second' && leaf === 'left')) continue
    const pixels = (letters[leaf + '-' + label] ??= new Set())
    const centres = []
    assert.equal(xyz.length % 21, 0)
    for (let k = 0; k < xyz.length; k += 21) {
      const p = new T.Vector3()
      for (let j = 0; j < 6; j++) p.add(new T.Vector3().fromArray(xyz, k + 3 * j))
      p.divideScalar(6).applyMatrix4(surface).project(c)
      centres.push(new T.Vector2(((p.x + 1) * w) / 2, ((1 - p.y) * h) / 2))
    }
    for (let j = 1; j < centres.length; j++) {
      const n = Math.ceil(centres[j - 1].distanceTo(centres[j]))
      for (let k = 0; k < n; k++) {
        const p = centres[j - 1]
          .clone()
          .lerp(centres[j], (k + 0.5) / n)
          .floor()
        if (p.x >= 0 && p.y >= 0 && p.x < w && p.y < h) pixels.add(p.y * w + p.x)
      }
    }
  }
  return Object.fromEntries(Object.entries(letters).map(([k, s]) => [k, [...s]]))
}
const keep = Array.from({ length: labels.length * 2 + 1 }, (_, i) => i).filter(
  (i) => !labels[i % labels.length],
)
const dir = process.env.QA_DIR || '.test/door-read'
mkdirSync(dir, { recursive: true })
const server = await createServer({
  server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
  plugins: [
    {
      name: 'letter-control',
      transform(code, id) {
        if (!id.endsWith('/src/places/bridge/shops/boutiques.ts')) return
        const key = 'const g = mergeGeometries(wires)'
        assert.equal(code.split(key).length, 2)
        return code.replace(
          key,
          `window.paths = wires.map(w=>Array.from(w.attributes.position.array))
   const g = mergeGeometries(window.blank ? wires.filter((_,i)=>${JSON.stringify(keep)}.includes(i)) : wires)`,
        )
      },
    },
  ],
})
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
const errors = []
let source
const projected = {},
  controls = {}
const samples = {},
  rows = []
try {
  for (const blank of [false, true]) {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 960 },
      reducedMotion: 'reduce',
    })
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error' || m.text().includes('WebGL: INVALID'))
        errors.push(m.text().slice(0, 220))
    })
    await page.route('**/door-test.html', (r) =>
      r.fulfill({ contentType: 'text/html', body: '<!DOCTYPE html><canvas></canvas>' }),
    )
    await page.goto(server.resolvedUrls.local[0] + 'door-test.html')
    const paths = await page.evaluate(async (b) => {
      window.blank = b
      const { world } = await import('/src/app/world.ts')
      window.draw = await world(document.querySelector('canvas'))
      return window.paths
    }, blank)
    if (blank) assert.deepEqual(paths, source)
    else source = paths
    for (const v of views) {
      const points = (projected[v[0]] ??= project(paths, v))
      const close = ['first', 'second'].includes(v[0])
      assert.equal(Object.keys(points).length, close ? 10 : 20)
      const { png, luma, control } = await page.evaluate(
        ({ points, v }) => {
          const [, w, h, x, z, yaw, pitch] = v
          const canvas = document.querySelector('canvas')
          canvas.style.cssText = 'width:' + w + 'px;height:' + h + 'px'
          window.draw({ x, z, y: 1.62, yaw, pitch }, 0)
          if (canvas.width !== w || canvas.height !== h) throw Error('Resized buffer')
          const ctx = new OffscreenCanvas(w, h).getContext('2d')
          ctx.drawImage(canvas, 0, 0)
          const pixels = ctx.getImageData(0, 0, w, h).data
          const Y = (i) => 0.299 * pixels[4 * i] + 0.587 * pixels[4 * i + 1] + 0.114 * pixels[4 * i + 2]
          return {
            control: Array.from({ length: 64 }, (_, i) => Y(Math.floor(i / 8) * w + (i % 8))),
            png: canvas.toDataURL().split(',')[1],
            luma: Object.fromEntries(Object.entries(points).map(([k, s]) => [k, s.map(Y)])),
          }
        },
        { points, v },
      )
      const name = v[0]
      writeFileSync(dir + '/' + name + (blank ? '-bare' : '') + '.png', Buffer.from(png, 'base64'))
      if (!blank) {
        controls[name] = control
        samples[name] = luma
        continue
      }
      assert.deepEqual(control, controls[name], name + ' outside door')
      const list = []
      for (const [key, values] of Object.entries(luma)) {
        const delta = values.map((y, i) => y - samples[name][key][i]).sort((a, b) => a - b)
        assert.ok(delta.length > 0, 'Missing ' + name + ' ' + key)
        const median = delta[Math.floor(delta.length / 2)]
        assert.ok(delta.every(Number.isFinite))
        if (close) assert.ok(median >= 12, 'Invisible letter ' + name + ' ' + key)
        rows.push({ name, key, n: delta.length, median })
        list.push(...delta)
      }
      console.log(
        name,
        'weak %',
        ((100 * list.filter((y) => y < 24).length) / list.length).toFixed(1),
        'weakest',
        rows.filter((r) => r.name === name).sort((a, b) => a.median - b.median)[0],
      )
    }
    await page.close()
  }
  assert.deepEqual(errors, [])
  writeFileSync(dir + '/letters.json', JSON.stringify(rows, null, 2))
} finally {
  await browser.close()
  await server.close()
}
