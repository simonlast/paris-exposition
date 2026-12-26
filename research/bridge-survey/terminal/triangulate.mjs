// Use the installed Three.js and project files in the current working tree.
// Run from the repository root. No image rescale or distortion correction.
import { pathToFileURL } from 'node:url'
import * as T from 'three'
const repo = (path) => import(pathToFileURL(path))
const { lens } = await repo('tests/galleryRoof.mjs')
const { sunAt } = await repo('src/renderer/sky.ts')

const pairs = [
  ['upright', 6697, 4702, 6739, 4770],
  ['head', 6692, 4583, 6737, 4662],
  ['outer', 6758, 4598, 6769, 4628],
  ['neck', 6749, 4577, 6762, 4608],
  ['tip upper', 6735, 4625, 6767, 4650],
  ['tip middle', 6735, 4625, 6766, 4660],
  ['tip inside', 6735, 4625, 6755, 4668],
  ['tip bottom', 6735, 4625, 6750, 4703],
  ['low return', 6718, 4645, 6757, 4687],
  ['low turn', 6735, 4656, 6750, 4703],
]

const times = [14.9, 15.15, 15.4]
const camera = lens('751')
const eye = camera.position
const frame = new T.Matrix4().makeRotationY(Math.atan(0.05)).setPosition(-30.72, -5.95, 59.28).invert()
const beam = (x, y) =>
  new T.Vector3(x / 4235 - 1, 1 - y / 3083.5, 0.5).unproject(camera).sub(eye).normalize()
const pixel = (p) => {
  const q = p.clone().project(camera)
  return [4235 * (q.x + 1), 3083.5 * (1 - q.y)]
}
const fmt = (x) => Math.round(1e3 * x)
const hours = times.map((t) => sunAt(111, t, 48.863646, 2.313536, 4))

// The candidate caster is A = eye + t*u, its counterpart on the sun line
// B = receiver + s*v. Report the shortest signed separation and reject
// behind-eye, below-wall and non-front-face solutions.
function solve(receiver, u, v) {
  const d = eye.clone().sub(receiver)
  const c = u.dot(v)
  const t = (c * d.dot(v) - d.dot(u)) / (1 - c * c)
  const s = (d.dot(v) - c * d.dot(u)) / (1 - c * c)
  if (s <= 0 || t <= 0) throw new Error('Backward line')
  const a = eye.clone().addScaledVector(u, t)
  const b = receiver.clone().addScaledVector(v, s)
  const n = new T.Vector3().crossVectors(u, v).normalize()
  const miss = a.clone().sub(b).dot(n)
  const nominal = eye.clone().applyMatrix4(frame)
  const take = u.clone().transformDirection(frame)
  nominal.addScaledVector(take, -nominal.z / take.z)
  const offset = a.clone().applyMatrix4(frame).sub(nominal)
  const [x, y] = pixel(b),
    [i, j] = pixel(a)
  return { miss, offset, px: x - i, py: y - j, sunDepth: s }
}

export function terminal(scene) {
  const wall = scene.getObjectByName('Western passage')
  const rail = scene.getObjectByName('Landing fence')
  scene.updateMatrixWorld()
  const ray = new T.Raycaster()
  for (const layer of [1, 2, 3, 6, 8]) ray.layers.enable(layer)
  const objects = []
  scene.traverseVisible((o) => {
    if (o.isMesh && o.layers.test(ray.layers)) objects.push(o)
  })
  function first(p, v, far = Infinity, exclude) {
    ray.set(p, v)
    ray.far = far
    return ray.intersectObjects(exclude ? objects.filter((o) => o !== exclude) : objects, false)[0]
  }
  const cast = []
  for (const [label, x, y, i, j] of pairs) {
    const u = beam(x, y)
    const hit = first(eye, beam(i, j))
    const face = hit?.face.normal.clone().transformDirection(hit.object.matrixWorld)
    if (!hit || hit.object !== wall || face.x > -0.999 || Math.abs(hit.point.x + 23.897) > 0.003) {
      cast.push({ label, reject: hit?.object.name || 'no wall' })
      continue
    }
    const receiver = hit.point
    const findings = []
    for (const sun of hours) {
      const q = solve(receiver, u, sun)
      const start = receiver.clone().addScaledVector(sun, 0.0001)
      const block = first(start, sun, Infinity, rail)
      if (block) {
        findings.push({ reject: block.object.name || 'occlusion' })
        continue
      }
      const physical = first(start, sun)
      let test = 'clear'
      if (physical?.object === rail) {
        const [a, b] = pixel(physical.point)
        test = Math.round(a) + ',' + Math.round(b)
      }
      findings.push({
        mm: fmt(q.miss),
        test,
        offset: q.offset.toArray().map(fmt),
        px: [q.px, q.py].map(Math.round),
      })
    }
    const real = first(eye, u)
    cast.push({ label, z: +receiver.z.toFixed(3), sourceRay: real?.object === rail, findings })
  }
  return cast
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { quay } = await repo('src/places/quays/quay.ts')
  const scene = new T.Scene()
  quay(scene, new T.MeshStandardMaterial(), new T.Texture())
  for (const row of terminal(scene)) {
    if (row.reject) console.log(row.label, 'reject', row.reject)
    else
      console.log(
        row.label,
        'wall Z',
        row.z,
        'current source rail',
        row.sourceRay,
        'mm',
        row.findings.map((x) => x.mm ?? x.reject).join('/'),
        'offset XYZ mm',
        row.findings[1].offset,
        'source error px',
        row.findings[1].px,
        'casters',
        row.findings.map((x) => x.test ?? x.reject).join(' | '),
      )
  }
}
