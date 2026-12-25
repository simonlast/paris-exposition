// Project the 52 ridges in the two groups above the first O. Use the
// same lenses as tests/lightStudy.mjs and the 7.048 m chart plane.
// The registered detail is the native 640 × 475 crop rendered at 2×.
import * as T from 'three'
import { pomone } from '../src/places/pomone/pomone.ts'
import { groundHeight, rad } from '../src/world/model.ts'
import { matches } from '../src/archive/matches.ts'
const scene = new T.Scene()
pomone(
  scene,
  {
    stucco: new T.MeshStandardMaterial(),
    bronze: new T.MeshStandardMaterial(),
    glass: { pomone: { material: new T.ShaderMaterial() } },
  },
  new T.Texture(),
)
scene.updateMatrixWorld()
const hall = scene.getObjectByName('Pomone')
const sheet = hall.children.find((m) => m.material.defines?.POMONE_MOSAIC)
const p = sheet.geometry.attributes.position,
  lines = []
for (let i = 0; i < p.count - 1; i++) {
  if (Math.abs(p.getZ(i) - 7.048) > 0.0001 || Math.abs(p.getZ(i + 1) - 7.049) > 0.0001) continue
  const x = 267 + 100 * p.getX(i),
    y = 855 - 100 * p.getY(i)
  if (x < 175 || x > 272 || y < 256 || y > 322) continue
  lines.push([x, y, 267 + 100 * p.getX(i + 1), 855 - 100 * p.getY(i + 1)])
}
if (lines.length !== 52) throw Error('Check the set of crests after the geometry change')
const corners = {
  A: [
    [940, 741],
    [1503, 709],
    [1498, 1190],
    [940, 1197],
  ],
  B: [
    [930.87, 745.29],
    [1494.81, 712.33],
    [1490.4, 1194.23],
    [931.46, 1202.05],
  ],
}
for (const [pose, x, z, y, yaw, pitch] of [
  ['detail'],
  ['walk', 27.1, 98, 1.72, 135, 8],
  ['near', 31.8, 102.65, 1.72, 135, 30],
  ['across', 29, 104, 1.72, 115, 24],
]) {
  const m =
    pose === 'detail' ? matches.find((m) => m.id === 'A47152S') : { x, z, yaw, pitch, eye: y, fov: 55 }
  const cam = new T.PerspectiveCamera(m.fov, 1280 / 950, 0.12, 2500)
  if (pose === 'detail') cam.setViewOffset(2560, 1900, 900, 690 - m.shift * 1900, 640, 475)
  cam.position.set(m.x, groundHeight(m.x, m.z) + m.eye, m.z)
  cam.rotation.set(m.pitch * rad, -m.yaw * rad, 0, 'YXZ')
  cam.updateMatrixWorld()
  corners[pose] = [
    [-2.67, 8.55],
    [2.67, 8.55],
    [2.67, 4.2],
    [-2.67, 4.2],
  ].map(([a, b]) => {
    const v = new T.Vector3(a, b, 7.048).applyMatrix4(hall.matrixWorld).project(cam)
    return [640 * (v.x + 1), 475 * (1 - v.y)]
  })
}
console.log(JSON.stringify({ corners, lines }))
