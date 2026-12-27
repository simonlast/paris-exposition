// Run at project root. CPU geometry only. A ray launches at the river and
// intersects the actual surveyed reconstruction, including piers and deck.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { MeshBVH, ObjectBVH, acceleratedRaycast } from 'three-mesh-bvh'
import { createServer } from 'vite'
import { lens } from '../../../tests/galleryRoof.mjs'
import { waterLevel, station, transverse } from '../../../src/archive/surveys/bridgeSurvey.ts'

const server = await createServer({
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})
async function district() {
  globalThis.window = {}
  T.TextureLoader.prototype.loadAsync = async () => new T.Texture()
  const load = (name) => server.ssrLoadModule('/src/' + name + '.ts')
  const { streetMaterials } = await load('kit/streetMaterials')
  const m = await streetMaterials()
  const { decodeGilding } = await load('kit/gilding')
  const { castIron } = await load('places/bridge/bridgeIron')
  const data = readFileSync('src/kit/gilding.bin')
  const gilding = decodeGilding(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength))
  const scene = new T.Scene()
  const { district } = await load('places/district')
  district(scene, m, new T.Texture(), gilding, castIron())
  scene.updateMatrixWorld(true)
  return scene
}
const scene = await district().finally(() => server.close())
T.Mesh.prototype.raycast = acceleratedRaycast
const ray = new T.Raycaster()
ray.firstHitOnly = true
ray.near = 0.001
function layer(indices) {
  const meshes = []
  scene.traverseVisible((o) => {
    if (!o.isMesh || !indices.some((i) => o.layers.isEnabled(i))) return
    // Opacity and leaf alpha are unavailable on the CPU. Count only solids.
    if (o.material.transparent || o.material.alphaTest > 0) return
    const g = o.geometry
    if (!g.boundsTree && g.attributes.position.count > 280)
      g.boundsTree = new MeshBVH(g, { indirect: true })
    meshes.push(o)
  })
  const tree = new ObjectBVH(meshes)
  return (p, d) => {
    ray.set(p, d)
    const hit = tree.raycast(ray)[0]
    if (!hit) return { label: 'sky', distance: Infinity }
    const { x, y, z } = hit.point
    const bridge = Math.abs(station(x, z)) <= 56 && Math.abs(transverse(x, z)) <= 23
    return { label: bridge ? (y < 0.2 ? 'under' : 'deck') : 'bank', distance: hit.distance }
  }
}
const full = layer([0, 1, 2, 3, 6, 8, 10]),
  mirror = layer([0, 4, 5, 7, 9])
