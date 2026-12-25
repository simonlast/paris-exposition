import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import * as T from 'three'
const { matches } = await import(pathToFileURL(resolve('src/archive/matches.ts')))
const { groundHeight, rad } = await import(pathToFileURL(resolve('src/world/model.ts')))
const { pomone } = await import(pathToFileURL(resolve('src/places/pomone/pomone.ts')))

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
const m = matches.find((m) => m.id === 'A47152S')
const cam = new T.PerspectiveCamera(m.fov, m.aspect, 0.12, 2500)
cam.position.set(m.x, groundHeight(m.x, m.z) + m.eye, m.z)
cam.rotation.set(m.pitch * rad, -m.yaw * rad, 0, 'YXZ')
cam.projectionMatrix.elements[9] = 2 * m.shift
cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
cam.updateMatrixWorld()
const c = hall.worldToLocal(cam.position.clone())
const dir = (x, y) =>
  hall.worldToLocal(new T.Vector3(x / 1280 - 1, 1 - y / 950, 0).unproject(cam)).sub(c)
const a = dir(0, 0)
console.log(JSON.stringify([c, a, dir(1, 0).sub(a), dir(0, 1).sub(a)].map((v) => v.toArray())))
