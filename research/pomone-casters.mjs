// Node from the repository root. Trace the actual Pomone stone receiver
// and other opaque wall, coping and bead instances in this same batch.
// Alpha-tested plants, the PCF footprint and bias are omitted here.
import * as T from 'three'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const load = (path) => import(pathToFileURL(resolve(path)))
const { pomone } = await load('src/places/pomone/pomone.ts')
const { matches } = await load('src/archive/matches.ts')
const { groundHeight, rad } = await load('src/world/model.ts')
const { sunAt } = await load('src/renderer/sky.ts')

const scene = new T.Scene()
pomone(
  scene,
  {
    stucco: new T.MeshStandardMaterial(),
    glass: { pomone: { material: new T.ShaderMaterial({ transparent: true, depthWrite: false }) } },
    bronze: new T.MeshStandardMaterial(),
  },
  new T.Texture(),
)
scene.updateMatrixWorld()
const hall = scene.children[0]
const wall = hall.children.find((o) => o.geometry.hasAttribute('cladding'))
const m = matches.find((v) => v.id === 'A45587S')
const camera = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
camera.position.set(m.x, groundHeight(m.x, m.z) + m.eye, m.z)
camera.rotation.set(m.pitch * rad, -m.yaw * rad, 0, 'YXZ')
camera.projectionMatrix.elements[9] = 2 * m.shift
camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
camera.updateMatrixWorld()
const ray = new T.Raycaster()
const rows = [980, 1020, 1060, 1100, 1140, 1180, 1220, 1260, 1300, 1330]
const hours = [8.75, 8.82, 8.85, 8.88, 8.9, 8.94, 9, 9.1, 10, 11]
const output = []
for (const [face, lo, hi] of [
  ['right', 935, 1082],
  ['left', 455, 610],
]) {
  for (const y of rows) {
    const pts = []
    for (let x = lo; x <= hi; x++) {
      ray.setFromCamera(new T.Vector2((x + 0.5) / 1280 - 1, 1 - (y + 0.5) / 950), camera)
      const first = ray.intersectObjects(hall.children)[0]
      if (first?.object !== wall || !wall.receiveShadow || !wall.castShadow)
        throw new Error('Unexpected receiver at ' + [x, y])
      pts.push(first.point)
    }
    const row = hours.map((h) => {
      const sun = sunAt(173, h, 48.863646, 2.313536, 4)
      function caster(i) {
        ray.set(pts[i].clone().addScaledVector(sun, 0.002), sun)
        return ray.intersectObject(wall)[0]?.instanceId ?? null
      }
      // Single boundary on continuous recipient, never cross the adjacent corner.
      let a = 0,
        b = hi - lo
      if (caster(a) !== null || caster(b) === null) return [h, null, null]
      while (b - a > 1) {
        const mid = (a + b) >> 1
        if (caster(mid) === null) a = mid
        else b = mid
      }
      return [h, lo + b, caster(b)]
    })
    output.push([face, y, row])
  }
}
console.log(JSON.stringify(output))
