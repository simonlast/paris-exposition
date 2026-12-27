// CPU proxy, no texture, sun or camera required. Run from a checkout as
// node research/foliage/fanProbe.mjs. The shader uses the singular-value
// invariant |det D| / ||D||², identical for an invertible 2D matrix or
// its inverse. We can thus measure the forward UV-to-screen map.
import * as T from 'three'
import { grove } from '../../src/plants/foliage.ts'
const scene = new T.Scene(),
  atlas = new T.Texture()
grove(
  scene,
  { atlas, blades: atlas, bark: atlas },
  [1, 3, 5].map((angle) => ({ x: 0, z: 0, angle, width: 1, height: 12 })),
)
const eyes = []
for (let i = 0; i < 32; i++) {
  const a = (i * Math.PI) / 16
  for (const slope of [0.08, 0.24, 0.52, 0.9])
    eyes.push(new T.Vector3(Math.sin(a), slope, Math.cos(a)).normalize())
}
function field(p, uv, a, b, c) {
  const xy = (v, i) => new T.Vector2().fromBufferAttribute(v, i)
  const xyz = (v, i) => new T.Vector3().fromBufferAttribute(v, i)
  const x = xyz(p, b).sub(xyz(p, a)),
    y = xyz(p, c).sub(xyz(p, a))
  const u = xy(uv, b).sub(xy(uv, a)),
    v = xy(uv, c).sub(xy(uv, a))
  const col = x.clone().multiplyScalar(v.y).addScaledVector(y, -u.y)
  const row = y.clone().multiplyScalar(u.x).addScaledVector(x, -v.x)
  const area = col.clone().cross(row),
    norm = col.lengthSq() + row.lengthSq()
  return (eye) => {
    const ratio = Math.abs(eye.dot(area)) / (norm - col.dot(eye) ** 2 - row.dot(eye) ** 2)
    return T.MathUtils.smoothstep(ratio, 0.115, 0.286)
  }
}
const census = { apex: [0, 0, 0], upper: [0, 0, 0], lateral: [0, 0, 0] }
for (const mesh of scene.children.filter((o) => o.castShadow)) {
  const {
    index,
    attributes: { position: p, uv },
  } = mesh.geometry
  let start = -1
  for (let i = 0; i < index.count; i += 6) {
    const a = index.getX(i),
      b = index.getX(i + 1),
      c = index.getX(i + 2),
      d = index.getX(i + 5)
    if (uv.getY(a) < 0.5) continue
    // All core quads from root to tip retain a paired row of UV samples.
    if (uv.getY(a) < 0.55) start = a
    const h = (p.getY(start) + p.getY(start + 1)) / 2
    const f = field(p, uv, a, b, c),
      g = field(p, uv, c, b, d)
    for (const eye of eyes) {
      const x = f(eye),
        y = g(eye)
      for (const stats of [
        h >= 8.9 && census.apex,
        h >= 7.8 && census.upper,
        h >= 6.4 && h < 7.8 && census.lateral,
      ]) {
        if (!stats) continue
        stats[0]++
        if (Math.min(x, y) <= 0.34 && Math.max(x, y) >= 0.8) stats[1]++
        stats[2] += (x + y) / 2
      }
    }
  }
}
for (const [k, [n, m, t]] of Object.entries(census))
  console.log(
    k,
    'severe halves',
    m,
    'of',
    n,
    ((100 * m) / n).toFixed(2) + '%',
    'mean attenuation',
    (t / n).toFixed(3),
  )
