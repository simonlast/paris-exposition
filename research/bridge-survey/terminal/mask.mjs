// Generate the direct-sun check on the actual quayside meshes.
// Cull branches unrelated to the four-metre test volume.
import * as T from 'three'
import { pathToFileURL } from 'node:url'
const repo = (path) => import(pathToFileURL(path))
const { quay } = await repo('src/places/quays/quay.ts')
const { lens } = await repo('tests/galleryRoof.mjs')
const { parisLight } = await repo('tools/light/photoHours.ts')

const scene = new T.Scene()
quay(scene, new T.MeshStandardMaterial(), new T.Texture())
const wall = scene.getObjectByName('Western passage')
scene.updateMatrixWorld()
const camera = lens('751')
const { sun } = parisLight('751')
const ray = new T.Raycaster()
const v = (...xyz) => new T.Vector3(...xyz)
const volume = new T.Box3(v(-26, -6.2, 57.9), v(-23.8, -4.8, 59.85))
function local(mesh) {
  const g = mesh.geometry
  const points = Array.from({ length: g.attributes.position.count }, (_, i) =>
    mesh.localToWorld(v().fromBufferAttribute(g.attributes.position, i)),
  )
  const pos = []
  for (let i = 0; i < g.index.count; i += 3) {
    const q = [0, 1, 2].map((j) => points[g.index.getX(i + j)])
    if (new T.Box3().setFromPoints(q).intersectsBox(volume)) pos.push(...q.flatMap((p) => p.toArray()))
  }
  const geom = new T.BufferGeometry()
  geom.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  return new T.Mesh(geom)
}
const receiver = local(wall)
const caster = local(scene.getObjectByName('Landing fence'))
const objects = [
  receiver,
  caster,
  local(scene.getObjectByName('Landing bollard')),
  local(scene.getObjectByName('Western paving')),
]
const surface = []
for (let y = 4520; y <= 4830; y += 2)
  for (let x = 6660; x <= 7000; x += 2) {
    ray.setFromCamera(new T.Vector2(x / 4235 - 1, 1 - y / 3083.5), camera)
    const hit = ray.intersectObjects(objects, false)[0]
    const visible = hit?.object === receiver && Math.abs(hit.point.x + 23.897) <= 0.003
    let shadow = false
    if (visible) {
      ray.set(hit.point, sun)
      shadow = !!ray.intersectObject(caster, false)[0]
    }
    surface.push([x, y, visible ? 3 : 0, Number(shadow)])
  }
console.log(JSON.stringify({ surface }))
