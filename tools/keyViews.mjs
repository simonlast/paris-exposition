// Run from the repo root. --check needs neither images nor a browser.
// --plates uses both 1925 scans. For modern pairs set KEY_IMAGES.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import * as T from 'three'
import { matches } from '../src/archive/matches.ts'
import { groundHeight, rad } from '../src/world/model.ts'
import { keyCasting } from '../src/places/bridge/keyCasting.ts'

const directory = 'research/bridge-survey/cartouche'
const out = resolve(process.env.KEY_OUT || '.test/key')
const near = process.argv.includes('--near')
const check = process.argv.includes('--check')
const platesOnly = process.argv.includes('--plates')

// Coordinate tables are plain numeric columns preceded by unquoted names.
function rows(name) {
  const [keys, ...records] = readFileSync(resolve(directory, name + '.csv'), 'utf8')
    .trim()
    .split(/\r?\n/)
    .map((r) => r.split(','))
  return records.map((row) => {
    assert.equal(row.length, keys.length, name)
    return Object.fromEntries(keys.map((k, i) => [k, row[i]]))
  })
}
const body = new T.Mesh(keyCasting())
const labels = rows('pairs').concat(rows('features'))
const features = rows('measures')
  .filter((r) =>
    /lower volute eye|apron curl|^S crest eye|^prow |^main sail |^stern tip |^ornament at stern|^oar /.test(
      r.feature,
    ),
  )
  .concat(rows('points').filter((r) => ['pennant mast', 'crown base', 'flower'].includes(r.feature)))
assert.equal(new Set(features.map((r) => r.feature)).size, 23)
const anchors = features.map((r) => {
  // Hold the surveyed height and station fixed. Only depth is sampled.
  const ray = new T.Raycaster(new T.Vector3(-24, +r.y, +r.z), new T.Vector3(1, 0, 0))
  const hit = ray.intersectObject(body)[0]
  assert.ok(hit, r.feature + ' missing')
  return {
    r,
    point: new T.Vector3(+r.x, +r.y, +r.z),
    surface: hit.point,
    label: labels.find((row) => row.feature === r.feature),
  }
})

// These two historic predictions have no independent image annotations.
// Only c10 and b2 contributed to the two-view relief fit.
const crops = {
  c10: [1900, 345, 1300, 1630],
  b2: [1712, 704, 1360, 1900],
  751: [2600, 2410, 880, 800],
  A73764X: [144, 752, 544, 312],
}
const views = []
function calibrate(id, width, height, lens, preview) {
  const [x, y, w, h] = crops[id] || [0, 0, width, height]
  const camera = new T.PerspectiveCamera(lens.fov, width / height, 0.12, 2500)
  camera.position.set(lens.x, (lens.eye ?? lens.y) + groundHeight(lens.x, lens.z), lens.z)
  camera.rotation.set(lens.pitch * rad, -lens.yaw * rad, (lens.roll ?? 0) * rad, 'YXZ')
  camera.setViewOffset(width, height, x, y - lens.shift * height, w, h)
  camera.updateMatrixWorld()
  const pixel = (point) => {
    const { x, y, z } = point.clone().project(camera)
    assert.ok(Math.abs(z) < 1 && Math.abs(x) < 1 && Math.abs(y) < 1, id + ' clipped metal')
    return [((1 + x) * w) / 2, ((1 - y) * h) / 2]
  }
  const pos = body.geometry.attributes.position
  for (let i = 0; i < pos.count; i++) pixel(new T.Vector3().fromBufferAttribute(pos, i))
  const marks = anchors.map(({ r, point, surface, label }) => {
    const projected = pixel(point)
    const u = label[id + '_u'],
      v = label[id + '_v']
    const observed = preview && u && v ? [(+u * width) / preview - x, (+v * width) / preview - y] : null
    if (!preview) {
      const prefix = id === '751' ? 'rol' : 'leon'
      const err = Math.hypot(projected[0] + x - r[prefix + '_u'], projected[1] + y - r[prefix + '_v'])
      assert.ok(err < 0.12, id + ' camera discrepancy at ' + r.feature)
    }
    if (crops[id] && preview) {
      assert.ok(
        observed && observed[0] >= 0 && observed[0] < w && observed[1] >= 0 && observed[1] < h,
        r.feature,
      )
    }
    return { label: r.feature, xyz: point.toArray(), surface: pixel(surface), projected, observed }
  })
  const errors = marks
    .filter((m) => m.observed)
    .map(({ surface: [u, v], observed: [a, b] }) => Math.hypot(u - a, v - b))
  if (preview) {
    const [count, limit] = { c10: [23, 10], b2: [23, 6], c17: [16, 79], b3: [1, 33] }[id]
    assert.equal(errors.length, count, id + ' observations')
    const rms = Math.sqrt(errors.reduce((sum, r) => sum + r * r, 0) / count)
    console.log(id, count, 'native observations, RMS', rms.toFixed(2), 'px')
    if (check) assert.ok(rms <= limit, id + ' exceeds V5 registration limit')
  } else console.log(id, marks.length, 'archival camera predictions verified')
  if (crops[id] && (!preview || !platesOnly))
    views.push({ id, lens, crop: { width, height, x, y, w, h }, marks, tight: near && !!preview })
}
for (const p of rows('poses')) {
  const x = +p.x,
    z = +p.z
  calibrate(
    p.image,
    +p.width,
    +p.height,
    {
      id: 'walk',
      x,
      z,
      y: +p.y - groundHeight(x, z),
      yaw: +p.yaw,
      pitch: +p.pitch,
      roll: +p.roll,
      fov: +p.vfov,
      shift: +p.shift,
      shadowTarget: [-20, 2.2],
    },
    { c10: 1380, b2: 1400, c17: 1400, b3: 720 }[p.image],
  )
}
calibrate(
  '751',
  8470,
  6167,
  matches.find((m) => m.id === '751'),
)
calibrate(
  'A73764X',
  2560,
  1899,
  matches.find((m) => m.id === 'A73764X'),
)
if (check) process.exit()

