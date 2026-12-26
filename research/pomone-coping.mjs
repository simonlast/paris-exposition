import { places, groundHeight } from '../src/world/model.ts'
import { parisLight } from '../tools/light/photoHours.ts'
import * as T from 'three'
import fs from 'node:fs'
const site = places.find((p) => p.kind === 'pomone')
const { sun } = parisLight('walk')
const Y = new T.Vector3(0, 1, 0)
const u = Y.clone().cross(sun).normalize(),
  v = sun.clone().cross(u).normalize()
const theta = Math.PI * -0.75
const n = new T.Vector3(Math.sin(theta), 0, Math.cos(theta)),
  t = Y.clone().cross(n).normalize()
const w = 1260,
  h = 810,
  fov = 55
const camera = new T.PerspectiveCamera(fov, w / h, 0.12, 300)
const [, , path, folder] = process.argv
const [, x, z, y, yaw, pitch] = fs
  .readFileSync(folder + '/' + path + '.txt', 'utf8')
  .split('#')[1]
  .split(',')
  .map(Number)
camera.position.set(x, y + groundHeight(x, z), z)
camera.rotation.set((pitch * Math.PI) / 180, (-yaw * Math.PI) / 180, 0, 'YXZ')
camera.updateMatrixWorld()
console.log(
  JSON.stringify({
    w,
    h,
    fov,
    site: { x: site.x, z: site.z },
    n,
    t,
    sun,
    u,
    v,
    cam: camera.matrixWorld.elements,
  }),
)
