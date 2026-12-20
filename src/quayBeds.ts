import * as T from 'three'
import { box, relief } from './kit.ts'

// A73764X x2285,2388,2504 and A45420S x762,954,1106. Candidate
// correspondences put the three round heads at s≈64 behind the lower walk.
const d = 7.96
const foot = -6.35
const timber = 0x62564a

function head() {
  const shape = new T.Shape()
  shape.moveTo(-0.46, 0)
  shape.lineTo(-0.46, 0.41)
  shape.absarc(0, 0.41, 0.46, Math.PI, 0, true)
  shape.lineTo(0.46, 0)
  shape.closePath()
  return new T.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: false, curveSegments: 5 })
}

// Called inside the south bank transform. The rear looks boarded in May.
// Leave the June advertising blank where the lettering cannot be resolved.
export function quayBeds() {
  function panel(from: number, to: number, top: number) {
    const w = to - from
    const n = Math.ceil(w / 0.45)
    for (let i = 0; i < n; i++)
      box(
        from + (w * (i + 0.5)) / n,
        foot,
        d,
        w / n - 0.004,
        top - foot,
        0.085,
        i % 3 === 1 ? 0xa0927d : 0x968975,
      )
    box((from + to) / 2, top - 0.055, d, w, 0.081, 0.145, 0xc7b99f)
    if (top === -2.67) for (const a of [from, to]) box(a, foot, d, 0.12, top - foot, 0.17, timber)
  }
  panel(-71.45, -65.28, -2.67)
  panel(-80.85, -75.35, -2.67)
  panel(-90.25, -84.75, -2.67)
  panel(-96.5, -94.15, -2.67)
  for (const a of [-73.4, -82.8, -92.2]) {
    panel(a - 1.95, a + 1.95, -2.94)
    box(a, foot, d, 0.78, -2.9 - foot, 0.24, timber)
    relief('quay-board-head', head, a, -2.95, d - 0.09, 1, 1, 1, 0x827863)
  }
}

// The June view shows a continuous, uneven mass breaking in front of
// the centre panel. One rooted spray volume per shrub, using the grove
// material. Heights and individual outlines are estimates.
export function quayShrubs(scene: T.Scene, material: T.MeshStandardMaterial) {
  const pos: number[] = [],
    uv: number[] = [],
    normals: number[] = [],
    tone: number[] = [],
    bend: number[] = [],
    index: number[] = []
  for (let i = 0; i < 56; i++) {
    const a = i * 2.4
    const t = (i + 0.5) / 56
    // Keep the basal shoots broad. The foliage in A45420S almost
    // closes across the ground and breaks up into lighter tips above.
    const r = 0.424 - 0.196 * t * t + 0.043 * Math.sin(i * 5)
    const reach = 0.045 + 0.112 * Math.sin(t * Math.PI)
    const width = 0.353 - 0.121 * t
    const u = Math.sin(a),
      v = Math.cos(a),
      k = pos.length / 3
    const h = t * 0.84 + 0.16 + 0.051 * t * Math.sin(3.1 * i)
    const n = new T.Vector3(u, 0.22 + t * t, v).normalize()
    for (const y of [-1, 1])
      for (const side of [-1, 1]) {
        const radius = r + y * reach
        pos.push(radius * u + side * width * v, h + y * 0.24, radius * v - side * width * u)
        uv.push((i % 3 ? 0.75 : 0.25) + side * 0.244, 0.75 + y * 0.244)
        normals.push(n.x, n.y, n.z)
        const c = 0.54 + 0.56 * t + 0.35 * y + 0.22 * Math.cos(i * 3.7)
        const tip = y > 0 && t > 0.54 ? Math.max(0, Math.cos(1.81 * i)) : 0
        tone.push(c + 0.8 * tip, c + 0.33 * tip, c + 0.08 * tip)
        bend.push(0, 0, 0, y === 1 ? 0.11 : 0)
      }
    index.push(k, k + 1, k + 2, k + 2, k + 1, k + 3)
  }
  const g = new T.BufferGeometry()
  for (const [key, data, size] of [
    ['position', pos, 3],
    ['normal', normals, 3],
    ['uv', uv, 2],
    ['color', tone, 3],
    ['bend', bend, 4],
  ] as const)
    g.setAttribute(key, new T.Float32BufferAttribute(data, size))
  g.setIndex(index)
  const count = 34
  const mesh = new T.InstancedMesh(g, material, count)
  const world = new T.Matrix4().makeRotationY(Math.atan(0.1)).setPosition(0, 0, 56)
  for (let i = 0; i < count; i++) {
    const a = -68.75 - i * 0.765 - (i >= 14 ? 1.34 : 0)
    const y = -6.29 + 0.00145 * (-65 - a)
    const w = 0.98 + 0.12 * Math.sin(i * 4.82)
    const h = 1.49 + 0.16 * Math.sin(i * 1.43) + 0.13 * Math.cos(i * 3.25)
    const m = new T.Matrix4().makeRotationY(i * 2.6).scale(new T.Vector3(w, h, w))
    m.setPosition(a, y, d - 0.91 + 0.078 * Math.cos(i * 0.76))
    mesh.setMatrixAt(i, m.premultiply(world))
  }
  mesh.name = 'Lower promenade · planted screen'
  mesh.userData.customFinish = true
  mesh.castShadow = mesh.receiveShadow = true
  mesh.renderOrder = 1
  mesh.computeBoundingSphere()
  mesh.boundingSphere!.radius += 0.02
  scene.add(mesh)
}
