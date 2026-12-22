// node tests/glassMotion.mjs, or GLASS_BASE=1 for the saved streetMaterials.ts.
// Keep the same scene, shadow cache and probes throughout each sequence.
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { rad, walkable } from '../src/model.ts'
import { acropoleZ } from '../src/boutiques.ts'

// Inspect the reflected radiance in isolation, with exactly the same
// lookup and lens. Suppress transmission to remove real chair and fabric
// edges. Stiles and the wire in front of the glass still occlude it.
const reflectionOnly = process.argv.includes('--reflection-only')
const baseline = process.env.GLASS_BASE === '1'
const source = readFileSync(baseline ? '.test/engine/glass.ts' : 'src/streetMaterials.ts', 'utf8')
// The saved pre-Pomone control predates the door. Register its probe
// using that revision’s API so the other windows still have a baseline.
const materials =
  baseline && !source.includes('pomone:')
    ? source.replace('const glass = {', 'const glass = { pomone: showcase(36.012, 112.152),')
    : source
const output = 'gl_FragColor=vec4(col*(f/a)*vec3(.94,.98,1.)+veil*.073,a);'
if (reflectionOnly) assert.equal(materials.split(output).length, 2, 'Folded surface output changed')
const planar =
  'gl_FragColor=vec4(r*vec3(.94,.98,1.)*(sheet/opacity)+vec3(.004,.005,.006),opacity*attenuation);'
if (reflectionOnly) assert.equal(materials.split(planar).length, 2, 'Planar surface output changed')
const directory = '.test/engine/glass-' + (reflectionOnly ? 'reflected' : baseline ? 'base' : 'current')
mkdirSync(directory, { recursive: true })
const server = await createServer({
  server: { host: '127.0.0.1', port: 4273, hmr: false, watch: null },
  plugins: [
    {
      name: 'glass-snapshot',
      enforce: 'pre',
      load(id) {
        if (id.endsWith('/src/streetMaterials.ts'))
          return reflectionOnly
            ? materials
                .replace(output, 'gl_FragColor=vec4(col,1.);')
                .replace(planar, 'gl_FragColor=vec4(r*vec3(.94,.98,1.)*sheet*attenuation,1.);')
            : materials
      },
    },
  ],
})
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => {
  if (
    m.type() === 'error' ||
    /GL_INVALID|WebGL.*(?:error|context lost)|INVALID_(?:VALUE|OPERATION|ENUM)/i.test(m.text())
  )
    errors.push(m.text().slice(0, 250))
})
page.on('response', (r) => {
  if (r.status() >= 400) errors.push(r.url())
})

async function shot(label, x, z, yaw) {
  assert.ok(walkable(x, z), label)
  const hash = [1, x, z, 1.72, yaw, 0, 0, -1, 'explore'].join(',')
  if (page.url() === 'about:blank') {
    await page.goto(server.resolvedUrls.local[0] + '#' + hash)
    await page.waitForSelector('#load[hidden]', { state: 'attached' })
  } else {
    await page.evaluate(
      (hash) =>
        new Promise((resolve) => {
          addEventListener(
            'hashchange',
            () => requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
            { once: true },
          )
          location.hash = hash
        }),
      hash,
    )
  }
  await page.keyboard.press('h')
  await page.waitForSelector('body.immersive', { state: 'attached' })
  const png = await page.locator('#view').screenshot({ path: directory + '/' + label + '.png' })
  await page.evaluate(async (src) => {
    const img = new Image()
    img.src = 'data:image/png;base64,' + src
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = img.width
    canvas.height = img.height
    const ctx = canvas.getContext('2d')
    ctx.drawImage(img, 0, 0)
    if (img.width !== 1440 || img.height !== 900) throw new Error('Unexpected capture size')
    const frames = (window.glassFrames ??= [])
    const pixels = ctx.getImageData(0, 0, img.width, img.height).data
    let min = 255,
      max = 0
    for (let i = 1; i < pixels.length; i += 4 * 113) {
      min = Math.min(min, pixels[i])
      max = Math.max(max, pixels[i])
    }
    if (max - min < 70) throw new Error('Blank or low-contrast frame')
    frames.push(pixels)
  }, png.toString('base64'))
  return png
}

