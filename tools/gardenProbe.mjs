// Rebuild the two courts’ radiance and depth after changing the opposite
// facade, planting or lighting. Keep this capture out of the runtime bundle.
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { spawnSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { maitriseArcade, pomoneArcade } from '../src/model.ts'

function expose(T, renderer, scene, reflectedGround, reflectedCity) {
  const w = 1680,
    h = 600,
    near = 0.15,
    far = 800
  const cam = new T.PerspectiveCamera(90, w / h, near, far)
  cam.rotation.y = Math.PI / 2
  cam.layers.enable(reflectedGround)
  cam.layers.enable(reflectedCity)
  const target = new T.WebGLRenderTarget(w, h, {
    depthTexture: new T.DepthTexture(w, h),
    type: T.HalfFloatType,
  })
  const packed = new T.WebGLRenderTarget(w, h, { depthBuffer: false })
  const pack = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { tex: { value: target.texture }, d: { value: target.depthTexture } },
      vertexShader: 'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `uniform sampler2D tex,d; varying vec2 st;
    void main(){
      float z=texture2D(d,st).r;
      float depth=${near * far}./(${far}.-z*${far - near});
      vec3 colour=texture2D(tex,st).rgb;
      gl_FragColor=vec4(sqrt(max(vec3(0.),colour*.5)),depth/(depth+10.));
    }`,
    }),
  )
  const raw = new Uint8Array(4 * w * h)
  window.captureCourt = ([x, y, z]) => {
    cam.position.set(x, y, z)
    renderer.setRenderTarget(target)
    renderer.render(scene, cam)
    renderer.setRenderTarget(packed)
    renderer.render(pack, new T.Camera())
    renderer.readRenderTargetPixels(packed, 0, 0, w, h, raw)
    renderer.setRenderTarget(null)
    if (!raw.some((v) => v)) throw new Error('Empty garden probe')
    let body = ''
    for (let i = 0; i < raw.length; i += 16384)
      body += String.fromCharCode(...raw.subarray(i, i + 16384))
    return btoa(body)
  }
}

const server = await createServer({
  server: { host: '127.0.0.1', hmr: false, watch: null },
  plugins: [
    {
      name: 'capture-court',
      enforce: 'pre',
      transform(src, id) {
        if (!id.endsWith('/src/world.ts')) return
        const hook = `  ;(${expose})(T,renderer,scene,reflectedGround,reflectedCity)\n`
        return src.replace('  return draw\n', hook + '  return draw\n')
      },
    },
  ],
})
let browser
try {
  await server.listen()
  browser = await chromium.launch({ channel: 'chrome' })
  const page = await browser.newPage({ viewport: { width: 1280, height: 950 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.route('**/probe.html', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<body style="margin:0"><canvas style="width:1280px;height:950px"></canvas></body>',
    }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'probe.html')
  await page.evaluate(async () => {
    window.drawCourt = await (await import('/src/world.ts')).world(document.querySelector('canvas'))
  })
  const tiles = []
  // One walking shadow map per court. Keep the original Pomone
  // station. Its 96 m map cannot cover the opposite end of the garden.
  for (const arcade of [pomoneArcade, maitriseArcade]) {
    const { first, pitch, bays, probe } = arcade
    const station = arcade === pomoneArcade ? 128 : first + 0.5 * bays * pitch
    await page.evaluate((z) => window.drawCourt({ x: 47, z, y: 1.72, yaw: -90, pitch: 0 }, 0), station)
    for (let i = 0; i < bays; i++) {
      const raw = await page.evaluate(
        (p) => window.captureCourt(p),
        [...probe, first + (i + 0.5) * pitch],
      )
      const tile = Buffer.from(raw, 'base64')
      if (tile.length !== 1680 * 600 * 4) throw new Error('Incomplete garden probe')
      tiles.push(tile)
    }
  }
  if (errors.length) throw new Error(errors.join('\n'))
  const packed = spawnSync(process.env.PYTHON || 'python3', ['tools/gardenProbe.py'], {
    input: Buffer.concat(tiles),
  })
  if (packed.status !== 0) throw packed.error || new Error(packed.stderr.toString())
  writeFileSync(process.argv[2] || 'src/court.webp', packed.stdout)
  console.log(`${tiles.length} × 420 × 150 court atlas`, packed.stdout.length, 'bytes')
} finally {
  await browser?.close()
  await server.close()
}
