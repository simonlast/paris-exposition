// Independent outward capture. Use the real district at the normal walk sun.
// Only this transient cube omits the sky, leaving premultiplied coverage.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { diningField } from '../src/places/quays/diningField.ts'

async function capture({ centre }) {
  const { world } = await import('/src/app/world.ts')
  const { showcase } = await import('/src/kit/streetMaterials.ts')
  const field = showcase(centre[0], centre[2], { exposure: 1 })
  field.material.uniforms.centre.value.fromArray(centre)
  let renderer
  const version = field.target.texture.pmremVersion
  const draw = await world(document.querySelector('canvas'), undefined, async () => (r, glass) => {
    renderer = r
    // Register a temporary receiver for this one draw. The camera is
    // prepared in the same shadow and indirect-light state as the shops.
    glass.capture = {
      prepare(...args) {
        const scene = args[1]
        const domes = scene.children.filter(
          (m) => m.material?.uniforms?.panorama && m.material.uniforms.registration,
        )
        if (domes.length !== 1) throw Error('Missing or ambiguous sky')
        const dome = domes[0],
          visible = dome.visible
        const background = scene.background
        const alpha = r.getClearAlpha()
        try {
          scene.background = null
          dome.visible = false
          r.setClearAlpha(0)
          field.prepare(...args)
        } finally {
          scene.background = background
          dome.visible = visible
          r.setClearAlpha(alpha)
        }
      },
    }
  })
  draw({ x: 28.2, y: 1.62, z: 122.8, yaw: 45, pitch: 14 }, 0)
  if (field.target.texture.pmremVersion !== version + 1) throw Error('Expected one complete cube update')
  const target = field.target,
    side = target.width
  if (side !== 256) throw Error('Unexpected cube size')
  const raw = new Uint8Array(side * side * 4)
  let text = ''
  for (let i = 0; i < 6; i++) {
    renderer.readRenderTargetPixels(target, 0, 0, side, side, raw, i)
    for (let p = 0; p < raw.length; p += 16384)
      text += String.fromCharCode(...raw.subarray(p, p + 16384))
  }
  return btoa(text)
}
const args = process.argv.slice(2)
assert(
  args.length === 0 || (args.length === 1 && args[0] === '--check'),
  'Expected --check or no arguments',
)
const out = 'src/places/quays/dining-field.webp'
const server = await createServer({
  configFile: false,
  // The receiver cannot sample a previous copy of the field during its bake.
  plugins: [
    {
      name: 'unlit-dining-field',
      enforce: 'pre',
      resolveId(id) {
        if (id.endsWith('/dining-field.webp?url')) return '\0dining-blank'
      },
      load(id) {
        if (id === '\0dining-blank')
          return 'export default "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYGBgAAAABQABpfZFQAAAAABJRU5ErkJggg=="'
      },
    },
  ],
  cacheDir: 'node_modules/.vite-dining-field',
  publicDir: process.env.PUBLIC_DIR,
  server: {
    fs: { allow: [process.cwd(), fileURLToPath(new URL('..', import.meta.resolve('three')))] },
    host: '127.0.0.1',
    port: 4765,
    hmr: false,
    watch: null,
  },
})
try {
  await server.listen()
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (e) => {
      if (e.type() === 'error') errors.push(e.text().slice(0, 500))
    })
    await page.route('**/study.html', (r) =>
      r.fulfill({
        contentType: 'text/html',
        body: '<canvas style="width:1440px;height:900px"></canvas>',
      }),
    )
    await page.goto(server.resolvedUrls.local[0] + 'study.html')
    const input = Buffer.from(await page.evaluate(capture, diningField), 'base64')
    assert.deepEqual(errors, [])
    // Passing 1.5 MiB through a synchronous pipe can deadlock when
    // running under a redirected batch runner. Hand off one full cube.
    const temp = mkdtempSync(join(tmpdir(), 'outward-'))
    try {
      const filename = join(temp, 'capture.rgba')
      writeFileSync(filename, input)
      const data = execFileSync(
        process.env.PYTHON || 'python3',
        [
          fileURLToPath(new URL('./diningField.py', import.meta.url)),
          JSON.stringify(diningField),
          filename,
        ],
        { stdio: ['ignore', 'pipe', 'inherit'] },
      )
      if (args.length) assert(readFileSync(out).equals(data), 'Dining reflection field changed')
      else writeFileSync(out, data)
      console.log(out, data.length)
    } finally {
      rmSync(temp, { recursive: true, force: true })
    }
  } finally {
    await browser.close()
  }
} finally {
  await server.close()
}
