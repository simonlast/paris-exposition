// Diagnostic only. Native plate frusta, metric view depth, no image changes on disk.
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { readFileSync } from 'node:fs'
import { createServer, transformWithOxc } from 'vite'
import { chromium } from 'playwright'
const root = resolve(process.env.DEPTH_ROOT || '.')
const size = +(process.env.DEPTH_WIDTH || 1200)
assert.ok(size > 100 && size <= 1330, 'Width outside plate buffer budget')

// Replace the final colour pass with an exact texel fetch, no transfer
// curve or spatial averaging. Echo UNORM24 losslessly into three bytes.
function instrument(src) {
  const main = src.indexOf('void main(){', src.indexOf('fragmentShader:'))
  const end = src.indexOf(String.fromCharCode(96), main)
  assert.ok(main > 0 && end > main && src.slice(main, end).includes('printLight'))
  assert.ok(src.includes('target.resolveDepthBuffer = strength > 0'))
  assert.ok(src.includes('renderer.render(scene, camera)'))
  const code =
    src.slice(0, main) +
    `void main(){
  float d=texelFetch(zBuffer,ivec2(gl_FragCoord.xy),0).x;
  uint v=uint(round(clamp(d,0.,1.)*16777215.));
  gl_FragColor=vec4(float(v>>16u),float((v>>8u)&255u),float(v&255u),255.)/255.;
 }` +
    src.slice(end)
  return code
    .replace('uniform sampler2D frame,zBuffer', 'uniform highp sampler2D frame,zBuffer')
    .replace('target.resolveDepthBuffer = strength > 0', 'target.resolveDepthBuffer = true')
    .replace(
      'renderer.render(scene, camera)',
      `
    const changed=new Set()
    if(window.depthGlass)scene.traverseVisible(obj=>{
      if(!obj.isMesh||!camera.layers.test(obj.layers))return
      for(const m of Array.isArray(obj.material)?obj.material:[obj.material]){
        if(m.depthTest&&!m.depthWrite){
          m.depthWrite=true
          changed.add(m)
        }
      }
    })
    try {renderer.render(scene,camera)}
    finally {for(const m of changed)m.depthWrite=false}
    gl.disable(gl.DITHER)
 `,
    )
}

const file = '/src/renderer/contact.ts'
await transformWithOxc(instrument(readFileSync(root + file, 'utf8')), file)
if (process.argv.includes('--check')) process.exit()
const server = await createServer({
  root,
  server: { host: '127.0.0.1', port: 4217 },
  logLevel: 'error',
  plugins: [
    {
      name: 'plate-depth',
      enforce: 'pre',
      transform(src, id) {
        if (id.split('?')[0].endsWith(file)) return instrument(src)
      },
    },
  ],
})
const errors = []
const browser = await chromium.launch({ channel: 'chrome' })
try {
  await server.listen()
  const page = await browser.newPage({ viewport: { width: size, height: 1900 }, deviceScaleFactor: 1 })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 700))
  })
  await page.route('**/depth.html', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><link rel="icon" href="data:,"><canvas></canvas>',
    }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'depth.html')
  const ids = await page.evaluate(async () => {
    const { world } = await import('/src/world.ts')
    const { matches } = await import('/src/matches.ts')
    window.draw = await world(document.querySelector('canvas'), (cam) => (window.eye = cam))
    window.plates = matches
    return matches.map((m) => m.id)
  })
  assert.equal(ids.length, 10)
  for (const id of ids) {
    const row = await page.evaluate(
      ({ id, size }) => {
        const m = window.plates.find((p) => p.id === id)
        const canvas = document.querySelector('canvas'),
          gl = canvas.getContext('webgl2')
        const h = Math.round(size / m.aspect)
        canvas.style.cssText = 'width:' + size + 'px;height:' + h + 'px'
        const crop = { width: size, height: size / m.aspect, x: 0, y: 0, w: size, h: size / m.aspect }
        const pixels = new Uint8Array(size * h * 4)
        function measure(glass, clip = 0.12) {
          window.depthGlass = glass
          window.draw(m, 0, { ...m, near: clip }, crop)
          if (canvas.width !== size || canvas.height !== h) throw Error('Reduced drawing buffer ' + id)
          gl.readPixels(0, 0, size, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
          if (gl.getError()) throw Error('WebGL failure ' + id)
          const { near, far } = window.eye
          let min = 0xffffff,
            at = -1,
            hits = 0
          for (let i = 0; i < pixels.length; i += 4) {
            const raw = (pixels[i] << 16) | (pixels[i + 1] << 8) | pixels[i + 2]
            if (raw < min) {
              min = raw
              at = i / 4
            }
            if (raw !== 0xffffff) hits++
          }
          if (hits < size * h * 0.01 || min === 0) throw Error('Depth missing or at near plane ' + id)
          const meters = 1 / ((1 - min / 0xffffff) / near + min / 0xffffff / far)
          return {
            near,
            meters: +meters.toFixed(5),
            x: at % size,
            y: h - 1 - Math.floor(at / size),
            hits,
          }
        }
        const solid = measure(false)
        const all = measure(true)
        const distance = Math.min(solid.meters, all.meters)
        const candidate = m.near ?? 0.12
        if (distance < 2 * candidate) throw Error('Insufficient near clearance ' + id)
        if (all.near !== 0.12) throw Error('Reference depth override failed ' + id)
        const checked = candidate === 0.12 ? all : measure(true, candidate)
        if (
          checked.near !== candidate ||
          Math.abs(checked.meters - all.meters) > Math.max(0.01, distance * 0.001) ||
          Math.abs(checked.hits - all.hits) > size * h * 0.0001
        )
          throw Error('Clipping changed visibility ' + JSON.stringify({ id, solid, all, checked }))
        return { id, nearest: distance, near: candidate, adjusted: checked.meters, hits: checked.hits }
      },
      { id, size },
    )
    console.log(JSON.stringify(row))
  }
  assert.deepEqual(errors, [])
} catch (e) {
  console.error(errors)
  throw e
} finally {
  await browser.close()
  await server.close()
}