// Verify the unmodified originals before starting Chrome. Only the image
// requests for these four files are mapped, all over loopback.
const references = new Map()
for (const { id, lens } of views) {
  let path = resolve('public/photos/full', id + '.jpg')
  if (lens.id === 'walk') {
    assert.ok(process.env.KEY_IMAGES, 'Supply KEY_IMAGES with c10.jpg and b2.jpg or run --plates')
    path = resolve(process.env.KEY_IMAGES, id + '.jpg')
    const source = readFileSync(resolve(directory, 'sources.csv'), 'utf8')
      .split(/\r?\n/)
      .find((r) => r.startsWith(id + ','))
    assert.equal(
      createHash('sha256').update(readFileSync(path)).digest('hex'),
      source.split(',').at(-1),
      id + ' source mismatch',
    )
  }
  references.set(id, path)
}
const { chromium } = await import('playwright')
const { createServer } = await import('vite')
const server = await createServer({
  server: { host: '127.0.0.1', port: 4217 },
  logLevel: 'error',
})
const browser = await chromium.launch({ channel: 'chrome' })
const errors = []
try {
  await server.listen()
  mkdirSync(out, { recursive: true })
  const page = await browser.newPage({ viewport: { width: 1440, height: 1900 }, deviceScaleFactor: 1 })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 480))
  })
  await page.route('**/study.html', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><link rel="icon" href="data:,"><canvas></canvas>',
    }),
  )
  for (const [id, path] of references)
    await page.route('**/ref-' + id + '.jpg', (r) => r.fulfill({ path, contentType: 'image/jpeg' }))
  await page.goto(server.resolvedUrls.local[0] + 'study.html')
  await page.evaluate(async () => {
    const { world } = await import('/src/app/world.ts')
    window.draw = await world(document.querySelector('canvas'), (cam) => (window.eye = cam))
  })
  for (const view of views) {
    const { id } = view
    const shots = await page.evaluate(async ({ id, crop, lens, marks, tight }) => {
      const { width, height, x, y, w, h } = crop
      const scan = new Image()
      scan.src = './ref-' + id + '.jpg'
      await scan.decode()
      if (scan.naturalWidth !== width || scan.naturalHeight !== height)
        throw Error('Unexpected original dimensions for ' + id)
      const cv = document.querySelector('canvas')
      cv.style.cssText = 'width:' + w + 'px;height:' + h + 'px'
      function render(pose) {
        window.draw(pose, 0, pose, crop)
        if (cv.width !== w || cv.height !== h) throw Error('Reduced native resolution')
        for (const { xyz, projected } of marks) {
          const a = window.eye.position.clone().fromArray(xyz).project(window.eye)
          if (Math.hypot(((1 + a.x) * w) / 2 - projected[0], ((1 - a.y) * h) / 2 - projected[1]) > 0.001)
            throw Error('Camera drift in ' + id)
        }
        return cv.toDataURL().split(',')[1]
      }
      const duo = document.createElement('canvas'),
        ctx = duo.getContext('2d')
      duo.width = 2 * w
      duo.height = h
      ctx.drawImage(scan, x, y, w, h, 0, 0, w, h)
      const png = render(lens)
      ctx.drawImage(cv, w, 0)
      const strip = ctx.getImageData(w, h >> 1, w, 1).data
      if (!strip.some((v, i) => i % 4 === 1 && Math.abs(v - strip[1]) > 12))
        throw Error('Blank frame ' + id)
      const pair = duo.toDataURL('image/jpeg', 0.975).split(',')[1]
      function mark([u, v], color, r) {
        ctx.beginPath()
        ctx.arc(u, v, r, 0, Math.PI * 2)
        ctx.strokeStyle = color
        ctx.lineWidth = 1.25
        ctx.stroke()
      }
      const r = id === 'A73764X' ? 1 : 3
      for (const { observed, projected, surface } of marks) {
        mark(observed || projected, observed ? '#46faff' : '#fff39e', r)
        mark([projected[0] + w, projected[1]], '#fff39e', r + 1)
        mark([surface[0] + w, surface[1]], '#f65c80', r)
      }
      const result = {
        '.png': png,
        '-pair.jpg': pair,
        '-marks.jpg': duo.toDataURL('image/jpeg', 0.975).split(',')[1],
      }
      if (tight) {
        const prior = window.eye.near
        try {
          result['-near.png'] = render({ ...lens, near: 4 })
          if (window.eye.near !== 4 || window.eye.far !== 2500)
            throw Error('Diagnostic depth range changed')
        } finally {
          window.eye.near = prior
          window.eye.updateProjectionMatrix()
        }
      }
      return result
    }, view)
    for (const [suffix, data] of Object.entries(shots))
      writeFileSync(resolve(out, id + suffix), Buffer.from(data, 'base64'))
    writeFileSync(resolve(out, id + '.json'), JSON.stringify(view, null, 2) + '\n')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
