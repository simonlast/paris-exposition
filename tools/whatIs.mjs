// Names what a picture of the walk shows at a pixel: the shape, its finish, where it stands
// and the nearest numbered place, so that a fault finds its owner.
//
//   node tools/whatIs.mjs <links.txt> walk-54-b:920,160 walk-76-b:430,440
//
// links.txt comes with the pictures of the walk (tools/walk.mjs jobs). Pixels count in the
// picture of 1200 by 750 that tools/locate.mjs draws.
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const [links, ...asked] = process.argv.slice(2)
const lines = readFileSync(links, 'utf8').split('\n')
const looks = asked.map((a) => {
  const [name, at] = a.split(':')
  const link = lines.find((l) => l.startsWith(name + ' '))
  if (!link) throw Error('No view ' + name)
  const [, x, z, y, yaw, pitch] = link.split('#')[1].split(',').map(Number)
  return { a, x, y, z, yaw, pitch, at: at.split(',').map(Number) }
})
const server = await createServer({
  server: { host: '127.0.0.1', hmr: false, watch: null },
  optimizeDeps: { exclude: ['three'] },
  logLevel: 'error',
})
await server.listen()
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
try {
  const page = await browser.newPage()
  page.setDefaultTimeout(900000)
  await page.route('**/names.html', (r) => r.fulfill({ contentType: 'text/html', body: '<p>Names</p>' }))
  await page.goto(server.resolvedUrls.local[0] + 'names.html')
  const found = await page.evaluate(async (looks) => {
    const T = await import('/node_modules/three/build/three.module.js')
    const load = (file) => import('/src/' + file + '.ts')
    const { eyeLevel } = await load('world/model')
    const { default: places } = await import('/src/world/places.json')
    // The finished fair before its shapes are joined and sent away to the card.
    await (await load('places/architectureForms')).loadForms()
    const scene = new T.Scene()
    ;(await load('places/district')).district(
      scene,
      await (await load('kit/streetMaterials')).streetMaterials(),
      await (await load('plants/foliage')).foliageTexture(new T.WebGLRenderer()),
      await (await load('kit/gilding')).loadGilding(),
      (await load('places/bridge/bridgeIron')).castIron(),
    )
    scene.updateMatrixWorld(true)
    const list = Object.values(places).flat()
    return looks.map(({ a, x, y, z, yaw, pitch, at }) => {
      const eye = new T.PerspectiveCamera(55, 1.6, 0.1, 2500)
      eye.position.set(x, eyeLevel({ x, y, z, yaw, pitch }), z)
      eye.rotation.set((pitch * Math.PI) / 180, (-yaw * Math.PI) / 180, 0, 'YXZ')
      eye.updateMatrixWorld()
      const ray = new T.Raycaster()
      ray.layers.enableAll()
      ray.setFromCamera(new T.Vector2(at[0] / 600 - 1, 1 - at[1] / 375), eye)
      const hits = ray
        .intersectObject(scene, true)
        .filter((h) => h.object.visible && !h.object.name.startsWith('Shade of '))
        .slice(0, 3)
      return [
        a,
        ...hits.map((h) => {
          const names = []
          for (let o = h.object; o && o !== scene; o = o.parent) if (o.name) names.push(o.name)
          const finish = [h.object.material].flat()[0]?.name
          const near = list
            .filter((p) => Number.isFinite(p?.x) && Number.isFinite(p?.z))
            .sort(
              (p, q) =>
                Math.hypot(p.x - h.point.x, p.z - h.point.z) -
                Math.hypot(q.x - h.point.x, q.z - h.point.z),
            )[0]
          const spot = h.point
            .toArray()
            .map((v) => v.toFixed(1))
            .join(' ')
          return `  ${h.distance.toFixed(1)} m · ${names.join(' < ') || 'unnamed'} · ${finish ?? ''} · at ${spot} · near ${near?.ref ?? ''} ${near?.name ?? ''}`
        }),
      ].join('\n')
    })
  }, looks)
  console.log(found.join('\n'))
} finally {
  await browser.close()
  await server.close()
}
