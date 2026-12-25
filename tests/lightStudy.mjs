// Controlled material and camera experiments on the actual walk renderer.
// Keep diagnostic variants out of the production shader cache and share URLs.
import { createHash } from 'node:crypto'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { mkdirSync, writeFileSync } from 'node:fs'
import { matches } from '../src/archive/matches.ts'
import assert from 'node:assert/strict'

// M49. noGain now bypasses the whole material treatment. plain
// also disables tint. Use M47 sources to reproduce M47-optics.
const baseline = new Map()
const directory = process.env.QA_DIR || '.test/light'
const trials = ['stock', 'flat', 'noGain', 'plain', 'untoned', 'agx', 'neutral']
const cameraCurves = { untoned: 'min(c,1.)', agx: 'AgXToneMapping(c)', neutral: 'NeutralToneMapping(c)' }
function change(src, from, to) {
  assert.equal(src.split(from).length, 2, 'Study needs a new control for ' + from)
  return src.replace(from, to)
}
function variant(trial, src, id) {
  if (id.endsWith('/src/places/pomone/pomone.ts')) {
    if (trial === 'flat' || trial === 'plain')
      src = change(
        src,
        'lightsMaterial.vertexColors = true',
        'lightsMaterial.vertexColors = false; lightsMaterial.color.setRGB(.158,.154,.149)',
      )
    if (trial === 'noGain' || trial === 'plain')
      src = change(
        src,
        'place(g, lightsMaterial,',
        'lightsMaterial.onBeforeCompile = () => {}; place(g, lightsMaterial,',
      )
    return src
  }
  if (id.endsWith('/src/renderer/contact.ts') && cameraCurves[trial]) {
    if (trial !== 'untoned') {
      src = change(
        src,
        'frame: { value: target.texture },',
        'frame: { value: target.texture },toneMappingExposure:{value:1},',
      )
      src = change(
        src,
        'uniform sampler2D frame,zBuffer;',
        'uniform sampler2D frame,zBuffer;\n   #include <tonemapping_pars_fragment>\n',
      )
    }
    return change(src, 'mix(min(c,1.),printLight,.54)', cameraCurves[trial])
  }
}
const cases = [
  ['detail', 'A47152S', { width: 2560, height: 1900, x: 900, y: 690, w: 640, h: 475 }],
  ['stone', '751', { width: 8470, height: 6167, x: 7380, y: 3040, w: 1000, h: 742 }],
  ['across', { x: 30.2, z: 110.5, y: 1.72, yaw: 115, pitch: 24 }],
  ['walk', { x: 28.3, z: 104.5, y: 1.72, yaw: 135, pitch: 8 }],
  ['delza', { x: 11.25, z: -4.56, y: 1.72, yaw: 0, pitch: 28 }],
]
const browser = await chromium.launch({ channel: 'chrome' })
try {
  for (const trial of trials) {
    const server = await createServer({
      server: { host: '127.0.0.1', hmr: false, watch: null },
      logLevel: 'error',
      plugins: [
        {
          name: 'lighting-study',
          enforce: 'pre',
          transform(s, id) {
            return variant(trial, s, id)
          },
        },
      ],
    })
    try {
      await server.listen()
      const page = await browser.newPage({ viewport: { width: 1280, height: 950 } })
      const errors = []
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text())
      })
      await page.route('**/study.html', (r) =>
        r.fulfill({
          contentType: 'text/html',
          body: '<body style="margin:0"><canvas style="width:1280px;height:950px"></canvas></body>',
        }),
      )
      await page.goto(server.resolvedUrls.local[0] + 'study.html')
      await page.evaluate(async () => {
        window.draw = await (await import('/src/app/world.ts')).world(document.querySelector('canvas'))
      })
      mkdirSync(directory + '/' + trial, { recursive: true })
      for (const [key, view, crop] of cases) {
        const q = typeof view === 'string' ? matches.find((m) => m.id === view) : view
        const data = await page.evaluate(
          ([q, c]) => {
            const canvas = document.querySelector('canvas')
            window.draw(q, 0, q.id ? q : undefined, c)
            if (canvas.getContext('webgl2').getError()) throw Error('WebGL error')
            return canvas.toDataURL().split(',')[1]
          },
          [q, crop],
        )
        assert.ok(data.length > 10000)
        const png = Buffer.from(data, 'base64')
        const hash = createHash('sha256').update(png).digest('hex')
        if (trial === 'stock') baseline.set(key, hash)
        else {
          const expected = !!cameraCurves[trial] || (key !== 'delza' && key !== 'stone')
          assert.equal(
            hash !== baseline.get(key),
            expected,
            trial + ' changed the wrong views at ' + key,
          )
        }
        writeFileSync(directory + '/' + trial + '/' + key + '.png', png)
      }
      assert.deepEqual(errors, [])
      console.log(trial)
      await page.close()
    } finally {
      await server.close()
    }
  }
} finally {
  await browser.close()
}
