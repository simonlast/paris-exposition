import * as T from 'three'
// Offline check of the diffuse field at the Pomone stair. See reviews/M84-gate.md.
import { pomone } from '../src/places/pomone/pomone.ts'
import { MeshBVH } from 'three-mesh-bvh'
import { gunzipSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import { lower, extent, counts } from '../src/light/skyGrid.ts'
const s = new T.Scene()
pomone(
  s,
  {
    stucco: new T.MeshStandardMaterial(),
    glass: { pomone: { material: new T.ShaderMaterial() } },
    bronze: new T.MeshStandardMaterial(),
  },
  new T.Texture(),
)
s.updateMatrixWorld()
const hall = s.children[0]
const pos = [],
  refl = [],
  owner = [],
  geo = new T.BufferGeometry()
hall.children.forEach((mesh, i) => {
  if (mesh.geometry.isPlaneGeometry) return
  const g = mesh.geometry,
    inds = g.index?.array ?? Array.from({ length: g.attributes.position.count }, (_, i) => i)
  const mat = new T.Matrix4(),
    col = new T.Color(0.25, 0.25, 0.25),
    v = new T.Vector3()
  for (let j = 0; j < (mesh.count || 1); j++) {
    if (mesh.isInstancedMesh) {
      mesh.getMatrixAt(j, mat)
      mesh.getColorAt(j, col)
    }
    for (const k of inds) {
      v.fromBufferAttribute(g.attributes.position, k).applyMatrix4(mat)
      pos.push(v.x, v.y, v.z)
      if (g.attributes.color) col.fromBufferAttribute(g.attributes.color, k)
      const luma = 0.213 * col.r + 0.715 * col.g + 0.072 * col.b
      refl.push(Math.min(0.72, luma))
      owner.push(i + ':' + j)
    }
  }
})
geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
const mesh = new MeshBVH(geo)
const grid = gunzipSync(readFileSync('src/baked/shelter.bin')).subarray(32)
function shader(p, n) {
  const uv = p
    .clone()
    .addScaledVector(n, 0.37)
    .applyMatrix4(hall.matrixWorld)
    .toArray()
    .map((x, i) => ((x - lower[i]) / extent[i]) * counts[i] - 0.5)
  let open = 0
  for (let k = 0; k < 8; k++) {
    let w = 1
    let xyz = uv.map((t, i) => {
      let u = Math.floor(t) + ((k >> i) & 1)
      w *= 1 - Math.abs(t - u)
      return u
    })
    open += (w * grid[xyz[0] + counts[0] * (xyz[1] + counts[1] * xyz[2])]) / 255
  }
  return 0.315 + 0.685 * Math.min(1, 0.235 + 1.24 * open)
}
// Diffuse transport, no direct solar term or photographic calibration.
// CIE overcast sky at zenith 1. Sky diffuse H = 7/9; distant ground mean reflectance .27.
// Nominal ratio 0.308 + .105 = .413 on an exposed vertical surface.
const samples = 4096
const up = new T.Vector3(0, 1, 0),
  s0 = 1 / 3 + 8 / (9 * Math.PI),
  ambient = (s0 + (7 / 9) * 0.27) / 2
const t = new T.Vector3(),
  b = new T.Vector3()
function direction(n, u, phi) {
  t.crossVectors(Math.abs(n.y) < 0.999 ? up : new T.Vector3(1, 0, 0), n).normalize()
  b.crossVectors(n, t)
  return n
    .clone()
    .multiplyScalar(Math.sqrt(1 - u))
    .addScaledVector(t, Math.cos(phi) * Math.sqrt(u))
    .addScaledVector(b, Math.sin(phi) * Math.sqrt(u))
}
function measure(p, n) {
  let seed = 7720913
  const rng = () => ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const flux = [0, 0, 0, 0, 0, 0],
    ray = new T.Ray()
  for (let i = 0; i < samples; i++) {
    let origin = p,
      normal = n,
      weight = 1
    for (let depth = 0; depth < 5; depth++) {
      const d =
        depth === 0
          ? direction(n, (i + 0.5) / samples, 2.399963229728653 * i)
          : direction(normal, rng(), rng() * Math.PI * 2)
      ray.set(origin, d)
      let hit = mesh.raycastFirst(ray, T.DoubleSide, 0.0001)
      if (!hit) {
        const env = d.y > 0 ? (1 + 2 * d.y) / 3 : (0.27 * 7) / 9
        flux[depth === 0 ? (d.y > 0 ? 0 : 1) : depth + 1] += env * weight
        break
      }
      origin = hit.point
      normal = hit.face.normal
      if (normal.dot(d) > 0) normal.negate()
      weight *= refl[hit.face.a]
    }
  }
  const sum = flux.reduce((a, b) => a + b) / samples / ambient
  return [shader(p, n), sum, ...flux.map((q) => q / samples / ambient)]
}
const print = (a) => a.map((v) => v.toFixed(3)).join(' ')
const fit = [],
  rear = [],
  hold = []
const rearCheck = process.argv.includes('--rear')
for (const sign of [-1, 1])
  for (const y of rearCheck ? [2.1, 3, 3.9, 1.8, 2.55, 3.4, 4.12] : [2.1, 3, 3.9, 4.6, 5.3, 5.94]) {
    console.log('wing', sign, 'height', y)
    const reserved = ![2.1, 3, 3.9].includes(y)
    // Additional positions and heights check the fit. Avoid the metal stop at x=2.71.
    const runs = rearCheck
      ? (reserved ? [2.79, 2.88, 3, 3.07] : [2.78, 2.85, 2.97, 3.08]).map((x) => [x, 7, 0, 1])
      : [
          [3.139, 9.5, -Math.SQRT1_2, Math.SQRT1_2],
          ...[9.41, 9.3, 9.12, 8.89, 8.68, 8.54, 8.32, 8.05, 7.8, 7.55, 7.3, 7.05].map((z) => [
            3.115,
            z,
            -1,
            0,
          ]),
          ...[3.08, 2.97, 2.85, 2.78, 2.71].map((x) => [x, 7, 0, 1]),
        ]
    for (let [x, z, u, v] of runs) {
      const p = new T.Vector3(sign * x, y, z),
        n = new T.Vector3(sign * u, 0, v)
      const hit = mesh.raycastFirst(
        new T.Ray(p.clone().addScaledVector(n, 0.006), n.clone().negate()),
        T.DoubleSide,
        0.0001,
      )
      if (!hit || hit.distance > 0.05) throw Error('probe missed the wall ' + p.toArray())
      const transfer = measure(hit.point, n)
      console.log(print(hit.point.toArray()), owner[hit.face.a], print(transfer))
      if (rearCheck) {
        if (Math.abs(hit.point.z - 7) > 1e-5) throw Error('missed rear return')
        const row = { t: (y - 1.42) / (4.171 - 1.42), ratio: transfer[1] / transfer[0] }
        if (reserved) hold.push(row)
        else rear.push(row)
      } else if (Math.abs(u) === 1)
        fit.push({ y, t: (y - 1.66) / 4.48, ratio: transfer[1] / transfer[0] })
    }
  }
// Ignore the adjoining external bevel and rear turn. The main check
// reserves both high rows for independent comparisons with the fit.
const rows = fit.filter((r) => r.y < 5)
const mean = (rs, fn) => rs.reduce((s, r) => s + fn(r), 0) / rs.length
if (rearCheck) {
  // The head must meet the continuous upper facing at unit strength.
  const foot = 1 - mean(rear, (r) => (1 - r.t) * (1 - r.ratio)) / mean(rear, (r) => (1 - r.t) ** 2)
  const rms = (lo) => Math.sqrt(mean(hold, (r) => (r.ratio - lo - (1 - lo) * r.t) ** 2))
  console.log('Rear samples, fitted foot, fixed head', rear.length, foot, 1)
  console.log('Held-out samples, RMS before and after', hold.length, rms(1), rms(0.57))
} else {
  const tm = mean(rows, (r) => r.t),
    rm = mean(rows, (r) => r.ratio)
  const slope = mean(rows, (r) => (r.t - tm) * (r.ratio - rm)) / mean(rows, (r) => (r.t - tm) ** 2)
  console.log('Rows, lower and upper coefficients', rows.length, rm - tm * slope, rm + (1 - tm) * slope)
  for (const y of new Set(fit.map((r) => r.y))) {
    const sample = fit.filter((r) => r.y === y)
    console.log(
      'height, measured, applied',
      y,
      mean(sample, (r) => r.ratio),
      mean(sample, (r) => 0.61 + 0.39 * r.t),
    )
  }
  console.log(
    'RMS before and after',
    Math.sqrt(mean(rows, (r) => (r.ratio - 1) ** 2)),
    Math.sqrt(mean(rows, (r) => (r.ratio - 0.61 - 0.39 * r.t) ** 2)),
  )
}
