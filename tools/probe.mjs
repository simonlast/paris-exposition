// Capture the scene at the normal walk sun and verify six unsigned-byte faces.
// Use a dedicated Vite instance so the generator never reads a previous bake.
import { execFileSync } from 'node:child_process'
import { createServer } from 'vite'
import { chromium } from 'playwright'
import { resolve } from 'node:path'
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { walkProbes } from '../src/light/walkProbes.ts'

const args = process.argv.slice(2)
const check = args.includes('--check')
const selectors = args.filter((a) => a !== '--check')
const sites = selectors.length ? walkProbes.filter((p) => selectors.includes('--' + p.id)) : walkProbes
if (selectors.length && sites.length !== selectors.length)
  throw Error('Expected --check or one or more of ' + walkProbes.map((p) => '--' + p.id).join(', '))

const server = await createServer({
  publicDir: process.env.PUBLIC_DIR,
  server: { hmr: false, host: '127.0.0.1', watch: null },
})
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })

// Run in a fresh document per site so a previous camera cannot change
// the shadow map or cached illumination of the next capture.
async function capture({ id, eye, smooth }) {
  const { world } = await import('/src/app/world.ts')
  let renderer, target
  const draw = await world(document.querySelector('canvas'), undefined, async () => (r, glass) => {
    renderer = r
    target = glass[id].target
  })
  const side = target.width
  // Drawn at twice the size and shrunk, cornices reflect without steps.
  const size = smooth ? 2 * side : side
  if (smooth) target.setSize(size, size)
  draw(eye, 0)
  const atlas = document.createElement('canvas')
  atlas.width = 3 * side
  atlas.height = 2 * side
  const ctx = atlas.getContext('2d')
  const face = document.createElement('canvas')
  face.width = face.height = size
  for (let i = 0; i < 6; i++) {
    const b = new Uint8Array(4 * size * size)
    renderer.readRenderTargetPixels(target, 0, 0, size, size, b, i)
    if (!b.some((v, k) => k % 4 !== 3 && v)) throw Error('Empty ' + id + ' probe face ' + i)
    for (let j = 3; j < b.length; j += 4) b[j] = 255
    face.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(b.buffer), size, size), 0, 0)
    ctx.drawImage(face, (i % 3) * side, Math.floor(i / 3) * side, side, side)
  }
  return atlas.toDataURL().split(',')[1]
}

try {
  for (const site of sites) {
    const out = resolve('src/light/' + site.id + '-probe.webp')
    const p = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (e) => {
      if (e.type() === 'error') errors.push(e.text().slice(0, 500))
    })
    await p.route('**/study.html', (r) =>
      r.fulfill({
        contentType: 'text/html',
        body: '<canvas style="width:1440px;height:900px"></canvas>',
      }),
    )
    await p.goto(server.resolvedUrls.local[0] + 'study.html')
    const img = await p.evaluate(capture, site)
    await p.close()
    assert.deepEqual(errors, [])
    const b = execFileSync(
      process.env.PYTHON || 'python3',
      [
        '-c',
        `
from PIL import Image
import sys
im = Image.open(sys.stdin.buffer).convert("RGB")
if sys.argv[1] == "environment":
    # The metal PMREM consumes a file cubemap. Change the handedness by
    # reflecting X, exchanging ±X and mirroring each face horizontally.
    side = im.width // 3
    out = Image.new("RGB", im.size)
    for i,j in enumerate([1,0,2,3,4,5]):
        x,y=(j%3)*side,(j//3)*side
        face=im.crop((x,y,x+side,y+side)).transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        out.paste(face,((i%3)*side,(i//3)*side))
    im=out
im.save(sys.stdout.buffer, "WEBP", lossless=True,method=5)
`,
        site.layout,
      ],
      { input: Buffer.from(img, 'base64'), maxBuffer: 8 * 1024 * 1024 },
    )
    if (check) assert.ok(readFileSync(out).equals(b), site.id + ' probe changed')
    else writeFileSync(out, b)
    console.log(out, b.length)
  }
} finally {
  await browser.close()
  await server.close()
}
