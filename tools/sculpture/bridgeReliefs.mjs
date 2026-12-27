// node tools/sculpture/bridgeReliefs.mjs out.png
//
// The three reliefs of the bridge beside each other, from their real shapes, in
// ten seconds: the panel over the shops, the one on the piers and the arch. Rows:
// as a walker sees them, steeply from the side, and close up. One sun, one sky.
import { writeFileSync } from 'node:fs'
import { createServer } from 'vite'
import { chromium } from 'playwright'

const server = await createServer({ server: { host: '127.0.0.1', port: 4457 }, logLevel: 'error' })
await server.listen()
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const page = await browser.newPage()
page.on('pageerror', (e) => console.error(e.message))
page.on('console', (m) => m.type() === 'error' && console.error(m.text().slice(0, 900)))
await page.route('**/bare.html', (r) =>
  r.fulfill({ contentType: 'text/html', body: '<!doctype html><canvas></canvas>' }),
)
await page.goto(server.resolvedUrls.local[0] + 'bare.html')
const picture = await page.evaluate(
  async (azimuth) => {
    const T = await import('/node_modules/three/build/three.module.js')
    const { carving, hanging } = await import('/src/kit/carving.ts')
    const { archRelief, arcProfile, archChart, archTile } = await import('/src/places/bridge/galleryOrnament.ts')
    const { centralAt } = await import('/src/world/model.ts')
    const load = (name) => new T.TextureLoader().loadAsync('/sculpture/' + name + '.webp')
    const { opening } = centralAt(-1)
    const face = arcProfile(opening, 0)
    const pieces = [
      ['acropole', carving(), [2.754, 1.73, 0.52]],
      ['pier', hanging(), [0.94, 2.644, 1]],
      ['arch', archRelief(opening, face, 0), [1, 1, 1]],
    ]
    const [w, h] = [620, 620]
    const renderer = new T.WebGLRenderer({
      canvas: document.querySelector('canvas'),
      antialias: true,
      preserveDrawingBuffer: true,
    })
    renderer.setSize(w * 3, h * 3)
    renderer.shadowMap.enabled = true
    renderer.toneMapping = T.AgXToneMapping
    renderer.setScissorTest(true)
    for (const [k, [name, shape, size]] of pieces.entries()) {
      const [normal, tone] = await Promise.all([load(name + '-normal'), load(name + '-shade')])
      for (const t of [normal, tone]) {
        t.wrapS = t.wrapT = T.RepeatWrapping
        t.anisotropy = 8
      }
      if (name === 'arch') {
        const { position, uv } = shape.attributes
        const flat = new T.BufferAttribute(new Float32Array(position.count * 2), 2)
        for (let i = 0; i < position.count; i++)
          flat.setXY(
            i,
            (position.getX(i) + archChart[0]) / archTile.x,
            1 - (archChart[1] - position.getY(i)) / archTile.y,
          )
        shape.setAttribute('uv', flat)
      }
      if (name === 'pier') {
        const { position, uv } = shape.attributes
        for (let i = 0; i < position.count; i++)
          uv.setXY(i, position.getX(i) + 0.5, position.getY(i) + 0.5)
      }
      const scene = new T.Scene()
      scene.background = new T.Color(0x9fb0c4)
      const stone = new T.MeshStandardMaterial({
        color: 0xd8cdb8,
        roughness: 0.95,
        map: tone,
        normalMap: normal,
        normalMapType: T.ObjectSpaceNormalMap,
      })
      const mesh = new T.Mesh(shape, stone)
      mesh.scale.set(...size)
      mesh.castShadow = mesh.receiveShadow = true
      const wall = new T.Mesh(
        new T.PlaneGeometry(12, 12),
        new T.MeshStandardMaterial({ color: 0xd8cdb8, roughness: 0.95 }),
      )
      wall.receiveShadow = true
      wall.position.z = 0.001
      scene.add(mesh, wall)
      mesh.updateMatrixWorld()
      const box = new T.Box3().setFromObject(mesh)
      const middle = box.getCenter(new T.Vector3())
      if (name === 'arch') middle.set(box.min.x + 1.6, 5.6, 0)
      const sun = new T.DirectionalLight(0xffeed8, 4.2)
      const a = (azimuth * Math.PI) / 180
      sun.position.set(Math.sin(a) * 6, 4.5, Math.cos(a) * 6).add(middle)
      sun.target.position.copy(middle)
      sun.castShadow = true
      sun.shadow.mapSize.set(4096, 4096)
      Object.assign(sun.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 1, far: 14 })
      sun.shadow.normalBias = 0.002
      scene.add(sun, sun.target, new T.HemisphereLight(0xbfd0e8, 0x8a7a66, 1.1))
      const views = [
        [0.8, -3.1, 3.4, 44, 0, 0],
        [-2.5, -1.2, 0.8, 40, 0, 0],
        [0.25, -0.5, 1.0, 42, 0, name === 'pier' ? -0.15 : 0],
      ]
      for (const [row, [x, y, z, fov, dx, dy]] of views.entries()) {
        const eye = new T.PerspectiveCamera(fov, w / h, 0.05, 40)
        eye.position.set(x, y + dy, z).add(middle)
        eye.lookAt(middle.x + dx, middle.y + dy, 0)
        renderer.setViewport(k * w, (2 - row) * h, w - 6, h - 6)
        renderer.setScissor(k * w, (2 - row) * h, w - 6, h - 6)
        renderer.render(scene, eye)
      }
    }
    return document.querySelector('canvas').toDataURL('image/png')
  },
  Number(process.argv[3] ?? 55),
)
writeFileSync(process.argv[2], Buffer.from(picture.split(',')[1], 'base64'))
await browser.close()
await server.close()
