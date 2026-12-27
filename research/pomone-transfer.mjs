// node research/pomone-transfer.mjs [scene root] [direction count]
// Test the scale of one extra diffuse return at the June garden corner.
// Scene geometry and the trilinear sky field are inputs. No image sampling.
import { gunzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const base = process.argv[2] || '.'
const count = Number(process.argv[3] || 512)
if (!Number.isInteger(count) || count < 32) throw Error('At least 32 directions required')
const load = (path) => import(pathToFileURL(resolve(base, path)))
const { pomone } = await load('src/places/pomone/pomone.ts')
const { matches } = await load('src/archive/matches.ts')
const { groundHeight, rad } = await load('src/world/model.ts')
const { counts, extent, lower } = await load('src/light/skyGrid.ts')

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

const q = gunzipSync(readFileSync(resolve(base, 'src/baked/shelter.bin'))).subarray(32)
if (q.length !== counts[0] * counts[1] * counts[2]) throw Error('Invalid shelter volume')
// Same air offset, exposure and texel-centred linear interpolation as
// renderer/shelter.ts. This garden is inland and inside the sky volume.
function sample(p) {
  const ij = p.toArray().map((v, i) => ((v - lower[i]) / extent[i]) * counts[i] - 0.5)
  let t = 0
  for (let j = 0; j < 8; j++) {
    let a = 1,
      k = 0,
      b = 1
    for (let i = 0; i < 3; i++) {
      let x = Math.floor(ij[i]) + ((j >> i) & 1)
      if (x < 0 || x >= counts[i]) throw Error('Outside grid')
      a *= 1 - Math.abs(ij[i] - x)
      k += b * x
      b *= counts[i]
    }
    t += q[k] * a
  }
  return Math.min(1, 0.235 + (1.24 * t) / 255)
}
const matrix = new T.Matrix4(),
  colour = new T.Color()
function tint(i) {
  wall.getColorAt(i, colour)
  return 0.2126 * colour.r + 0.7152 * colour.g + 0.0722 * colour.b
}

function normalAt(f) {
  wall.getMatrixAt(f.instanceId, matrix)
  return f.face.normal.clone().transformDirection(matrix).transformDirection(hall.matrixWorld)
}
const samples = []
for (let y of [1180, 1050, 1260]) {
  for (let x of [
    470, 565, 640, 705, 800, 895, 955, 1015, 1040, 1060, 1075, 1080, 1100, 1150, 1190, 1290,
  ]) {
    ray.setFromCamera(new T.Vector2(x / 1280 - 1, 1 - y / 950), camera)
    const f = ray.intersectObjects(hall.children)[0]
    if (f?.object !== wall) continue
    const n = normalAt(f)
    if (Math.abs(n.y) > 0.1) continue
    // Cosine-weighted hemisphere, deterministic golden-angle sequence.
    // Count only first vertical hits in this plaster batch. Omit other
    // occluders, surface texture, specular and all higher-order transport.
    const tangent = new T.Vector3().crossVectors(n, new T.Vector3(0, 1, 0)).normalize()
    const start = f.point.clone().addScaledVector(n, 0.001)
    const sky = sample(f.point.clone().addScaledVector(n, 0.37))
    let transfer = 0
    for (let i = 0; i < count; i++) {
      const r = Math.sqrt((i + 0.5) / count),
        a = i * 2.39996323
      const dir = n
        .clone()
        .multiplyScalar(Math.sqrt(1 - r * r))
        .addScaledVector(tangent, r * Math.cos(a))
      dir.y += r * Math.sin(a)
      ray.set(start, dir)
      const hit = ray.intersectObject(wall)[0]
      if (!hit) continue

      const normal = normalAt(hit)
      if (Math.abs(normal.y) > 0.1) continue
      transfer +=
        (tint(hit.instanceId) * sample(hit.point.clone().addScaledVector(normal, 0.37))) / count
    }
    samples.push({ x, y, transfer, blocked: 1 - sky })
  }
}
if (samples.length !== 48) throw Error('Recheck receiver visibility')
function stats(rows) {
  const mean = (fn) => rows.reduce((s, r) => s + fn(r), 0) / rows.length
  const t = mean((r) => r.transfer),
    b = mean((r) => r.blocked)
  const ct = mean((r) => (r.transfer - t) ** 2),
    cb = mean((r) => (r.blocked - b) ** 2)
  const corr = mean((r) => (r.transfer - t) * (r.blocked - b)) / Math.sqrt(ct * cb)
  const gain = mean((r) => r.blocked * r.transfer) / mean((r) => r.blocked ** 2)
  const error = mean((r) => Math.abs(r.transfer - 0.315 * r.blocked))
  return [rows.length, t, 0.315 * b, error, corr, gain].map((x) => +x.toFixed(4))
}
console.log('N, first bounce, estimate, MAE, correlation, best gain')
console.log('all', stats(samples))
console.log('left', stats(samples.filter((r) => r.x < 955)))
console.log('right', stats(samples.filter((r) => r.x >= 955)))
