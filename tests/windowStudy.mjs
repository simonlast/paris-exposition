// Offline control for a vertical, coplanar display. Capture a real second
// camera through the glass to distinguish reflected objects from fixtures.
// Run node tests/windowStudy.mjs. No overrides on production URLs.
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { matches } from '../src/matches.ts'
import { crops } from '../tools/crops.mjs'
import { deck } from '../src/model.ts'

const folder = process.env.QA_DIR || '.test/window'
const plate = matches.find((m) => m.id === 'A47154')
const [, , width, height, x, y, w, h] = crops.find(
  ([id, label]) => id === plate.id && label === 'Display',
)
const study = {
  pane: 'lina',
  centre: [-11.25, deck(0, 9.02) + 1.351, 9.13],
  width: 2.94,
  height: 2.118,
  views: [
    ['plate', plate, { width, height, x, y, w, h }],
    ['walk', { x: -11.55, z: 6.4, y: 1.72, yaw: -173, pitch: -10 }],
    ['oblique', { x: -9.34, z: 6.2, y: 1.72, yaw: -139, pitch: -10 }],
  ],
}

async function capture({ pane, centre, width, height, views }) {
  const { world } = await import('/src/world.ts')
  const { loadWalkLighting } = await import('/src/walkLighting.ts')
  const { reflectedGround } = await import('/src/ground.ts')
  const { reflectedCity } = await import('/src/kit.ts')
  const { reflectedRow } = await import('/src/renderer/detail.ts')
  const T = await import('/tests/windowThree.js')
  const canvas = document.querySelector('canvas')
  const install = await loadWalkLighting()
  const target = new T.WebGLRenderTarget(1024, Math.round((1024 * height) / width), {
    samples: 4,
    colorSpace: T.SRGBColorSpace,
  })
  const mirror = new T.PerspectiveCamera()
  for (const layer of [reflectedCity, reflectedGround, reflectedRow(1), reflectedRow(2)])
    mirror.layers.enable(layer)
  let mode = 'stock',
    captures = 0
  const draw = await world(canvas, undefined, async () => (renderer, glass) => {
    const restore = install(renderer, glass)
    const window = glass[pane]
    const prepare = window.prepare,
      mat = window.material
    const vertex = mat.vertexShader,
      fragment = mat.fragmentShader
    mat.uniforms.returnImage = { value: target.texture }
    mat.uniforms.frame = { value: new T.Vector4(centre[0], centre[1], width, height) }
    mat.uniforms.solo = { value: false }
    window.prepare = (r, scene, eye, frustum, light) => {
      const stock = mode === 'stock'
      if (stock !== (mat.fragmentShader === fragment)) {
        mat.vertexShader = stock
          ? vertex
          : `varying vec3 p;
        void main(){
          p=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
          gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        }`
        mat.fragmentShader = stock
          ? fragment
          : `uniform sampler2D returnImage;
        uniform vec4 frame;
        uniform bool solo;
        varying vec3 p;
        void main(){
          vec2 uv=(p.xy-frame.xy)/frame.zw+.5;
          vec3 c=texture2D(returnImage,uv).rgb;
          float f=pow(1.-abs(normalize(cameraPosition-p).z),5.);
          float refl=mix(.081,.86,f);
          float alpha=refl+.065*(1.-refl);
          gl_FragColor=solo?vec4(c,1.):vec4(c*refl/alpha,alpha);
          #include <colorspace_fragment>
        }`
        mat.needsUpdate = true
      }
      if (stock) return prepare(r, scene, eye, frustum, light)
      mat.uniforms.solo.value = mode === 'reflection'
      const [x, y, z] = centre,
        p = eye.position,
        d = z - p.z
      if (d <= 0) throw Error('Camera behind the plane')
      mat.visible = true
      mirror.position.set(p.x, p.y, z + d)
      mirror.near = d
      mirror.far = 2500
      mirror.projectionMatrix.makePerspective(
        x - p.x - width / 2,
        x - p.x + width / 2,
        y - p.y + height / 2,
        y - p.y - height / 2,
        d,
        mirror.far,
      )
      mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert()
      const previous = r.getRenderTarget()
      r.setRenderTarget(target)
      r.render(scene, mirror)
      r.setRenderTarget(previous)
      captures++
    }
    return restore
  })
  const output = {}
  for (const [key, q, crop] of views) {
    canvas.style.width = (crop ? 820 : 1100) + 'px'
    canvas.style.height = (crop ? 820 : 780) + 'px'
    // A tiny preliminary move forces the same invalidation as walking.
    for (mode of ['stock', 'mirror', 'reflection']) {
      draw({ ...q, x: q.x + 0.001 }, 0, q.id ? q : undefined, crop)
      draw(q, 0, q.id ? q : undefined, crop)
      if (canvas.getContext('webgl2').getError()) throw Error('WebGL error')
      output[key + '-' + mode] = canvas.toDataURL().split(',')[1]
    }
  }
  return { output, captures }
}

const server = await createServer({
  server: { host: '127.0.0.1', hmr: false, watch: null },
  logLevel: 'error',
  plugins: [
    {
      name: 'window-study',
      resolveId(id) {
        if (id === '/tests/windowThree.js') return id
      },
      load(id) {
        if (id === '/tests/windowThree.js') return "export * from 'three'"
      },
    },
  ],
})
await server.listen()
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 950 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.route('**/window.html', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<body style="margin:0"><canvas></canvas></body>' }),
  )
  await page.goto(server.resolvedUrls.local[0] + 'window.html')
  const { output, captures } = await page.evaluate(capture, study)
  assert.equal(captures, study.views.length * 4)
  assert.deepEqual(errors, [])
  mkdirSync(folder, { recursive: true })
  for (const [key, image] of Object.entries(output))
    writeFileSync(folder + '/' + key + '.png', Buffer.from(image, 'base64'))
  for (const [key] of study.views)
    assert.equal(new Set(['stock', 'mirror', 'reflection'].map((k) => output[key + '-' + k])).size, 3)
  console.log(captures, 'mirror renders, saved', Object.keys(output).length, 'views in', folder)
} finally {
  await browser.close()
  await server.close()
}