const smooth = T.MathUtils.smoothstep
function variance(p, x, z) {
  const bank = 1 - smooth(Math.abs(p.z + 0.1 * p.x), 42, 56)
  const gust = (0.4 + 0.6 * bank) * (0.64 + 0.36 * smooth(Math.abs(p.x + 5), 12, 39)) * 0.97
  const band = (a, b, width, height, k) => {
    const q = (a * x + b * z) ** 2
    return k * k * (q + (1 - q) * (width / height) ** 2)
  }
  // Sobel absorption under bilinear interpolation. See survey water/rays.py.
  return (
    ((0.25 ** 2 * 16) / 27) *
    (band(-0.995037, 0.099504, 69, 103, 0.082) +
      band(-0.932, 0.3625, 18, 30, 0.159 * gust) +
      band(-0.56, -0.8285, 3.8, 5.9, 0.148 * gust))
  )
}
function fresnel(c) {
  const t = Math.sqrt(1 - 0.5625 * (1 - c * c))
  return 0.5 * (((c - 0.75 * t) / (c + 0.75 * t)) ** 2 + ((0.75 * c - t) / (0.75 * c + t)) ** 2)
}
function smith(c, sigma) {
  const a = c / (Math.sqrt(1 - c * c) * sigma)
  if (a >= 6) return 0
  const t = 1 / (1 + 0.2316419 * a)
  const upper =
    t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))))
  return Math.max(0, (Math.exp(-0.5 * a * a) / Math.sqrt(2 * Math.PI)) * (1 / a - upper))
}
assert.ok(fresnel(0) === 1 && Math.abs(fresnel(1) - 1 / 49) < 1e-12)
const up = new T.Vector3(0, 1, 0)
function probe(name, x, y, n) {
  const c = lens(name),
    h = name === '751' ? 686 : 699
  c.aspect = 942 / h
  c.updateProjectionMatrix()
  // Reapply the survey shift after changing the integer comparison aspect.
  c.projectionMatrix.elements[9] = lens(name).projectionMatrix.elements[9]
  c.projectionMatrixInverse.copy(c.projectionMatrix).invert()
  ray.setFromCamera({ x: x / 471 - 1, y: 1 - (2 * (y - 25)) / h }, c)
  const d = ray.ray.direction.clone()
  assert.ok(d.y < 0)
  const p = ray.ray.at((waterLevel - c.position.y) / d.y, new T.Vector3())
  // Same physical ray as the independent frozen rays.py control at frame (170,434).
  if (name === 'A73764X' && x === 170 && y === 459)
    assert.ok(p.distanceTo(new T.Vector3(-37.63732866, -8, 7.64598457)) < 0.001)
  const distance = c.position.distanceTo(p)
  const flat = d.clone().reflect(up),
    along = new T.Vector3(d.x, 0, d.z).normalize()
  const cross = along.clone().cross(up)
  const s = Math.sqrt(variance(p, along.x, along.z))
  const q = Math.sqrt(variance(p, cross.x, cross.z))
  const cov =
    variance(p, (along.x + cross.x) / Math.SQRT2, (along.z + cross.z) / Math.SQRT2) -
    0.5 * (s * s + q * q)
  const sigma = Math.sqrt(q * q - (cov / s) ** 2)
  const initial = mirror(p, flat)
  const f = 1 - distance / (distance + initial.distance)
  const stats = [{}, {}, {}]
  let w = 0,
    norm = 0,
    mean = 0,
    mean2 = 0
  const step = 8 / n,
    m = 11,
    dy = 8 / m
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const u = (i - (n - 1) / 2) * step,
        t = (j - (m - 1) / 2) * dy
      const normal = up
        .clone()
        .addScaledVector(along, -u * s)
        .addScaledVector(cross, sigma * t - (cov / s) * u)
        .normalize()
      const cos = -normal.dot(d)
      if (cos <= 0) continue
      const r = d.clone().reflect(normal)
      const g = 1 + smith(flat.y, s)
      const area =
        (((Math.exp(-0.5 * (u * u + t * t)) * step * dy) / (2 * Math.PI)) * cos) / (flat.y * normal.y)
      norm += area / g
      if (r.y <= 0) continue
      const k = (area * fresnel(cos)) / (g + smith(r.y, s))
      w += k
      mean += k * r.y
      mean2 += k * r.y * r.y
      // Recreate the virtual mirror camera for an unmipped first-depth lookup.
      const dir = flat.clone().lerp(r, f).normalize()
      const virtual = p.clone().addScaledVector(flat, -distance)
      const origin = virtual.clone().addScaledVector(dir, (waterLevel - virtual.y) / dir.y)
      const samples = [full(p, r), mirror(p, r), mirror(origin, dir)]
      samples.forEach(({ label }, i) => (stats[i][label] = (stats[i][label] ?? 0) + k))
    }
  assert.ok(Math.abs(norm - 1) < 0.012, norm)
  const share = stats.map((a) =>
    ['sky', 'under', 'deck', 'bank'].map((l) => Math.round((100 * (a[l] || 0)) / w)).join('/'),
  )
  console.log(
    name,
    x,
    y,
    p
      .toArray()
      .map((a) => a.toFixed(1))
      .join(','),
    Math.round(distance),
    initial.label,
    Math.round(initial.distance),
    w.toFixed(3),
    ...share,
    flat.y.toFixed(4),
    s.toFixed(4),
    (mean / w).toFixed(4),
    Math.sqrt(mean2 / w - (mean / w) ** 2).toFixed(4),
  )
}
console.log(
  'id x y xyz range flat depth F [sky/under/deck/bank] actual mirror approx mu slope meanR sdR',
)
const n = Number(process.argv[2] || 101)
assert.ok(Number.isInteger(n) && n >= 21)
for (const y of [417, 442, 451, 459, 469, 481, 510, 540, 610]) probe('A73764X', 170, y, n)
for (const x of [100, 235, 320]) probe('A73764X', x, 459, n)
for (const [x, y] of [
  [444, 425],
  [421, 483],
  [150, 504],
])
  probe('751', x, y, n)
