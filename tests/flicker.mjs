// node tests/flicker.mjs [spot ...] [--photos] [--root=folder] • does the picture hold still?
//
// Spots are in tests/flickerSpots.mjs. Any comparison photograph is one too, by
// its number, and --photos takes them all. Pictures go to .test/flicker, with
// every restless pixel in red. Fails when a spot is more restless than its limit.
//
// Shimmer: a few frames a hair apart. A steady scene changes evenly from one to
// the next. Surfaces that fight for the same depth, and shiny or thin detail
// smaller than a pixel, change and change back: a large second difference.
// Returning, with --returns: a stop reached from afar and from close by.
// Smear: a fast rise at 15 frames a second, beside the same view drawn alone.
// Popping: a slow walk between the stops. The change from frame to frame is
// steady for each part of the picture, unless something is switched.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { climbs, limits, walks } from './flickerSpots.mjs'

const args = process.argv.slice(2)
const root = args.find((a) => a.startsWith('--root='))?.slice(7) ?? process.cwd()
// A name alone takes all its stops, and name@15 only the one at 15 m.
const asked = args.filter((a) => !a.startsWith('--')).map((a) => a.split('@'))
const names = asked.map(([name]) => name)
const out = process.env.QA_DIR || '.test/flicker'
mkdirSync(out, { recursive: true })
const server = await createServer({
  root,
  server: { host: '127.0.0.1', hmr: false, watch: null, fs: { strict: false } },
  optimizeDeps: { exclude: ['three'] },
  logLevel: 'error',
})
await server.listen()
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 720, height: 450 } })
  page.setDefaultTimeout(300000)
  await page.route('**/flicker.html', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<body style="margin:0"><canvas id="view" style="width:100vw;height:100vh;display:block"></canvas>',
    }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'flicker.html')
  const photos = await page.evaluate(async () => {
    const { world } = await import('/src/app/world.ts')
    const { tilt } = await import('/src/app/flight.ts')
    const { comparisonViews, walkingAxis } = await import('/src/archive/matches.ts')
    const canvas = document.getElementById('view')
    const draw = await world(canvas)
    const gl = canvas.getContext('webgl2')
    const grab = (v) => {
      draw(v, 0)
      const { width: w, height: h } = canvas
      const data = new Uint8Array(4 * w * h),
        grey = new Float32Array(w * h)
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, data)
      for (let i = 0; i < grey.length; i++)
        grey[i] = 0.21 * data[4 * i] + 0.72 * data[4 * i + 1] + 0.07 * data[4 * i + 2]
      return grey
    }
    const views = {
      climb: (s, y) => ({ x: s.x, z: s.z, yaw: s.yaw, y, pitch: tilt(y) }),
      // At a distance from the subject, on the line towards it.
      walk(s, away) {
        const dx = s.to[0] - s.from[0],
          dz = s.to[1] - s.from[1],
          l = Math.hypot(dx, dz)
        const y = s.y ?? 1.62
        return {
          x: s.to[0] - (dx / l) * away,
          z: s.to[1] - (dz / l) * away,
          y,
          yaw: (Math.atan2(dx, -dz) * 180) / Math.PI,
          pitch: s.up === undefined ? 0 : (Math.atan2(s.up - y, Math.max(away, 6)) * 180) / Math.PI,
        }
      },
    }
    const block = 30
    const paint = (grey, red) => {
      const { width: w, height: h } = canvas
      const plain = document.createElement('canvas')
      plain.width = w
      plain.height = h
      const picture = new ImageData(w, h)
      for (let i = 0; i < grey.length; i++) {
        const k = 4 * ((h - 1 - Math.floor(i / w)) * w + (i % w))
        picture.data.fill(grey[i] * 0.6, k, k + 3)
        picture.data[k + 3] = 255
        if (red(i)) picture.data[k] = 255
      }
      plain.getContext('2d').putImageData(picture, 0, 0)
      return plain.toDataURL('image/png')
    }
    const cell = (i) => {
      const w = canvas.width
      return Math.floor(Math.floor(i / w) / block) * Math.ceil(w / block) + Math.floor((i % w) / block)
    }
    window.shimmer = (kind, spot, at, step) => {
      // The first frames settle shadows, levels of detail and the blend with the
      // frames before.
      for (let k = -9; k < -1; k++) draw(views[kind](spot, at + k * step), 0)
      const [a, b, c] = [-1, 0, 1].map((k) => grab(views[kind](spot, at + k * step)))
      const restless = new Uint8Array(a.length),
        cells = []
      let jumps = 0
      for (let i = 0; i < a.length; i++)
        if (Math.abs(a[i] - 2 * b[i] + c[i]) > 40) {
          restless[i] = 1
          jumps++
          cells[cell(i)] = (cells[cell(i)] ?? 0) + 1
        }
      return {
        jumps: (100 * jumps) / a.length,
        // The worst patch, or a flickering window is lost in a calm view.
        patch: (100 * Math.max(0, ...cells.filter(Boolean))) / (block * block),
        picture: paint(b, (i) => restless[i]),
      }
    }
    // How far the picture at speed is from the same view after a cut, and again
    // when the visitor has stopped for eight frames.
    window.smear = (spot, high) => {
      const step = 1.17
      for (let k = 10; k > 0; k--) draw(views.climb(spot, high / step ** k), 0)
      const fast = grab(views.climb(spot, high))
      for (let k = 0; k < 7; k++) draw(views.climb(spot, high), 0)
      const still = grab(views.climb(spot, high))
      draw({ ...views.climb(spot, high), yaw: spot.yaw + 90 }, 0)
      const alone = grab(views.climb(spot, high))
      const off = (a) => a.reduce((sum, v, i) => sum + Math.abs(v - alone[i]), 0) / a.length
      return { fast: off(fast), still: off(still) }
    }
    window.pops = (spot, far, near, stride) => {
      const found = []
      let last, before, held, was
      grab(views.walk(spot, far))
      for (let away = far; away >= near; away -= stride) {
        const now = grab(views.walk(spot, away))
        if (last) {
          const change = []
          for (let i = 0; i < now.length; i++) {
            const k = cell(i)
            change[k] = (change[k] ?? 0) + Math.abs(now[i] - last[i]) / (block * block)
          }
          // Held for one frame, so that both neighbours are known.
          if (before && held)
            held.forEach((d, k) => {
              const usual = Math.max(before[k], change[k])
              if (d > 5 && d > 2.2 * usual + 2)
                found.push({ away: +was.toFixed(2), cell: k, by: d - usual })
            })
          before = held
          held = change
          was = away
        }
        last = now
      }
      found.sort((a, b) => b.by - a.by)
      return {
        found,
        worst: found[0]?.by ?? 0,
        picture: paint(last, (i) => found.some((f) => f.cell === cell(i))),
      }
    }
    // The same place reached at a run from further off and from nearer by. Plants
    // and buildings must look the same whichever way the visitor came.
    window.returns = (spot, at) => {
      const from = (d) => {
        grab(views.walk(spot, d))
        for (let k = 0; k < 4; k++) draw(views.walk(spot, at), 0)
        return grab(views.walk(spot, at))
      }
      const a = from(at * 1.6),
        b = from(at * 0.6)
      const cells = []
      for (let i = 0; i < a.length; i++)
        cells[cell(i)] = (cells[cell(i)] ?? 0) + Math.abs(a[i] - b[i]) / (block * block)
      return Math.max(0, ...cells.filter(Boolean))
    }
    return comparisonViews
      .filter((m) => !m.flight)
      .map((m) => {
        const { yaw, pitch } = walkingAxis(m)
        const a = (yaw * Math.PI) / 180
        return {
          name: m.id,
          from: [m.x, m.z],
          to: [m.x + 10 * Math.sin(a), m.z - 10 * Math.cos(a)],
          stops: [10],
          y: m.eye,
          up: m.eye + 10 * Math.tan((pitch * Math.PI) / 180),
        }
      })
  })
  const listed = [
    ...climbs.map((s) => ({ kind: 'climb', ...s })),
    ...walks.map((s) => ({ kind: 'walk', ...s })),
    ...photos.map((s) => ({ kind: 'walk', photo: true, ...s })),
  ]
  for (const n of names)
    assert.ok(
      listed.some((s) => s.name === n),
      'No spot is called ' + n,
    )
  const chosen = listed.filter((s) =>
    names.length ? names.includes(s.name) : args.includes('--photos') || !s.photo,
  )
  const rows = [],
    over = []
  const keep = ({ picture, ...row }, file) => {
    writeFileSync(
      `${out}/${file.replaceAll(' ', '-')}.png`,
      Buffer.from(picture.split(',')[1], 'base64'),
    )
    rows.push(row)
    return row
  }
  for (const s of chosen) {
    const only = asked.filter(([name, at]) => name === s.name && at).map(([, at]) => Number(at))
    for (const at of only.length ? only : (s.heights ?? s.stops)) {
      // About a tenth of a pixel of movement near the middle of the view.
      const seen = await page.evaluate(
        ([kind, s, at, step]) => window.shimmer(kind, s, at, step),
        [s.kind, s, at, at * 0.0004],
      )
      const r = keep({ name: s.name, at, ...seen }, s.name + '-' + at)
      const limit = s.limit ?? limits[s.kind]
      if (r.jumps > limit) over.push(`${s.name} at ${at} m: ${r.jumps.toFixed(2)}%, limit ${limit}%`)
      console.log(
        s.name,
        at + ' m',
        'restless',
        r.jumps.toFixed(2) + '%',
        'worst patch',
        r.patch.toFixed(0) + '%',
      )
    }
    if (s.kind === 'climb' && s.heights.includes(90)) {
      const { fast, still } = await page.evaluate((s) => window.smear(s, 90), s)
      console.log(
        s.name,
        'smears by',
        fast.toFixed(2),
        'on a fast rise and',
        still.toFixed(2),
        'after it',
      )
      if (fast > limits.smear) over.push(`${s.name} smears on a fast rise: ${fast.toFixed(2)}`)
      if (still > limits.trace) over.push(`${s.name} keeps a trace after a rise: ${still.toFixed(2)}`)
    }
    if (args.includes('--returns') && s.stops)
      for (const at of s.stops) {
        const by = await page.evaluate(([s, at]) => window.returns(s, at), [s, at])
        console.log(s.name, at + ' m', 'coming and going differ by', by.toFixed(1), 'in the worst patch')
      }
    if (args.includes('--pops') && s.stops?.length > 1) {
      const seen = await page.evaluate(
        ([s, far, near]) => window.pops(s, far, near, 0.15),
        [s, s.stops[0], s.stops.at(-1)],
      )
      const r = keep({ name: s.name, ...seen }, s.name + '-pops')
      console.log(s.name, 'pops', r.found.length, JSON.stringify(r.found.slice(0, 5)))
    }
  }
  writeFileSync(out + '/report.json', JSON.stringify(rows, null, 1))
  assert.equal(over.length, 0, 'The picture flickers\n' + over.join('\n'))
} finally {
  await browser.close()
  await server.close()
}