// In pure yaw at fixed eye and zero pitch, every stationary reflected ray
// follows the same rotation as the room. Reproject into both neighbours
// before measuring the second difference. Translation has real parallax,
// so measure small symmetric steps without assuming a single scene depth.
function measure({ patches, angle }) {
  const [a, left, , right, before, after] = window.glassFrames
  window.glassFrames = []
  const f = 450 / Math.tan((55 * Math.PI) / 360)
  function rotate(img, x, y, s) {
    const u = x + 0.5 - 720,
      v = y + 0.5 - 450
    const c = Math.cos(angle),
      d = s * Math.sin(angle)
    const k = f / (f * c + u * d)
    const X = (u * c - f * d) * k + 719.5,
      Y = v * k + 449.5
    const ix = Math.floor(X),
      iy = Math.floor(Y),
      dx = X - ix,
      dy = Y - iy
    const i = 4 * (iy * 1440 + ix) + 1,
      j = i + 1440 * 4
    return (img[i] * (1 - dx) + img[i + 4] * dx) * (1 - dy) + (img[j] * (1 - dx) + img[j + 4] * dx) * dy
  }
  const rows = []
  for (const [name, x0, y0, w, h] of patches) {
    const metrics = [[], []]
    for (let y = y0; y < y0 + h; y++)
      for (let x = x0; x < x0 + w; x++) {
        const i = (y * 1440 + x) * 4 + 1
        metrics[0].push(Math.abs(a[i] - 0.5 * (rotate(left, x, y, -1) + rotate(right, x, y, 1))))
        metrics[1].push(Math.abs(a[i] - 0.5 * (before[i] + after[i])))
      }
    for (const [index, values] of metrics.entries()) {
      values.sort((a, b) => a - b)
      const mean = values.reduce((a, b) => a + b, 0) / values.length
      rows.push({
        name,
        step: ['yaw', 'strafe'][index],
        mean: +mean.toFixed(4),
        p999: +values[Math.floor(0.999 * values.length)].toFixed(2),
        pctAbove10: +((100 * values.filter((x) => x > 10).length) / values.length).toFixed(3),
        max: +values.at(-1).toFixed(2),
      })
    }
  }
  return rows
}

const rows = []
try {
  const angle = 0.01,
    step = 0.0005
  for (const [name, x, z, yaw, patches] of [
    // Below the wire on both leaves. Include the path of the reflected
    // kerb, which used to sit above the chair crests on approach.
    [
      'acropole',
      5.68,
      acropoleZ,
      90,
      [
        ['left door', 460, 519, 64, 95],
        ['right door', 899, 518, 71, 52],
        ['left kerb', 456, 623, 32, 180],
        ['right kerb', 901, 710, 92, 103],
        // Extend behind the furniture only for the isolated reflection.
        ...(reflectionOnly
          ? [
              ['left chair', 453, 519, 83, 279],
              ['right chair', 901, 519, 92, 279],
            ]
          : []),
      ],
    ],
    [
      'becker',
      -5.35,
      16.2,
      -90,
      [['fold', 747, 511, 135, 225], ...(reflectionOnly ? [['mantle', 656, 511, 185, 146]] : [])],
    ],
    [
      'dumas',
      5.68,
      25.8,
      90,
      [
        ['left fabric', 388, 448, 90, 119],
        // Separate the wire hanger and silhouette of the overlapping
        // front bolt from the print on the tall right shoulder.
        ['right fabric', 982, 462, 90, 119],
        ['hanger', 958, 448, 24, 119],
      ],
    ],
    ['east', 18.6, -17.32, -90, [['outer', 555, 360, 118, 180]]],
    ['west', -17.42, 29.52, 90, [['quay', 541, 381, 146, 96]]],
    [
      'street',
      4,
      -18.375,
      90,
      [
        // Check the full original pane with the new pen boards behind it.
        // Separate the clear reflected street above the display and the
        // transmitted highlights of the forty narrow metallic samples.
        ...(reflectionOnly ? [['flat', 587, 224, 409, 475]] : [['stock', 430, 190, 580, 510]]),
        ...(!reflectionOnly ? [['flat', 587, 224, 409, 115]] : []),
        ['stone', 1080, 190, 65, 510],
      ],
    ],
    [
      'delza',
      11.25,
      -2.75,
      0,
      [
        ['bow', 735, 450, 95, 140],
        ['mullion', 932, 450, 20, 140],
        ['transom', 880, 210, 73, 102],
        ['disc', 680, 126, 80, 24],
      ],
    ],
    // The entire virtual word with a clear margin above and below.
    ['siegel', -4.3, 19.76, -90, [['rear', 596, 197, 230, 67]]],
    // A47152S. Sample the two unobstructed glazing fields above the
    // diagonal brace and between mullions. Both must reflect the square.
    [
      'pomone',
      28.3,
      100.1,
      137,
      [
        ['entrance', 739, 290, 69, 54],
        ['sidelight', 383, 295, 20, 123],
      ],
    ],
  ]) {
    if (reflectionOnly && !['acropole', 'becker', 'dumas', 'street'].includes(name)) continue
    const initial = await shot(name, x, z, yaw)
    await shot(name + '-left', x, z, yaw - angle)
    const back = await shot(name + '-back', x, z, yaw)
    assert.ok(initial.equals(back), name + ' changed at identical pose')
    await shot(name + '-right', x, z, yaw + angle)
    const dx = step * Math.cos(yaw * rad),
      dz = step * Math.sin(yaw * rad)
    await shot(name + '-before', x - dx, z - dz, yaw)
    await shot(name + '-after', x + dx, z + dz, yaw)
    rows.push(...(await page.evaluate(measure, { patches, angle: angle * rad })))
  }
  // Walk 2 cm towards the door through its 32 m incident-light boundary.
  // Measure the clear area above the door handle, away from high-contrast
  // trim. A hard switch to the backing causes a visible jump here.
  if (!baseline && !reflectionOnly) {
    const radius = Math.sqrt(32 ** 2 - (3.22 - 1.72) ** 2)
    for (const offset of [0.01, -0.01]) {
      const dx = (radius + offset) / Math.SQRT2
      await shot('pomone-edge-' + offset, 36.012 - dx, 112.152 - dx, 135)
    }
    const change = await page.evaluate(() => {
      const [a, b] = window.glassFrames
      let error = 0,
        n = 0
      for (let y = 408; y < 424; y++)
        for (let x = 753; x < 770; x++) {
          const i = 4 * (1440 * y + x) + 1
          error += Math.abs(a[i] - b[i])
          n++
        }
      return error / n
    })
    assert.ok(change < 2, 'Pomone reflection jumps at 32 m by ' + change.toFixed(2))
  }
  console.table(rows)
  writeFileSync(directory + '/metrics.json', JSON.stringify({ angle, step, rows }, null, 2))
  assert.deepEqual(errors, [])
  for (const row of rows) {
    // Both metallic controls include subpixel highlights. The stock area
    // also includes a projecting handle in front of the clear glass.
    const limit =
      row.name === 'stone' ? 3 : ['hanger', 'stock'].includes(row.name) && !reflectionOnly ? 2 : 0.2
    assert.ok(row.pctAbove10 < limit, row.name + ' discontinuity on ' + row.step)
    if (row.name === 'stock') assert.ok(row.p999 < 30 && row.mean < 0.6, 'Pen display shimmer')
    if (row.name === 'mullion') assert.ok(row.p999 < 14, 'Thin metal highlight shimmer')
    if (!baseline && row.name === 'flat') assert.ok(row.p999 < 8, 'Flat reflection shimmer')
    if (['bow', 'transom', 'rear'].includes(row.name)) assert.ok(row.p999 < 5, row.name + ' shimmer')
  }
  const regions = reflectionOnly
    ? ['flat', 'left chair', 'right chair', 'mantle']
    : ['flat', 'outer', 'quay', 'rear', 'bow', 'transom', 'entrance', 'sidelight']
  for (const name of [
    ...regions,
    'left door',
    'right door',
    'left kerb',
    'right kerb',
    'fold',
    'left fabric',
    'right fabric',
    'hanger',
  ])
    assert.ok(
      rows.some((r) => r.name === name && r.step === 'strafe' && r.mean > 0),
      name + ' did not move',
    )
} finally {
  await browser.close()
  await server.close()
}
